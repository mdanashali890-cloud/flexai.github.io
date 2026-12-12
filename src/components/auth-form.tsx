"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  createFirebaseSession,
  firebaseErrorMessage,
  loginFirebaseUser,
  loginFirebaseWithGoogle,
  registerFirebaseUser,
} from "@/lib/firebase/auth";
import { Logo } from "@/components/logo";

type Props = { mode: "login" | "signup" };

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isSignup = mode === "signup";

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = isSignup
        ? await registerFirebaseUser(email, password, name)
        : await loginFirebaseUser(email, password);
      await createFirebaseSession(await user.getIdToken());
      router.push("/firebase-dashboard");
      router.refresh();
    } catch (caught) {
      setError(firebaseErrorMessage(caught));
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError("");
    try {
      const user = await loginFirebaseWithGoogle();
      await createFirebaseSession(await user.getIdToken());
      router.push("/firebase-dashboard");
      router.refresh();
    } catch (caught) {
      setError(firebaseErrorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#05070d] px-5 py-12 text-slate-100">
      <div className="w-full max-w-md">
        <div className="mb-10 flex justify-center"><Logo /></div>
        <div className="auth-card">
          <h1 className="text-2xl font-semibold text-white">{isSignup ? "Create your FLEX account" : "Welcome back"}</h1>
          <p className="mt-2 text-sm text-slate-400">
            {isSignup ? "Start thinking beyond with your own private workspace." : "Sign in to continue to your workspace."}
          </p>

          <button onClick={google} disabled={busy} className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[.03] px-4 py-3 text-sm text-white transition hover:bg-white/[.06] disabled:opacity-50">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-xs font-bold text-blue-600">G</span>
            Continue with Google
          </button>
          <div className="my-6 flex items-center gap-3 text-xs text-slate-600">
            <span className="h-px flex-1 bg-white/10" /> OR <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            {isSignup && (
              <label className="block text-sm text-slate-300">Full name
                <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} className="auth-input mt-2" autoComplete="name" />
              </label>
            )}
            <label className="block text-sm text-slate-300">Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="auth-input mt-2" autoComplete="email" />
            </label>
            <label className="block text-sm text-slate-300">Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className="auth-input mt-2" autoComplete={isSignup ? "new-password" : "current-password"} />
            </label>
            {!isSignup && <Link href="/forgot-password" className="block text-right text-xs text-cyan-300 hover:text-cyan-200">Forgot password?</Link>}
            {error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
            <button disabled={busy} className="button-primary w-full justify-center py-3 disabled:opacity-50">
              {busy ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">
            {isSignup ? "Already have an account?" : "New to FLEX AI?"}{" "}
            <Link href={isSignup ? "/login" : "/signup"} className="text-cyan-300 hover:text-cyan-200">{isSignup ? "Sign in" : "Create account"}</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
