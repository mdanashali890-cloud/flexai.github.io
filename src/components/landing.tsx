"use client";

import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Check,
  Code2,
  Globe2,
  Languages,
  Menu,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/logo";

const features = [
  { icon: BrainCircuit, title: "Deep reasoning", text: "Thoughtful answers for complex questions, planning, and analysis." },
  { icon: Languages, title: "Indian language fluent", text: "Natural support for Hindi, Gujarati, Bengali, Tamil, Telugu, and more." },
  { icon: Code2, title: "Built for creators", text: "Write, debug, translate, summarize, and brainstorm in one workspace." },
  { icon: ShieldCheck, title: "Private by design", text: "Your conversations are protected with authentication and row-level security." },
];

export function Landing() {
  const [open, setOpen] = useState(false);

  return (
    <main className="min-h-screen overflow-hidden bg-[#05070d] text-slate-100">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-[#05070d]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex" aria-label="Main navigation">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#preview" className="transition hover:text-white">Product</a>
            <Link href="/pricing" className="transition hover:text-white">Pricing</Link>
            <Link href="/login" className="transition hover:text-white">Sign in</Link>
          </nav>
          <div className="hidden md:block">
            <Link href="/signup" className="button-primary">Try FLEX AI <ArrowRight size={16} /></Link>
          </div>
          <button onClick={() => setOpen(!open)} className="p-2 md:hidden" aria-label="Toggle navigation">
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <div className="border-t border-white/5 px-5 py-5 md:hidden">
            <div className="flex flex-col gap-4 text-slate-300">
              <a href="#features" onClick={() => setOpen(false)}>Features</a>
              <a href="#preview" onClick={() => setOpen(false)}>Product</a>
              <Link href="/pricing">Pricing</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/signup" className="button-primary w-fit">Try FLEX AI</Link>
            </div>
          </div>
        )}
      </header>

      <section className="relative mx-auto flex min-h-[92vh] max-w-7xl items-center px-5 pb-24 pt-36 sm:px-8">
        <div className="hero-glow" />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/5 px-4 py-2 text-xs font-medium text-cyan-200">
            <Sparkles size={14} /> A smarter way to think, create, and build
          </div>
          <h1 className="text-balance text-5xl font-semibold leading-[1.05] tracking-tight text-white sm:text-7xl lg:text-8xl">
            Think beyond.<br /><span className="gradient-text">Create without limits.</span>
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-slate-400 sm:text-xl">
            FLEX AI is your intelligent workspace for ideas, answers, code, and creativity—built for the way you think.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/signup" className="button-primary px-7 py-4 text-base">Start creating free <ArrowRight size={18} /></Link>
            <a href="#preview" className="button-secondary px-7 py-4 text-base">Explore the product</a>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-5 text-xs text-slate-500">
            <span className="flex items-center gap-2"><Check size={14} className="text-cyan-300" /> No credit card</span>
            <span className="flex items-center gap-2"><Check size={14} className="text-cyan-300" /> Private conversations</span>
            <span className="flex items-center gap-2"><Check size={14} className="text-cyan-300" /> Indian language support</span>
          </div>
        </div>
      </section>

      <section id="preview" className="mx-auto max-w-7xl px-5 pb-32 sm:px-8">
        <div className="product-frame">
          <div className="flex h-11 items-center gap-2 border-b border-white/5 px-4">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
            <span className="ml-4 text-xs text-slate-600">FLEX AI workspace</span>
          </div>
          <div className="grid min-h-[470px] md:grid-cols-[220px_1fr]">
            <aside className="hidden border-r border-white/5 p-5 md:block">
              <div className="mb-6 h-9 rounded-lg border border-white/10 bg-white/[.03]" />
              {[1, 2, 3, 4].map((i) => <div key={i} className="mb-3 h-8 rounded-lg bg-white/[.025]" />)}
            </aside>
            <div className="flex flex-col items-center justify-center px-6 py-14">
              <div className="mb-7 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-400/10 text-cyan-300">
                <Zap />
              </div>
              <h2 className="text-2xl font-medium text-white">What can we create today?</h2>
              <div className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
                {["Explain a complex topic", "Write a launch idea", "Review my code", "Plan a study schedule"].map((text) => (
                  <div key={text} className="rounded-xl border border-white/8 bg-white/[.025] p-4 text-sm text-slate-400">{text}</div>
                ))}
              </div>
              <div className="mt-8 flex w-full max-w-2xl items-center rounded-2xl border border-cyan-400/20 bg-black/40 p-3">
                <span className="px-2 text-sm text-slate-600">Ask FLEX anything…</span>
                <span className="ml-auto grid h-9 w-9 place-items-center rounded-xl bg-cyan-400 text-slate-950"><ArrowRight size={17} /></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-white/5 bg-white/[.015] py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="section-label">Designed for momentum</p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">Everything you need to move from idea to outcome.</h2>
          </div>
          <div className="mt-16 grid gap-5 md:grid-cols-2">
            {features.map(({ icon: Icon, title, text }) => (
              <article key={title} className="feature-card">
                <div className="mb-6 grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Icon size={21} /></div>
                <h3 className="text-xl font-medium text-white">{title}</h3>
                <p className="mt-3 leading-7 text-slate-400">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-32 sm:px-8">
        <div className="relative overflow-hidden rounded-[2rem] border border-cyan-400/15 bg-gradient-to-br from-cyan-400/10 via-blue-500/5 to-transparent p-8 sm:p-14">
          <div className="max-w-2xl">
            <Globe2 className="text-cyan-300" size={30} />
            <h2 className="mt-6 text-4xl font-semibold text-white">One assistant. Every language.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-400">
              Converse naturally in English and major Indian languages—including Hinglish and Gujlish—with context that stays intact.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {["English", "हिंदी", "ગુજરાતી", "বাংলা", "मराठी", "தமிழ்", "తెలుగు", "ಕನ್ನಡ", "മലയാളം", "ਪੰਜਾਬੀ", "اردو"].map((lang) => (
                <span key={lang} className="rounded-full border border-white/10 px-3 py-1.5 text-sm text-slate-300">{lang}</span>
              ))}
            </div>
          </div>
          <MessageSquareText className="absolute -bottom-16 -right-12 h-72 w-72 text-cyan-400/[.06]" />
        </div>
      </section>

      <footer className="border-t border-white/5 px-5 py-10 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <div className="flex flex-wrap gap-6 text-sm text-slate-500">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
          <p className="text-sm text-slate-600">© 2026 FLEX AI</p>
        </div>
      </footer>
    </main>
  );
}
