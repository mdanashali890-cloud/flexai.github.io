"use client";

import { ChevronDown, Bot, Cpu } from "lucide-react";
import { useState } from "react";

type Model = {
  id: string;
  name: string;
  provider: string;
  description?: string;
};

type ModelSelectorProps = {
  models: Model[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  provider: string;
};

export function ModelSelector({
  models,
  selectedModel,
  onModelChange,
  provider,
}: ModelSelectorProps) {
  const [open, setOpen] = useState(false);

  const selected = models.find((m) => m.id === selectedModel) || models[0];

  function getProviderIcon(provider: string) {
    switch (provider) {
      case "groq":
        return <Cpu size={16} />;
      case "nvidia":
        return <Bot size={16} />;
      default:
        return <Bot size={16} />;
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex min-w-0 w-full max-w-64 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 text-left transition-all hover:border-violet-300/35 sm:gap-3 sm:px-3"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-400/10 text-violet-200">
          {getProviderIcon(provider)}
        </div>
        <div className="flex-1 overflow-hidden">
          <p className="truncate text-sm font-medium text-[var(--foreground)]">
            {selected?.name || "Select model"}
          </p>
          <p className="truncate text-xs text-[var(--foreground-secondary)]">
            {provider}
          </p>
        </div>
        <ChevronDown
          size={18}
          className={`text-[var(--foreground-secondary)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute bottom-full left-0 mb-2 z-50 w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-xl">
            <div className="max-h-64 overflow-y-auto p-2">
              {models.map((model) => (
                <button
                  key={model.id}
                  onClick={() => {
                    onModelChange(model.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors ${
                    selectedModel === model.id
                      ? "bg-[var(--primary-light)] text-[var(--primary)]"
                      : "text-[var(--foreground-secondary)] hover:bg-[var(--card-hover)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--background-secondary)]">
                    {getProviderIcon(model.provider)}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate text-sm font-medium">
                      {model.name}
                    </p>
                    {model.description && (
                      <p className="truncate text-xs opacity-70">
                        {model.description}
                      </p>
                    )}
                  </div>
                  {selectedModel === model.id && (
                    <div className="h-2 w-2 rounded-full bg-[var(--primary)]" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
