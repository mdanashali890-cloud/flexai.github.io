"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { firebaseErrorMessage, sendFirebaseResetEmail } from "@/lib/firebase/auth";
import { Logo } from "@/components/logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await sendFirebaseResetEmail(email);
      setMessage("If that account exists, a reset link has been sent.");
    } catch (caught) {
      setError(firebaseErrorMessage(caught));
    }
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#090B12] px-5 text-slate-100">
      <div className="pointer-events-none absolute left-1/2 top-[-220px] h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(118,87,255,.16),transparent_68%)] blur-2xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="auth-card">
          <h1 className="text-2xl font-semibold text-white">Reset your password</h1>
          <p className="mt-2 text-sm text-slate-400">We’ll email you a secure reset link.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-sm text-slate-300">Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="auth-input mt-2" />
            </label>
            {message && <p className="rounded-lg bg-cyan-400/10 p-3 text-sm text-cyan-200">{message}</p>}
            {error && <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
            <button className="button-primary w-full justify-center py-3">Send reset link</button>
          </form>
          <Link href="/login" className="mt-6 block text-center text-sm text-slate-500 hover:text-white">Back to sign in</Link>
        </div>
      </div>
    </main>
  );
}
