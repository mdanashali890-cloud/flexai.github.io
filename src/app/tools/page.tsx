import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Code2,
  FileText,
  ImageIcon,
  Mic,
  Search,
  PenTool,
} from "lucide-react";
import { verifyFirebaseIdToken } from "@/lib/firebase/server-auth";
import { Logo } from "@/components/logo";

export const instant = false;

const tools = [
  { href: "/search", title: "AI Search", description: "Search the web and compare sourced results.", icon: Search },
  { href: "/image", title: "AI Image", description: "Generate images from detailed prompts.", icon: ImageIcon },
  { href: "/documents", title: "Documents", description: "Summarize and question PDF, TXT, or DOCX files.", icon: FileText },
  { href: "/voice", title: "Voice", description: "Speak with browser speech recognition and read responses aloud.", icon: Mic },
  { href: "/coding", title: "Coding", description: "Write, explain, review, and debug code.", icon: Code2 },
  { href: "/education", title: "Education", description: "Learn concepts, review chapters, and practice.", icon: BookOpen },
  { href: "/business", title: "Business", description: "Plan ideas, marketing, and productivity workflows.", icon: BriefcaseBusiness },
  { href: "/writing", title: "Writing", description: "Draft, rewrite, summarize, and improve text.", icon: PenTool },
];

export default async function ToolsPage() {
  const session = (await cookies()).get("firebase_session")?.value;
  if (!session || !(await verifyFirebaseIdToken(session))) redirect("/login");

  return (
    <main className="min-h-dvh overflow-hidden bg-[var(--background)] px-5 py-6 text-[var(--foreground)] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/firebase-dashboard" className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm text-[var(--foreground-secondary)] transition hover:border-violet-300/30 hover:text-[var(--foreground)]">
            Back to chat
          </Link>
        </div>
        <div className="relative pt-14 sm:pt-20">
          <p className="section-label">FLEX AI workspace · tools</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">Choose your next move</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--foreground-secondary)] sm:text-base">
            Dedicated workspaces for research, documents, images, voice, coding, study, and business.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          {tools.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={title}
              href={href}
              className="group relative flex min-h-56 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 transition duration-200 hover:-translate-y-1 hover:border-violet-300/35 hover:bg-[var(--card-hover)] sm:p-6"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl border border-violet-300/10 bg-violet-400/[0.09] text-violet-200 transition group-hover:border-violet-300/25 group-hover:bg-violet-400/[0.14]">
                <Icon size={20} />
              </div>
              <h2 className="mt-5 text-base font-semibold">{title}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-[var(--foreground-secondary)]">{description}</p>
              <span className="mt-5 flex items-center gap-2 text-sm font-medium text-violet-200">
                Open workspace <ArrowRight size={15} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
