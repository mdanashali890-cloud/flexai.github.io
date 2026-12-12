import Link from "next/link";
import { Logo } from "@/components/logo";

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy"><p>FLEX AI stores account information and private conversations only to provide the service. Your conversations are protected by authentication and database row-level security.</p><p>We do not sell personal data. AI requests are processed through your configured server-side provider. Configure provider data-retention terms before production use.</p><p>For privacy requests, contact us through the contact page.</p></LegalPage>;
}

function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return <main className="min-h-screen bg-[#05070d] px-5 py-8 text-slate-100"><div className="mx-auto max-w-3xl"><div className="flex items-center justify-between"><Logo /><Link href="/" className="text-sm text-slate-400">Home</Link></div><h1 className="mt-24 text-4xl font-semibold text-white">{title}</h1><div className="mt-8 space-y-5 leading-8 text-slate-400">{children}</div></div></main>;
}
