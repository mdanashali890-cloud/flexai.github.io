"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  createFirebaseSession,
  firebaseErrorMessage,
  loginFirebaseGuestUser,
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
  const firebaseConfigured = [
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  ].every(Boolean);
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

  async function guest() {
    setBusy(true);
    setError("");
    try {
      const user = await loginFirebaseGuestUser();
      await createFirebaseSession(await user.getIdToken());
      router.push("/firebase-dashboard");
      router.refresh();
    } catch (caught) {
      setError(firebaseErrorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell relative grid min-h-dvh place-items-center overflow-hidden bg-[#090B12] px-4 py-8 text-slate-100 sm:px-6">
      <div className="pointer-events-none absolute left-1/2 top-[-180px] h-[460px] w-[680px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.14),transparent_68%)] blur-2xl" />
      <div className="auth-container relative w-full">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <div className="auth-card w-full">
          <h1 className="text-center text-[28px] font-semibold tracking-[-0.03em] text-white">{isSignup ? "Create your account" : "Welcome back"}</h1>
          <p className="mt-2 text-center text-sm leading-6 text-slate-400">
            {isSignup ? "Start thinking beyond with your own private workspace." : "Sign in to continue to your workspace."}
          </p>

          <button onClick={google} disabled={busy || !firebaseConfigured} className="auth-google mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,.04)] transition hover:border-white/[0.18] hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-xs font-bold text-blue-600">G</span>
            Continue with Google
          </button>
          {!isSignup && (
            <div className="mt-3">
              <button
                type="button"
                onClick={guest}
                disabled={busy || !firebaseConfigured}
                className="auth-google flex w-full items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/[.06] px-4 text-sm text-violet-100 transition hover:bg-violet-400/[.1] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Continue as Guest
              </button>
              <p className="mt-2 text-center text-xs text-slate-500">
                You can create an account later to keep access to this chat history.
              </p>
            </div>
          )}
          <div className="my-4 flex items-center gap-3 text-xs font-medium text-slate-600">
            <span className="h-px flex-1 bg-white/10" /> OR <span className="h-px flex-1 bg-white/10" />
          </div>

          <form onSubmit={submit} className="auth-form space-y-4">
            {isSignup && (
              <label className="block text-sm text-slate-300" htmlFor="auth-name">Full name
                <input id="auth-name" name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} className="auth-input mt-1.5" autoComplete="name" />
              </label>
            )}
            <label className="block text-sm text-slate-300" htmlFor="auth-email">Email
              <input id="auth-email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="auth-input mt-1.5" autoComplete="email" spellCheck={false} />
            </label>
            <label className="block text-sm text-slate-300" htmlFor="auth-password">Password
              <input id="auth-password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className="auth-input mt-1.5" autoComplete={isSignup ? "new-password" : "current-password"} />
            </label>
            {!isSignup && <Link href="/forgot-password" className="block text-right text-xs text-cyan-300 hover:text-cyan-200">Forgot password?</Link>}
            {!firebaseConfigured && (
              <p role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-4 py-3 text-sm leading-5 text-amber-100">
                Sign-in setup is incomplete. Add the Firebase web-app values in <code className="font-mono text-xs">.env.local</code>, then restart the app.
              </p>
            )}
            {error && <p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
            <button disabled={busy || !firebaseConfigured} className="auth-submit button-primary w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Please wait…" : isSignup ? "Create Account" : "Sign In"}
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
