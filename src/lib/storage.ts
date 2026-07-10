import * as XLSX from "xlsx";
import { Registration, Student } from "./types";

/**
 * One relation per mentor. Multiple submissions by the same mentor
 * (matched case-insensitively on name) collapse into a single group.
 */
export interface MentorGroup {
  key: string;
  mentorName: string;
  registrations: Registration[];
}

export function groupByMentor(registrations: Registration[]): MentorGroup[] {
  const map = new Map<string, MentorGroup>();
  for (const r of registrations) {
    const key = r.mentorName.trim().toLowerCase();
    let g = map.get(key);
    if (!g) {
      g = { key, mentorName: r.mentorName.trim(), registrations: [] };
      map.set(key, g);
    }
    g.registrations.push(r);
  }
  return [...map.values()];
}

export function groupStudents(g: MentorGroup): Student[] {
  return g.registrations.flatMap((r) => r.students);
}

export function groupTables(g: MentorGroup): string[] {
  return [...new Set(g.registrations.map((r) => r.tableGroup))];
}

export function groupSessions(g: MentorGroup): string[] {
  return [...new Set(g.registrations.map((r) => r.session).filter(Boolean))];
}

/** Lowest numeric table for a mentor; non-numeric/legacy values sort last. */
function tableRank(g: MentorGroup): number {
  const nums = g.registrations
    .map((r) => parseInt(r.tableGroup, 10))
    .filter((n) => Number.isFinite(n));
  return nums.length ? Math.min(...nums) : Number.POSITIVE_INFINITY;
}

/** Order mentor groups by table number (2 before 12, 12 before 13). */
export function sortByTable(groups: MentorGroup[]): MentorGroup[] {
  return [...groups].sort((a, b) => {
    const ra = tableRank(a);
    const rb = tableRank(b);
    if (ra !== rb) return ra - rb;
    return a.mentorName.localeCompare(b.mentorName, undefined, { numeric: true });
  });
}

export const NO_SESSION = "No session";

/** Distinct sessions present, numeric-aware sorted; blank sessions last. */
export function sessionList(registrations: Registration[]): string[] {
  return [...new Set(registrations.map((r) => r.session || NO_SESSION))].sort(
    (a, b) => {
      if (a === NO_SESSION) return 1;
      if (b === NO_SESSION) return -1;
      return a.localeCompare(b, undefined, { numeric: true });
    }
  );
}

/** Excel sheet names can't exceed 31 chars or contain \ / ? * [ ] : */
function safeSheetName(name: string): string {
  return name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31) || "Sheet";
}

export function groupRegistrationIds(g: MentorGroup): string[] {
  return g.registrations.map((r) => r.id);
}

/** Most recent submission time across the mentor's registrations. */
export function groupLatest(g: MentorGroup): string {
  return g.registrations.reduce(
    (max, r) => (r.createdAt > max ? r.createdAt : max),
    g.registrations[0]?.createdAt ?? ""
  );
}

/** Generate a reasonably unique id without external deps (used for form row keys). */
export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

function csvEscape(value: string): string {
  const v = value ?? "";
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

/** Flatten to one row per student, grouped by mentor, for spreadsheet use. */
export function registrationsToCsv(registrations: Registration[]): string {
  const header = [
    "Mentor",
    "Session",
    "Table / Group",
    "Student Name",
    "School",
    "Student Email",
    "Submitted",
  ];
  const rows: string[][] = [];
  for (const g of groupByMentor(registrations)) {
    for (const reg of g.registrations) {
      const submitted = formatDate(reg.createdAt);
      if (reg.students.length === 0) {
        rows.push([g.mentorName, reg.session, reg.tableGroup, "", "", "", submitted]);
      }
      for (const s of reg.students) {
        rows.push([
          g.mentorName,
          reg.session,
          reg.tableGroup,
          s.name,
          s.school,
          s.email,
          submitted,
        ]);
      }
    }
  }
  return [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Download a CSV with a UTF-8 BOM so Excel opens columns & accents correctly. */
export function exportCsv(registrations: Registration[]): void {
  const csv = "﻿" + registrationsToCsv(registrations);
  downloadFile(`mendaki-immersion-${dateStamp()}.csv`, csv, "text/csv;charset=utf-8");
}

/** Download the raw data as JSON. */
export function exportJson(registrations: Registration[]): void {
  downloadFile(
    `mendaki-immersion-${dateStamp()}.json`,
    JSON.stringify(registrations, null, 2),
    "application/json"
  );
}

/** Turn rows into a worksheet with column widths + filter dropdowns on the header. */
function sheetFrom(
  rows: Record<string, string | number>[],
  widths: number[]
): XLSX.WorkSheet {
  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = widths.map((wch) => ({ wch }));
  if (ws["!ref"]) ws["!autofilter"] = { ref: ws["!ref"] }; // Excel filter dropdowns
  return ws;
}

const XLSX_WIDTHS = [5, 22, 20, 24, 24, 30, 22];

const EMPTY_STUDENT_ROW: Record<string, string | number> = {
  "#": "",
  Mentor: "",
  "Table / Group": "",
  "Student Name": "",
  School: "",
  Email: "",
  Submitted: "",
};

/** Build the student rows (grouped by mentor) for a single session's registrations. */
function sessionStudentRows(
  regs: Registration[]
): Record<string, string | number>[] {
  const rows: Record<string, string | number>[] = [];
  let n = 0;
  for (const g of sortByTable(groupByMentor(regs))) {
    for (const reg of g.registrations) {
      const submitted = formatDate(reg.createdAt);
      const base = { Mentor: g.mentorName, "Table / Group": reg.tableGroup };
      if (reg.students.length === 0) {
        rows.push({ "#": ++n, ...base, "Student Name": "", School: "", Email: "", Submitted: submitted });
      }
      for (const s of reg.students) {
        rows.push({
          "#": ++n,
          ...base,
          "Student Name": s.name,
          School: s.school,
          Email: s.email,
          Submitted: submitted,
        });
      }
    }
  }
  return rows;
}

/** Build and download a real .xlsx workbook — one sheet per session. */
export function exportXlsx(registrations: Registration[]): void {
  const wb = XLSX.utils.book_new();
  const sessions = sessionList(registrations);

  if (sessions.length === 0) {
    XLSX.utils.book_append_sheet(wb, sheetFrom([EMPTY_STUDENT_ROW], XLSX_WIDTHS), "Students");
  } else {
    for (const name of sessions) {
      const regs = registrations.filter((r) => (r.session || NO_SESSION) === name);
      const rows = sessionStudentRows(regs);
      XLSX.utils.book_append_sheet(
        wb,
        sheetFrom(rows.length ? rows : [EMPTY_STUDENT_ROW], XLSX_WIDTHS),
        safeSheetName(name)
      );
    }
  }

  XLSX.writeFile(wb, `mendaki-immersion-${dateStamp()}.xlsx`);
}
