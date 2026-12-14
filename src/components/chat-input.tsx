"use client";

import {
  Send,
  Paperclip,
  Mic,
  StopCircle,
} from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { ModelSelector } from "@/components/model-selector";
import type { AttachmentMetadata } from "@/lib/types";

type ChatInputProps = {
  onSend: (message: string) => void;
  onAttachment: () => void;
  onVoiceInput?: () => void;
  onStopVoiceInput?: () => void;
  onStop?: () => void;
  disabled?: boolean;
  busy?: boolean;
  isListening?: boolean;
  isLoading?: boolean;
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  currentModel?: string;
  provider?: string;
  availableModels?: Array<{ id: string; name: string; provider: string }>;
  onModelSelect?: (model: string) => void;
  attachments?: AttachmentMetadata[];
  onRemoveAttachment?: (attachmentId: string) => void;
};

export function ChatInput({
  onSend,
  onAttachment,
  onVoiceInput,
  onStopVoiceInput,
  onStop,
  disabled = false,
  busy = false,
  isListening = false,
  isLoading = false,
  placeholder = "Type your message...",
  value,
  onChange,
  currentModel,
  provider,
  availableModels = [],
  onModelSelect,
  attachments = [],
  onRemoveAttachment,
}: ChatInputProps) {
  const [internalMessage, setInternalMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const message = value ?? internalMessage;

  useEffect(() => {
    if (value !== undefined) {
      autoResizeTextarea();
    }
  }, [value]);

  function autoResizeTextarea() {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }

  function handleMessageChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (onChange) onChange(e.target.value);
    else setInternalMessage(e.target.value);
    autoResizeTextarea();
  }

  function handleSubmit() {
    const trimmed = message.trim();
    if (!trimmed || disabled || busy) return;

    onSend(trimmed);
    if (onChange) onChange("");
    else setInternalMessage("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="chat-composer z-10 w-full shrink-0 border-t border-[var(--border)] bg-[var(--background)]/95 px-3 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-xl sm:py-4 md:px-6">
      <div className="mx-auto w-full min-w-0 max-w-6xl">
        {attachments.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {attachments.map((attachment) => (
              <span key={attachment.id} className="flex max-w-full items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-xs text-[var(--foreground-secondary)]">
                <span className="max-w-48 truncate">{attachment.name}</span>
                {onRemoveAttachment && (
                  <button
                    type="button"
                    onClick={() => onRemoveAttachment(attachment.id)}
                    aria-label={`Remove ${attachment.name}`}
                    className="rounded px-1 text-[var(--foreground-secondary)] hover:bg-white/10 hover:text-[var(--foreground)]"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        )}

        <div className="relative rounded-2xl border border-[var(--border-strong)] bg-[var(--card)] p-2 shadow-[0_16px_48px_rgba(0,0,0,.22)] transition-all focus-within:border-violet-300/45 focus-within:ring-2 focus-within:ring-violet-400/10">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={handleMessageChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label="Message FLEX AI"
            disabled={disabled}
            rows={1}
            className="max-h-[200px] min-h-[52px] w-full resize-none bg-transparent px-3 py-2 text-[15px] leading-6 text-[var(--foreground)] outline-none placeholder:text-[var(--foreground-secondary)]"
          />

          <div className="flex min-w-0 items-center justify-between gap-2 px-1 pb-1 sm:px-2">
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <button
                type="button"
                onClick={onAttachment}
                disabled={disabled}
                className="button-icon h-9 w-9 rounded-xl border-transparent bg-transparent"
                title="Attach file"
                aria-label="Attach file"
              >
                <Paperclip size={18} />
              </button>

              {onVoiceInput && !isLoading && (
                <button
                  type="button"
                  onClick={isListening ? onStopVoiceInput : onVoiceInput}
                  disabled={disabled}
                  className={`button-icon ${
                    isListening ? "h-9 w-9 animate-pulse rounded-xl border-violet-300/30 bg-violet-400/10 text-violet-200" : "h-9 w-9 rounded-xl border-transparent bg-transparent"
                  }`}
                  title={isListening ? "Stop recording" : "Voice input"}
                  aria-label={isListening ? "Stop voice input" : "Start voice input"}
                >
                  {isListening ? <StopCircle size={18} /> : <Mic size={18} />}
                </button>
              )}
              {provider && onModelSelect && availableModels.length > 0 && (
                <div className="ml-1 min-w-0 w-[min(12rem,40vw)] sm:w-64">
                  <ModelSelector
                    models={availableModels}
                    selectedModel={currentModel ?? availableModels[0]?.id ?? ""}
                    onModelChange={onModelSelect}
                    provider={provider}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={busy && onStop ? onStop : handleSubmit}
              disabled={(!message.trim() && !busy) || disabled}
              aria-label={isLoading ? "Stop generating" : "Send message"}
              className="button-primary h-10 min-w-10 rounded-xl px-3 disabled:opacity-40"
            >
              {isLoading ? (
                <StopCircle size={18} />
              ) : (
                <>
                  <Send size={18} />
                  <span className="hidden sm:inline">Send</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mt-2 text-center text-[11px] text-[var(--foreground-secondary)]">
          Press <kbd className="rounded bg-[var(--card)] px-1.5 py-0.5 text-[var(--foreground)]">Enter</kbd> to send, 
          <kbd className="ml-1 rounded bg-[var(--card)] px-1.5 py-0.5 text-[var(--foreground)]">Shift + Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}
