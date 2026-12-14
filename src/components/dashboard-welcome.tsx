"use client";

import {
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { getMode, type ModeId } from "@/lib/ai/modes";
import { ShopkeeperDashboard } from "@/components/shopkeeper-dashboard";

type DashboardProps = {
  userName?: string;
  userId: string;
  modeId: ModeId;
  onPromptSelect: (prompt: string) => void;
};

export function DashboardWelcome({
  userName,
  userId,
  modeId,
  onPromptSelect,
}: DashboardProps) {
  const mode = getMode(modeId);

  return (
    <section
      aria-labelledby="welcome-title"
      className="welcome-stage mx-auto flex min-h-full w-full max-w-4xl flex-col justify-start px-5 py-10 md:justify-center sm:px-8"
    >
      <div className="welcome-content mx-auto w-full max-w-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-3">
            <span className="welcome-mark grid h-12 w-12 place-items-center rounded-2xl border border-violet-300/20 text-violet-200">
              <Sparkles size={21} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-[0.08em] text-[var(--foreground)]">
              FLEX <span className="text-violet-300">AI</span>
            </span>
          </div>
          {userName && (
            <p className="mb-3 text-sm text-[var(--foreground-secondary)]">
              Welcome back, {userName}
            </p>
          )}
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-400/[0.06] px-3 py-1 text-xs text-violet-100">
            <Sparkles size={13} aria-hidden="true" />
            {mode.name} Mode
          </div>
          <h1
            id="welcome-title"
            className="text-balance text-3xl font-semibold tracking-[-0.045em] text-[var(--foreground)] sm:text-5xl"
          >
            {mode.welcome}
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-[var(--foreground-secondary)] sm:text-base">
            {mode.description}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {mode.quickStarts.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onPromptSelect(item.prompt)}
              className="welcome-suggestion group flex min-h-[84px] items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-violet-300/35 hover:bg-[var(--card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 motion-reduce:transition-none sm:p-5"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[var(--foreground)]">
                  {item.label}
                </span>
                <span className="mt-1 block text-xs leading-5 text-[var(--foreground-secondary)]">
                  Add details and send to FLEX AI
                </span>
              </span>
              <ArrowUpRight size={17} className="shrink-0 text-violet-200" aria-hidden="true" />
            </button>
          ))}
        </div>

      </div>
      {modeId === "shopkeeper" && <ShopkeeperDashboard uid={userId} />}
    </section>
  );
}
