"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { fetchRegistrations, deleteRegistration } from "@/lib/db";
import { Registration } from "@/lib/types";
import RegistrationsList from "./RegistrationsList";

export default function FacilitatorPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Track auth session
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCheckingSession(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCheckingSession(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      setRegistrations(await fetchRegistrations());
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Fetch + subscribe to live changes once signed in
  useEffect(() => {
    if (!session) return;
    load();
    const channel = supabase
      .channel("registrations-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "registrations" },
        () => load()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, load]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setSigningIn(true);
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) setAuthError(error.message);
    setPassword("");
    setSigningIn(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setRegistrations([]);
  }

  async function handleDelete(ids: string[]) {
    const prev = registrations;
    const idSet = new Set(ids);
    setRegistrations((r) => r.filter((x) => !idSet.has(x.id))); // optimistic
    try {
      await Promise.all(ids.map((id) => deleteRegistration(id)));
    } catch {
      setRegistrations(prev); // revert on failure
      setDataError("Could not delete that mentor's registrations.");
    }
  }

  // ── Not configured ──────────────────────────────────────
  if (!isSupabaseConfigured) {
    return (
      <Notice
        title="Backend not connected yet"
        body="Add your Supabase URL and anon key to .env.local, then restart the dev server. See SETUP.md for the full steps."
      />
    );
  }

  // ── Checking existing session ───────────────────────────
  if (checkingSession) {
    return (
      <div className="flex justify-center py-16 text-teal-600">
        <Spinner />
      </div>
    );
  }

  // ── Signed out → sign-in form ───────────────────────────
  if (!session) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <LockIcon />
          </div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            Facilitator sign-in
          </h2>
          <p className="mt-1 max-w-xs text-sm text-slate-500">
            Only facilitators can view and download registrations.
          </p>
        </div>
        <form onSubmit={handleSignIn} className="space-y-3">
          <input
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoComplete="username"
            placeholder="Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setAuthError(null);
            }}
            className={inputCls}
          />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setAuthError(null);
            }}
            className={inputCls}
          />
          {authError && (
            <p className="text-sm font-medium text-red-500">{authError}</p>
          )}
          <button
            type="submit"
            disabled={signingIn}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white shadow-sm shadow-teal-600/20 transition hover:bg-teal-700 active:scale-[0.99] disabled:opacity-70"
          >
            {signingIn && <Spinner />}
            {signingIn ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  // ── Signed in → dashboard ───────────────────────────────
  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">Signed in as</p>
          <p className="truncate text-sm font-medium text-slate-900">
            {session.user.email}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={load}
            disabled={loadingData}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-60"
            aria-label="Refresh"
          >
            <RefreshIcon spinning={loadingData} />
          </button>
          <button
            onClick={handleSignOut}
            className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95"
          >
            Sign out
          </button>
        </div>
      </div>

      {dataError && (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-600">
          {dataError}
        </p>
      )}

      {loadingData && registrations.length === 0 ? (
        <div className="flex justify-center py-16 text-teal-600">
          <Spinner />
        </div>
      ) : (
        <RegistrationsList registrations={registrations} onDelete={handleDelete} />
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

function Notice({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{body}</p>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin" width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg className={spinning ? "animate-spin" : ""} width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 4v6h-6M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}
