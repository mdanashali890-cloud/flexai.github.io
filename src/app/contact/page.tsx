"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Mail } from "lucide-react";
import { Logo } from "@/components/logo";

export default function ContactPage() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        message: form.get("message"),
      }),
    });
    const data = await response.json();
    if (!response.ok) setStatus(data.error ?? "Unable to send message.");
    else {
      setStatus("Your message has been received.");
      formElement.reset();
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#05070d] px-5 py-12 text-slate-100">
      <div className="w-full max-w-lg">
        <div className="mb-10 flex justify-center"><Logo /></div>
        <div className="auth-card">
          <Mail className="text-cyan-300" size={32} />
          <h1 className="mt-5 text-3xl font-semibold text-white">Contact FLEX AI</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">Send a support, privacy, or business inquiry to the FLEX AI team.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <input name="name" required minLength={2} className="auth-input" placeholder="Your name" />
            <input name="email" required type="email" className="auth-input" placeholder="Email address" />
            <textarea name="message" required minLength={10} rows={5} className="auth-input resize-none" placeholder="How can we help?" />
            {status && <p role="status" className="rounded-lg bg-cyan-400/10 p-3 text-sm text-cyan-200">{status}</p>}
            <button disabled={busy} className="button-primary w-full justify-center py-3 disabled:opacity-50">{busy ? "Sending…" : "Send message"}</button>
          </form>
          <Link href="/" className="mt-6 block text-center text-sm text-cyan-300">Return home</Link>
        </div>
      </div>
    </main>
  );
}
