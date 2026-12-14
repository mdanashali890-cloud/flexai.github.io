"use client";

import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardList,
  Code2,
  Copy,
  FileText,
  Languages,
  Lightbulb,
  MapPin,
  Megaphone,
  Search,
  ShoppingBag,
  Sparkles,
  Square,
  Users,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import type { AttachmentMetadata } from "@/lib/types";
import type {
  NextStepRecommendation,
  RecommendationIcon,
} from "@/lib/ai/recommendations";

type Props = {
  content: string;
  role: "user" | "assistant";
  createdAt?: string;
  attachments?: AttachmentMetadata[];
  voiceEnabled?: boolean;
  recommendations?: NextStepRecommendation[];
  onRecommendationSelect?: (prompt: string) => void;
};

const recommendationIcons: Record<RecommendationIcon, LucideIcon> = {
  sparkles: Sparkles,
  "book-open": BookOpen,
  clipboard: ClipboardList,
  search: Search,
  lightbulb: Lightbulb,
  chart: BarChart3,
  file: FileText,
  code: Code2,
  users: Users,
  calendar: CalendarDays,
  map: MapPin,
  languages: Languages,
  store: ShoppingBag,
  megaphone: Megaphone,
};

function formatTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatMessageView({
  content,
  role,
  createdAt,
  attachments,
  voiceEnabled = false,
  recommendations,
  onRecommendationSelect,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  }

  function speak() {
    if (!voiceEnabled || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  return (
    <div className="min-w-0 max-w-full">
      {role === "assistant" ? (
        <div className="markdown min-w-0 max-w-full">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              table({ children }) {
                return (
                  <div
                    className="markdown-table-scroll"
                    role="region"
                    aria-label="Scrollable table"
                    tabIndex={0}
                  >
                    <table>{children}</table>
                  </div>
                );
              },
              code({ className, children }) {
                const language = /language-(\w+)/.exec(className ?? "")?.[1];
                const code = String(children).replace(/\n$/, "");
                if (!language) {
                  return <code className={className}>{children}</code>;
                }
                return (
                  <div className="relative my-4 overflow-hidden rounded-xl border border-white/10">
                    <div className="flex items-center justify-between border-b border-white/8 bg-white/[.03] px-3 py-2 text-xs text-slate-400">
                      <span>{language}</span>
                      <button
                        type="button"
                        onClick={() => copyText(code)}
                        className="flex items-center gap-1 hover:text-white"
                      >
                        {copied ? <Check size={13} /> : <Copy size={13} />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <SyntaxHighlighter
                      language={language}
                      style={oneDark}
                      customStyle={{
                        margin: 0,
                        maxWidth: "100%",
                        overflowX: "auto",
                        whiteSpace: "pre",
                        background: "#05070d",
                        padding: "1rem",
                      }}
                    >
                      {code}
                    </SyntaxHighlighter>
                  </div>
                );
              },
            }}
          >
            {content}
          </ReactMarkdown>
        </div>
      ) : (
        <p className="max-w-full break-words whitespace-pre-wrap text-[15px] leading-7">{content}</p>
      )}
      {attachments && attachments.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {attachments.map((attachment) => (
            <a
              key={attachment.id}
              href={attachment.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="max-w-full break-words rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-violet-200 hover:bg-white/[.06]"
            >
              {attachment.type === "image" ? "Image" : "Document"}: {attachment.name}
            </a>
          ))}
        </div>
      )}
      {role === "assistant" && recommendations && recommendations.length > 0 && (
        <section
          aria-label="Recommended next steps"
          className="mt-6 border-t border-[var(--border)] pt-5"
        >
          <h3 className="mb-3 text-sm font-semibold text-[var(--foreground)]">
            Recommended Next Steps
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {recommendations.map((recommendation) => {
              const Icon = recommendationIcons[recommendation.icon];
              return (
                <li key={`${recommendation.title}-${recommendation.actionPrompt}`}>
                  <button
                    type="button"
                    disabled={!onRecommendationSelect}
                    onClick={() => onRecommendationSelect?.(recommendation.actionPrompt)}
                    className="group h-full w-full rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 text-left transition-colors hover:border-violet-300/35 hover:bg-[var(--card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
                  >
                    <span className="flex items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-violet-300/15 bg-violet-400/[.06] text-violet-200">
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--foreground)]">
                            {recommendation.title}
                          </span>
                          <ArrowUpRight
                            size={15}
                            className="shrink-0 text-violet-200 opacity-70 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="mt-1 block text-xs leading-5 text-[var(--foreground-secondary)]">
                          {recommendation.description}
                        </span>
                        <span className="mt-2 block text-xs leading-5 text-[var(--foreground-secondary)]">
                          <span className="font-medium text-violet-200">Why it helps:</span>{" "}
                          {recommendation.why}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {role === "assistant" && voiceEnabled && (
        <button
          type="button"
          onClick={speaking ? stopSpeaking : speak}
          className="mt-3 flex items-center gap-1 text-xs text-slate-600 hover:text-slate-300"
          aria-label={speaking ? "Stop text-to-speech" : "Read response aloud"}
        >
          {speaking ? <Square size={12} /> : <Volume2 size={12} />}
          {speaking ? "Stop" : "Read aloud"}
        </button>
      )}
      {createdAt && (
        <p className="mt-2 text-[10px] text-slate-600">{formatTime(createdAt)}</p>
      )}
    </div>
  );
}
