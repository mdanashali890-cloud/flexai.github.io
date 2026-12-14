"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, WandSparkles } from "lucide-react";

export default function ImagePage() {
  const [prompt, setPrompt] = useState("");
  const [ratio, setRatio] = useState<"1:1" | "16:9" | "9:16">("1:1");
  const [imageUrl, setImageUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    const value = prompt.trim();
    if (!value || busy) return;
    setBusy(true);
    setError("");
    setImageUrl("");
    try {
      const response = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: value, aspectRatio: ratio }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Image generation failed.");
      setImageUrl(data.url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Image generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-5 py-8 text-[var(--foreground)]">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3">
          <Link href="/tools" className="button-icon" aria-label="Back to tools">
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-xl font-semibold">AI Image</h1>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <label className="text-sm text-[var(--foreground-secondary)]">
              Image prompt
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                rows={7}
                placeholder="Describe the subject, style, lighting, and composition..."
                className="input-primary mt-2 min-h-40 resize-y"
              />
            </label>
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm text-[var(--foreground-secondary)]">Aspect ratio</legend>
              <div className="grid grid-cols-3 gap-2">
                {(["1:1", "16:9", "9:16"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRatio(value)}
                    className={`rounded-lg border px-2 py-2 text-xs ${
                      ratio === value
                        ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
                        : "border-[var(--border)]"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              onClick={() => void generate()}
              disabled={!prompt.trim() || busy}
              className="button-primary mt-5 w-full justify-center"
            >
              <WandSparkles size={18} />
              {busy ? "Generating..." : "Generate"}
            </button>
            {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
          </aside>

          <section className="grid min-h-[520px] place-items-center overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            {imageUrl ? (
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={prompt}
                  className="max-h-[680px] max-w-full rounded-xl object-contain"
                />
                <a
                  href={imageUrl}
                  download="flex-ai-image"
                  className="button-secondary absolute bottom-3 right-3"
                >
                  <Download size={16} /> Download
                </a>
              </div>
            ) : (
              <p className="text-sm text-[var(--foreground-secondary)]">
                {busy ? "Creating your image..." : "Your generated image will appear here."}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
