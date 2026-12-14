"use client";

import Link from "next/link";
import {
  ArrowUp,
  Image,
  Menu,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Settings,
  SquarePen,
  X,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/logo";

const prompts = [
  { title: "Analyze data", text: "Help me understand a dataset" },
  { title: "Write anything", text: "Draft an email or document" },
  { title: "Learn something", text: "Explain a topic step by step" },
  { title: "Create an image", text: "Turn an idea into an image" },
];

export function Landing() {
  const [open, setOpen] = useState(false);

  return (
    <main className="landing-app flex h-dvh min-h-0 w-full min-w-0 overflow-hidden bg-[#212121] text-[#ececec]">
      <aside
        className={`${open ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-[260px] shrink-0 flex-col bg-[#171717] p-3 transition-transform duration-200 md:relative md:z-auto md:translate-x-0`}
      >
        <div className="flex h-12 items-center justify-between px-2">
          <Logo compact />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white md:hidden"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <Link
          href="/dashboard"
          className="mt-2 flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-white/[0.06]"
        >
          <SquarePen size={17} />
          New chat
        </Link>

        <nav className="mt-2 space-y-1" aria-label="Workspace">
          <Link href="/search" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-slate-300 hover:bg-white/[0.06]">
            <Search size={16} /> Search
          </Link>
          <Link href="/image" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-slate-300 hover:bg-white/[0.06]">
            <Image size={16} /> Image
          </Link>
        </nav>

        <div className="mt-6 px-3 text-xs text-slate-500">Recent</div>
        <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
          {["FLEX AI welcome", "Website planning", "Business ideas"].map((chat) => (
            <Link
              key={chat}
              href="/dashboard"
              className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-slate-300 hover:bg-white/[0.06]"
            >
              <MessageSquare size={15} className="shrink-0" />
              <span className="truncate">{chat}</span>
            </Link>
          ))}
        </div>

        <Link
          href="/settings"
          className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-300 hover:bg-white/[0.06]"
        >
          <Settings size={17} /> Settings
        </Link>
      </aside>

      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
        />
      )}

      <section className="landing-workspace relative flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 w-full shrink-0 items-center justify-between gap-2 px-3 md:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-lg p-2 text-slate-300 hover:bg-white/[0.06] md:hidden"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span className="text-sm font-semibold">FLEX AI</span>
          </div>
          <Link href="/login" className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/[0.06]">
            Sign in
          </Link>
        </header>

        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full min-w-0 max-w-[1120px] flex-col justify-start px-4 py-8 md:justify-center md:px-6">
            <div className="text-center">
              <h1 className="text-xl font-medium text-white md:text-2xl">What can I help with?</h1>

              <div className="mx-auto mt-7 grid w-full max-w-[960px] grid-cols-1 gap-2 min-[520px]:grid-cols-2 min-[1200px]:grid-cols-4">
                {prompts.map((prompt) => (
                  <Link
                    key={prompt.title}
                    href="/dashboard"
                    className="min-h-[82px] min-w-0 rounded-xl border border-white/[0.08] p-3 text-left hover:bg-white/[0.04]"
                  >
                    <span className="block text-sm font-medium">{prompt.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-400">{prompt.text}</span>
                  </Link>
                ))}
              </div>
            </div>

          </div>
        </div>

        <div className="landing-composer w-full shrink-0 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 md:px-6">
          <div className="mx-auto w-full max-w-[1120px]">
            <div className="rounded-[22px] border border-white/[0.11] bg-[#2f2f2f] p-2 shadow-[0_8px_30px_rgba(0,0,0,.18)] focus-within:border-white/[0.22]">
                <div className="flex min-h-12 min-w-0 items-end gap-1">
                  <Link href="/dashboard" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-300 hover:bg-white/[0.08]" aria-label="Add attachment">
                    <Plus size={20} />
                  </Link>
                  <textarea
                    rows={1}
                    className="max-h-32 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-[9px] text-[15px] leading-6 text-white outline-none placeholder:text-slate-400 focus-visible:ring-0"
                    placeholder="Ask anything"
                    aria-label="Message"
                  />
                  <Link href="/dashboard" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#ececec] text-[#212121] hover:bg-white" aria-label="Send message">
                    <ArrowUp size={18} />
                  </Link>
                </div>
                <div className="flex min-w-0 items-center gap-1 px-1 pb-1">
                  <Link href="/dashboard" className="flex h-8 items-center gap-2 rounded-full px-2 text-xs text-slate-300 hover:bg-white/[0.07]">
                    <Paperclip size={14} /> Attach
                  </Link>
                  <Link href="/image" className="flex h-8 items-center gap-2 rounded-full px-2 text-xs text-slate-300 hover:bg-white/[0.07]">
                    <Image size={14} /> Image
                  </Link>
                </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-500">FLEX AI can make mistakes. Check important information.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
