"use client";

import { Check, Copy, Square, Volume2 } from "lucide-react";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import type { AttachmentMetadata } from "@/lib/types";

type Props = {
  content: string;
  role: "user" | "assistant";
  createdAt?: string;
  attachments?: AttachmentMetadata[];
  voiceEnabled?: boolean;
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
    <div>
      {role === "assistant" ? (
        <div className="markdown">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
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
                      customStyle={{ margin: 0, background: "#05070d", padding: "1rem" }}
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
        <p className="whitespace-pre-wrap text-[15px] leading-7">{content}</p>
      )}
      {attachments && attachments.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {attachments.map((attachment) => (
            <a
              key={attachment.id}
              href={attachment.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2 text-xs text-cyan-200 hover:bg-white/[.06]"
            >
              {attachment.type === "image" ? "Image" : "Document"}: {attachment.name}
            </a>
          ))}
        </div>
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
