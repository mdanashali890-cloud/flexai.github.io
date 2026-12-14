"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Search } from "lucide-react";
import { createFirebaseClient } from "@/lib/firebase/client";
import { createFirebaseConversation } from "@/lib/firebase/firestore";

type Result = { title: string; url: string; snippet: string };

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [provider, setProvider] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);

  async function runSearch() {
    const value = query.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    setResults([]);
    setSummary("");
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: value }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error ?? "Search failed.");
      }
      setProvider(data.provider);
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Search failed.");
    } finally {
      setBusy(false);
    }
  }

  async function summarize() {
    if (!results.length || summarizing) return;
    setSummarizing(true);
    setError("");
    setSummary("");
    try {
      const firebase = createFirebaseClient();
      const user = firebase.auth.currentUser;
      if (!user) throw new Error("Sign in again to summarize results.");
      const idToken = await user.getIdToken();
      const conversationId = await createFirebaseConversation(
        firebase.db,
        user.uid,
        `Research: ${query.slice(0, 42)}`,
      );
      const sourceText = results
        .map((result, index) =>
          `[${index + 1}] ${result.title}\n${result.url}\n${result.snippet}`,
        )
        .join("\n\n");
      const content =
        `Summarize the following sourced search results for "${query}". ` +
        `Separate verified facts from uncertainty, compare the sources, and cite them using [1], [2], etc.\n\n${sourceText}`;

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          conversationId,
          messages: [{ role: "user", content }],
          language: "English",
          tool: "research",
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error ?? "Unable to summarize search results.");
      }
      if (!response.body) throw new Error("The AI did not return a summary.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setSummary(text);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to summarize results.");
    } finally {
      setSummarizing(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-5 py-8 text-[var(--foreground)]">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <Link href="/tools" className="button-icon" aria-label="Back to tools">
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-xl font-semibold">AI Search</h1>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void runSearch();
          }}
          className="mt-10 flex gap-2"
        >
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search current information..."
            className="input-primary flex-1"
          />
          <button type="submit" disabled={!query.trim() || busy} className="button-primary">
            <Search size={18} />
            <span className="hidden sm:inline">{busy ? "Searching" : "Search"}</span>
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-200">
            {error}
          </p>
        )}
        {provider && (
          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-wider text-[var(--foreground-secondary)]">
              Results from {provider}
            </p>
            {results.length > 0 && (
              <button
                type="button"
                onClick={() => void summarize()}
                disabled={summarizing}
                className="button-secondary"
              >
                {summarizing ? "Summarizing..." : "Summarize sources"}
              </button>
            )}
          </div>
        )}
        {summary && (
          <article className="mt-5 whitespace-pre-wrap rounded-xl border border-cyan-400/15 bg-cyan-400/[.03] p-5 text-sm leading-7">
            <h2 className="mb-3 font-semibold text-cyan-200">Research summary</h2>
            {summary}
          </article>
        )}
        <div className="mt-4 space-y-3">
          {results.map((result) => (
            <article key={result.url} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-5">
              <a href={result.url} target="_blank" rel="noreferrer" className="group">
                <h2 className="flex items-center gap-2 font-medium text-cyan-300 group-hover:text-cyan-200">
                  {result.title} <ExternalLink size={14} />
                </h2>
              </a>
              <p className="mt-2 text-sm leading-6 text-[var(--foreground-secondary)]">{result.snippet}</p>
              <p className="mt-3 truncate text-xs text-[var(--foreground-secondary)]">{result.url}</p>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
