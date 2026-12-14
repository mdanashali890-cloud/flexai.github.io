"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createFirebaseClient } from "@/lib/firebase/client";
import { confirmPasswordReset } from "firebase/auth";
import { Logo } from "@/components/logo";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const code = new URLSearchParams(location.search).get("oobCode");
    if (code) {
      try {
        const { auth } = createFirebaseClient();
        await confirmPasswordReset(auth, code, password);
        router.push("/login");
        return;
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Unable to reset password.");
        return;
      }
    }

    setError("This reset link is not a Firebase password reset link.");
  }

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#090B12] px-5 text-slate-100">
      <div className="pointer-events-none absolute left-1/2 top-[-220px] h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(118,87,255,.16),transparent_68%)] blur-2xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="auth-card">
          <h1 className="text-2xl font-semibold text-white">Choose a new password</h1>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="auth-input" placeholder="At least 8 characters" />
            {error && <p className="rounded-lg bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
            <button className="button-primary w-full justify-center py-3">Update password</button>
          </form>
        </div>
      </div>
    </main>
  );
}
