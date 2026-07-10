"use client";

import { useState } from "react";
import { RegistrationInput } from "@/lib/types";
import { makeId } from "@/lib/storage";

interface Props {
  onSubmit: (input: RegistrationInput) => Promise<void>;
}

interface StudentDraft {
  id: string;
  name: string;
  school: string;
  email: string;
}

function emptyStudent(): StudentDraft {
  return { id: makeId(), name: "", school: "", email: "" };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 👉 Rename / add / remove sessions here to match your event.
const SESSIONS = ["Session 1", "Session 2"];

const inputBase =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

export default function RegistrationForm({ onSubmit }: Props) {
  const [session, setSession] = useState("");
  const [mentorName, setMentorName] = useState("");
  const [tableGroup, setTableGroup] = useState("");
  const [students, setStudents] = useState<StudentDraft[]>([emptyStudent()]);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function updateStudent(id: string, patch: Partial<StudentDraft>) {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  }

  function addStudent() {
    setStudents((prev) => [...prev, emptyStudent()]);
  }

  function removeStudent(id: string) {
    setStudents((prev) =>
      prev.length === 1 ? prev : prev.filter((s) => s.id !== id)
    );
  }

  function studentError(s: StudentDraft): string | null {
    if (!s.name.trim() && !s.school.trim() && !s.email.trim()) {
      return "empty"; // ignored on submit if truly blank
    }
    if (!s.name.trim()) return "Student name is required.";
    if (!s.school.trim()) return "School is required.";
    if (!s.email.trim()) return "Email is required.";
    if (!EMAIL_RE.test(s.email.trim())) return "Enter a valid email.";
    return null;
  }

  const filledStudents = students.filter(
    (s) => s.name.trim() || s.school.trim() || s.email.trim()
  );

  const mentorOk = mentorName.trim() && tableGroup.trim();
  const studentsOk =
    filledStudents.length > 0 &&
    filledStudents.every((s) => studentError(s) === null);
  const formValid = Boolean(session && mentorOk && studentsOk);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setSubmitError(null);
    if (!formValid) {
      const el = document.querySelector<HTMLElement>("[data-invalid='true']");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const cleanStudents = filledStudents.map((s) => ({
      name: s.name.trim(),
      school: s.school.trim(),
      email: s.email.trim(),
    }));

    setSubmitting(true);
    try {
      await onSubmit({
        session,
        mentorName: mentorName.trim(),
        tableGroup: tableGroup.trim(),
        students: cleanStudents,
      });
      // reset on success
      setSession("");
      setMentorName("");
      setTableGroup("");
      setStudents([emptyStudent()]);
      setTouched(false);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Could not submit. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-28">
      {/* Session card */}
      <section
        data-invalid={touched && !session ? "true" : "false"}
        className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
      >
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
            <CalendarIcon />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Session<span className="ml-0.5 text-teal-600">*</span>
            </h2>
            <p className="text-xs text-slate-500">Select the session</p>
          </div>
        </div>

        <div className="relative">
          <select
            value={session}
            onChange={(e) => setSession(e.target.value)}
            className={`${inputBase} appearance-none pr-10 ${
              session ? "text-slate-900" : "text-slate-400"
            }`}
          >
            <option value="" disabled>
              Select a session
            </option>
            {SESSIONS.map((opt) => (
              <option key={opt} value={opt} className="text-slate-900">
                {opt}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            <ChevronDownIcon />
          </span>
        </div>

        {touched && !session && (
          <p className="mt-2 text-xs font-medium text-red-500">
            Please select a session.
          </p>
        )}
      </section>

      {/* Mentor card */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="mb-4 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
            <MentorIcon />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
              Mentor details
            </h2>
            <p className="text-xs text-slate-500">Your name and table</p>
          </div>
        </div>

        <div className="space-y-3.5">
          <FieldWrap
            label="Mentor name"
            required
            invalid={touched && !mentorName.trim()}
            error="Mentor name is required."
          >
            <input
              className={inputBase}
              placeholder="e.g. Aisha Rahman"
              value={mentorName}
              autoComplete="name"
              onChange={(e) => setMentorName(e.target.value)}
            />
          </FieldWrap>

          <FieldWrap
            label="Table / Group number"
            required
            invalid={touched && !tableGroup.trim()}
            error="Table / group number is required."
          >
            <input
              className={inputBase}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="e.g. 4"
              value={tableGroup}
              onChange={(e) =>
                setTableGroup(e.target.value.replace(/[^0-9]/g, ""))
              }
            />
          </FieldWrap>
        </div>
      </section>

      {/* Students card */}
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
              <StudentsIcon />
            </span>
            <div>
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
                Students
              </h2>
              <p className="text-xs text-slate-500">
                {filledStudents.length || 0} added
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3.5">
          {students.map((s, idx) => {
            const err = touched ? studentError(s) : null;
            const showErr = err && err !== "empty";
            return (
              <div
                key={s.id}
                data-invalid={showErr ? "true" : "false"}
                className="animate-slide-up rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="inline-flex items-center rounded-md bg-slate-200/70 px-2 py-0.5 text-xs font-semibold text-slate-600">
                    Student {idx + 1}
                  </span>
                  {students.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStudent(s.id)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-red-500 transition hover:bg-red-50 active:scale-95"
                      aria-label={`Remove student ${idx + 1}`}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <input
                    className={inputBase}
                    placeholder="Student name *"
                    value={s.name}
                    onChange={(e) =>
                      updateStudent(s.id, { name: e.target.value })
                    }
                  />
                  <input
                    className={inputBase}
                    placeholder="School *"
                    value={s.school}
                    onChange={(e) =>
                      updateStudent(s.id, { school: e.target.value })
                    }
                  />
                  <input
                    className={inputBase}
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    placeholder="Personal email *"
                    value={s.email}
                    onChange={(e) =>
                      updateStudent(s.id, { email: e.target.value })
                    }
                  />
                </div>

                {showErr && (
                  <p className="mt-2 text-xs font-medium text-red-500">{err}</p>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={addStudent}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99]"
        >
          <PlusIcon />
          Add another student
        </button>
      </section>

      {touched && !formValid && (
        <p className="text-center text-sm font-medium text-red-500">
          Please complete the highlighted fields.
        </p>
      )}

      {submitError && (
        <p className="text-center text-sm font-medium text-red-500">
          {submitError}
        </p>
      )}

      {/* Sticky submit bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3.5 text-[15px] font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700 active:scale-[0.99] disabled:opacity-70"
          >
            {submitting && <Spinner />}
            {submitting ? "Submitting…" : "Submit registration"}
          </button>
        </div>
      </div>
    </form>
  );
}

function FieldWrap({
  label,
  required,
  invalid,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  invalid?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block" data-invalid={invalid ? "true" : "false"}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-teal-600">*</span>}
      </span>
      {children}
      {invalid && error && (
        <span className="mt-1 block text-xs font-medium text-red-500">
          {error}
        </span>
      )}
    </label>
  );
}

function CalendarIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function MentorIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function StudentsIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M9 21v-2a4 4 0 0 1 3-3.87" />
      <circle cx="9" cy="7" r="3" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
