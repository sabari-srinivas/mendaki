"use client";

import { useEffect, useState } from "react";
import { RegistrationInput } from "@/lib/types";
import { submitRegistration } from "@/lib/db";
import RegistrationForm from "@/components/RegistrationForm";
import FacilitatorPanel from "@/components/FacilitatorPanel";

type Tab = "register" | "facilitator";

export default function Home() {
  const [tab, setTab] = useState<Tab>("register");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleSubmit(input: RegistrationInput) {
    await submitRegistration(input);
    setToast(
      `Submitted · ${input.mentorName} (${input.students.length} student${
        input.students.length === 1 ? "" : "s"
      })`
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Facilitator dashboard spreads to full width on desktop; Register stays narrow.
  // Mobile is identical either way (both exceed the viewport width).
  const containerMax = tab === "facilitator" ? "max-w-6xl" : "max-w-2xl";

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className={`mx-auto ${containerMax} px-5`}>
        <div className="flex items-center gap-3 py-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm shadow-teal-600/25">
            <SparkIcon />
          </div>
          <div className="leading-tight">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              MENDAKI × TCS
            </p>
            <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
              AI Immersion Registration
            </h1>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-7">
          <TabButton
            active={tab === "register"}
            onClick={() => setTab("register")}
          >
            Register
          </TabButton>
          <TabButton
            active={tab === "facilitator"}
            onClick={() => setTab("facilitator")}
          >
            Facilitator
          </TabButton>
        </div>
        </div>
      </header>

      {/* Content */}
      <main className={`mx-auto w-full ${containerMax} flex-1 px-4 pt-5 sm:pt-6`}>
        {tab === "register" ? (
          <RegistrationForm onSubmit={handleSubmit} />
        ) : (
          <FacilitatorPanel />
        )}
      </main>

      {/* Toast */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+6.25rem)] z-40 flex justify-center px-4">
          <div className="animate-slide-up flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xl shadow-slate-900/20">
            <CheckIcon />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative -mb-px pb-3 pt-1 text-sm font-medium transition-colors ${
        active ? "text-slate-900" : "text-slate-400 hover:text-slate-600"
      }`}
    >
      {children}
      {active && (
        <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-teal-600" />
      )}
    </button>
  );
}

function SparkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
      <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}
