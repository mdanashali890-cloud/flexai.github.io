"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Paperclip, Send } from "lucide-react";
import { createFirebaseClient } from "@/lib/firebase/client";
import { createFirebaseConversation } from "@/lib/firebase/firestore";
import { uploadAttachment } from "@/lib/files/attachments";
import type { AttachmentMetadata, ChatMessage } from "@/lib/types";
import type { ToolId } from "@/lib/ai/tools";
import { ChatMessageView } from "@/components/chat-message";

type Props = {
  title: string;
  description: string;
  placeholder: string;
  tool?: ToolId;
  documentMode?: boolean;
};

export function ToolWorkspace({
  title,
  description,
  placeholder,
  tool,
  documentMode = false,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [attachments, setAttachments] = useState<AttachmentMetadata[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setError("");
    try {
      const firebase = createFirebaseClient();
      const user = firebase.auth.currentUser;
      if (!user) throw new Error("Sign in again to upload files.");
      let id = conversationId;
      if (!id) {
        id = await createFirebaseConversation(
          firebase.db,
          user.uid,
          `${title}: ${file.name.slice(0, 35)}`,
        );
        setConversationId(id);
      }
      const metadata = await uploadAttachment(
        firebase.storage,
        user.uid,
        id,
        file,
      );
      setAttachments((current) => [...current, metadata].slice(0, 5));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to upload file.");
    }
  }

  async function send() {
    const content = input.trim();
    if (!content || busy) return;
    setBusy(true);
    setError("");
    setInput("");

    try {
      const firebase = createFirebaseClient();
      const user = firebase.auth.currentUser;
      if (!user) throw new Error("Sign in again to continue.");
      const idToken = await user.getIdToken();
      let id = conversationId;
      if (!id) {
        id = await createFirebaseConversation(
          firebase.db,
          user.uid,
          `${title}: ${content.slice(0, 42)}`,
        );
        setConversationId(id);
      }

      const history: ChatMessage[] = [
        ...messages,
        {
          role: "user",
          content,
          created_at: new Date().toISOString(),
          attachments,
        },
      ];
      setMessages(history);

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          conversationId: id,
          messages: history,
          language: "English",
          tool,
          attachments,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Unable to reach FLEX AI.");
      }
      if (!response.body) throw new Error("The AI did not return a response.");

      setMessages((current) => [
        ...current,
        { role: "assistant", content: "", created_at: new Date().toISOString() },
      ]);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let contentText = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        contentText += decoder.decode(value, { stream: true });
        setMessages((current) =>
          current.map((message, index) =>
            index === current.length - 1
              ? { ...message, content: contentText }
              : message,
          ),
        );
      }
      setAttachments([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to complete request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] px-5 py-4">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <Link href="/tools" className="button-icon" aria-label="Back to tools">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="font-semibold">{title}</h1>
            <p className="text-xs text-[var(--foreground-secondary)]">{description}</p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-73px)] max-w-4xl flex-col px-5">
        <div className="flex-1 py-8">
          {messages.length === 0 ? (
            <div className="mx-auto mt-16 max-w-xl text-center">
              <h2 className="text-2xl font-semibold">{title}</h2>
              <p className="mt-3 text-sm text-[var(--foreground-secondary)]">{description}</p>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`rounded-2xl border p-5 ${
                    message.role === "assistant"
                      ? "border-cyan-400/15 bg-cyan-400/[.03]"
                      : "border-[var(--border)] bg-[var(--card)]"
                  }`}
                >
                  <ChatMessageView
                    content={message.content}
                    role={message.role}
                    attachments={message.attachments}
                  />
                </div>
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
              {error}
            </p>
          )}
        </div>

        {attachments.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {attachments.map((attachment) => (
              <span key={attachment.id} className="rounded-full border border-[var(--border)] px-3 py-1 text-xs">
                {attachment.name}
              </span>
            ))}
          </div>
        )}
        <div className="sticky bottom-0 border-t border-[var(--border)] bg-[var(--background)] py-4">
          <div className="flex items-end gap-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2">
            {documentMode && (
              <>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="button-icon"
                  aria-label="Upload document"
                >
                  <Paperclip size={18} />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  hidden
                  accept=".pdf,.docx,.txt"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void upload(file);
                  }}
                />
              </>
            )}
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              rows={1}
              placeholder={placeholder}
              className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2 outline-none"
            />
            <button
              type="button"
              onClick={() => void send()}
              disabled={!input.trim() || busy}
              className="button-primary"
              aria-label="Send"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
