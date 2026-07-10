"use client";

import { useState } from "react";
import { Registration } from "@/lib/types";
import {
  exportCsv,
  exportJson,
  exportXlsx,
  groupByMentor,
  groupStudents,
  groupTables,
  groupRegistrationIds,
  groupLatest,
  sortByTable,
  sessionList,
  NO_SESSION,
  MentorGroup,
} from "@/lib/storage";

interface Props {
  registrations: Registration[];
  onDelete: (ids: string[]) => void;
}

export default function RegistrationsList({ registrations, onDelete }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<string>("");

  const allGroups = groupByMentor(registrations);
  const totalStudents = allGroups.reduce(
    (n, g) => n + groupStudents(g).length,
    0
  );

  const sessions = sessionList(registrations);
  // Keep the active tab valid as data changes.
  const active = sessions.includes(activeSession) ? activeSession : sessions[0];

  const activeRegs = registrations.filter(
    (r) => (r.session || NO_SESSION) === active
  );
  const activeGroups = sortByTable(groupByMentor(activeRegs));

  if (registrations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-200">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M9 15h6M9 11h2" />
          </svg>
        </div>
        <h3 className="text-base font-semibold text-slate-900">
          No registrations yet
        </h3>
        <p className="mt-1 max-w-xs text-sm text-slate-500">
          Submissions from mentors will appear here in real time.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Summary + export toolbar (overall) */}
      <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="sm:flex sm:items-center sm:justify-between sm:gap-4">
          <div className="flex items-center justify-around gap-2 pb-3 sm:justify-start sm:gap-8 sm:pb-0">
            <Stat label="Mentors" value={allGroups.length} />
            <div className="h-9 w-px bg-slate-200" />
            <Stat label="Students" value={totalStudents} />
          </div>
          <div className="space-y-2 border-t border-slate-100 pt-3 sm:flex sm:items-center sm:gap-2 sm:space-y-0 sm:border-0 sm:pt-0">
            <button
              onClick={() => exportXlsx(registrations)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700 active:scale-[0.99] sm:w-auto sm:px-4"
            >
              <ExcelIcon /> Export to Excel (.xlsx)
            </button>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2">
              <button
                onClick={() => exportCsv(registrations)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 sm:px-4"
              >
                <DownloadIcon /> CSV
              </button>
              <button
                onClick={() => exportJson(registrations)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 sm:px-4"
              >
                <DownloadIcon /> JSON
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Session tabs */}
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex">
        {sessions.map((name) => {
          const count = registrations.filter(
            (r) => (r.session || NO_SESSION) === name
          ).length;
          const isActive = name === active;
          return (
            <button
              key={name}
              onClick={() => setActiveSession(name)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-semibold transition sm:flex-none sm:px-5 ${
                isActive
                  ? "bg-white text-teal-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {name}
              <span
                className={`rounded-full px-1.5 text-[11px] font-bold ${
                  isActive ? "bg-teal-50 text-teal-700" : "bg-slate-200 text-slate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active session's mentors */}
      <ul className="grid grid-cols-1 items-start gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {activeGroups.map((g) => {
          const uid = `${active}::${g.key}`;
          return (
            <MentorCard
              key={uid}
              group={g}
              open={expanded === uid}
              onToggle={() => setExpanded(expanded === uid ? null : uid)}
              confirming={confirmKey === uid}
              onConfirmToggle={(v) => setConfirmKey(v ? uid : null)}
              onDelete={() => {
                setConfirmKey(null);
                onDelete(groupRegistrationIds(g));
              }}
            />
          );
        })}
      </ul>
    </div>
  );
}

function MentorCard({
  group,
  open,
  onToggle,
  confirming,
  onConfirmToggle,
  onDelete,
}: {
  group: MentorGroup;
  open: boolean;
  onToggle: () => void;
  confirming: boolean;
  onConfirmToggle: (v: boolean) => void;
  onDelete: () => void;
}) {
  const students = groupStudents(group);
  const tables = groupTables(group).map(formatTable);
  return (
    <li className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-sm font-semibold text-teal-700">
          {initials(group.mentorName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900">
            {group.mentorName}
          </span>
          <span className="block truncate text-sm text-slate-500">
            {tables.join(", ")} · {students.length} student
            {students.length === 1 ? "" : "s"}
          </span>
        </span>
        <ChevronIcon open={open} />
      </button>

      {open && (
        <div className="animate-slide-up border-t border-slate-100 bg-slate-50 px-4 py-3">
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-teal-50 px-3 py-2 ring-1 ring-teal-100">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-teal-600 ring-1 ring-teal-100">
              <TableIcon />
            </span>
            <span className="min-w-0 text-sm">
              <span className="text-xs uppercase tracking-wide text-teal-700/70">
                {tables.length === 1 ? "Table / Group" : "Tables / Groups"}
              </span>
              <span className="block truncate font-semibold text-teal-800">
                {tables.join(", ")}
              </span>
            </span>
          </div>

          <ul className="space-y-2.5">
            {students.map((s, i) => (
              <li
                key={s.id}
                className="rounded-xl bg-white p-3 ring-1 ring-slate-200"
              >
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 text-xs font-semibold text-slate-400">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5 text-sm">
                    <p>
                      <span className="text-slate-400">Name: </span>
                      <span className="font-semibold text-slate-900">
                        {s.name}
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-400">School / Org: </span>
                      <span className="text-slate-700">{s.school}</span>
                    </p>
                    <p className="truncate">
                      <span className="text-slate-400">Email: </span>
                      <a
                        href={`mailto:${s.email}`}
                        className="text-teal-600 underline-offset-2 hover:underline"
                      >
                        {s.email}
                      </a>
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              {group.registrations.length > 1
                ? `${group.registrations.length} submissions · last ${formatDate(groupLatest(group))}`
                : formatDate(groupLatest(group))}
            </span>
            {confirming ? (
              <span className="inline-flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Delete mentor &amp; all students?
                </span>
                <button
                  onClick={onDelete}
                  className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95"
                >
                  Yes, delete
                </button>
                <button
                  onClick={() => onConfirmToggle(false)}
                  className="rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                onClick={() => onConfirmToggle(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-500 transition hover:bg-red-50 active:scale-95"
              >
                <TrashIcon /> Delete
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <div className="text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </div>
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </div>
    </div>
  );
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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

function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5M12 15V3" />
    </svg>
  );
}

function ExcelIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M9.5 12.5l5 5M14.5 12.5l-5 5" />
    </svg>
  );
}

/** Show a bare number as "Table N"; leave legacy free-text values untouched. */
function formatTable(v: string): string {
  return /^\d+$/.test(v.trim()) ? `Table ${v.trim()}` : v;
}

function TableIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M9 4v16" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
      width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
