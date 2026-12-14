"use client";

import {
  Accessibility,
  BriefcaseBusiness,
  CalendarDays,
  Clapperboard,
  Code2,
  FlaskConical,
  GraduationCap,
  Heart,
  Languages,
  Map,
  Megaphone,
  Presentation,
  Rocket,
  Sprout,
  Store,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AI_MODES,
  MODE_CATEGORIES,
  type ModeId,
  type ModeIcon,
} from "@/lib/ai/modes";

const icons: Record<ModeIcon, LucideIcon> = {
  "graduation-cap": GraduationCap,
  presentation: Presentation,
  flask: FlaskConical,
  store: Store,
  rocket: Rocket,
  briefcase: BriefcaseBusiness,
  sprout: Sprout,
  heart: Heart,
  accessibility: Accessibility,
  calendar: CalendarDays,
  clapperboard: Clapperboard,
  code: Code2,
  megaphone: Megaphone,
  map: Map,
  languages: Languages,
};

type Props = {
  open: boolean;
  selectedModeId: ModeId;
  onClose: () => void;
  onSelect: (modeId: ModeId) => void;
};

export function ModeSelector({
  open,
  selectedModeId,
  onClose,
  onSelect,
}: Props) {
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const filteredModes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return AI_MODES.filter((mode) =>
      !query ||
      mode.name.toLowerCase().includes(query) ||
      mode.description.toLowerCase().includes(query) ||
      MODE_CATEGORIES.find((category) => category.id === mode.category)
        ?.name.toLowerCase().includes(query),
    );
  }, [search]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto p-3 sm:p-6">
      <button
        type="button"
        aria-label="Close mode selector"
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="mode-selector-title"
        className="relative my-auto w-full max-w-6xl rounded-3xl border border-[var(--border)] bg-[var(--background-secondary)] p-5 shadow-2xl sm:p-8"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="section-label">FLEX AI · adaptive modes</p>
            <h2 id="mode-selector-title" className="mt-2 text-2xl font-semibold sm:text-3xl">
              Choose Your FLEX AI Experience
            </h2>
            <p className="mt-2 text-sm text-[var(--foreground-secondary)]">
              One AI. Different ways to help you.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="button-icon shrink-0"
            aria-label="Close mode selector"
          >
            <X size={18} />
          </button>
        </header>

        <label className="mt-6 block">
          <span className="sr-only">Search AI modes</span>
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search modes..."
            aria-label="Search modes"
            className="input-primary"
          />
        </label>

        <div className="mt-6 max-h-[65dvh] space-y-8 overflow-y-auto pr-1">
          {MODE_CATEGORIES.map((category) => {
            const modes = filteredModes.filter((mode) => mode.category === category.id);
            if (modes.length === 0) return null;

            return (
              <section key={category.id} aria-labelledby={`mode-category-${category.id}`}>
                <h3
                  id={`mode-category-${category.id}`}
                  className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--foreground-secondary)]"
                >
                  {category.name}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {modes.map((mode) => {
                    const Icon = icons[mode.icon];
                    const selected = mode.id === selectedModeId;
                    return (
                      <article
                        key={mode.id}
                        className={`rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 ${
                          selected
                            ? "border-violet-300/50 bg-violet-400/[0.08]"
                            : "border-[var(--border)] bg-[var(--card)] hover:border-violet-300/30"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet-300/15 bg-violet-400/[0.08] text-violet-200">
                            <Icon size={19} aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold">{mode.name}</h4>
                            <p className="mt-1 text-xs leading-5 text-[var(--foreground-secondary)]">
                              {mode.description}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onSelect(mode.id)}
                          className={`mt-4 h-9 w-full rounded-xl text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 ${
                            selected
                              ? "bg-violet-400/15 text-violet-100"
                              : "bg-[var(--card-hover)] text-[var(--foreground)] hover:bg-violet-400/15"
                          }`}
                        >
                          {selected ? "Selected" : "Choose mode"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {filteredModes.length === 0 && (
            <p className="py-12 text-center text-sm text-[var(--foreground-secondary)]">
              No modes match that search.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
