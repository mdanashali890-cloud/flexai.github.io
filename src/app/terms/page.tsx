import Link from "next/link";
import { Logo } from "@/components/logo";

export default function TermsPage() {
  return <main className="min-h-screen bg-[#05070d] px-5 py-8 text-slate-100"><div className="mx-auto max-w-3xl"><div className="flex items-center justify-between"><Logo /><Link href="/" className="text-sm text-slate-400">Home</Link></div><h1 className="mt-24 text-4xl font-semibold text-white">Terms of Service</h1><div className="mt-8 space-y-5 leading-8 text-slate-400"><p>FLEX AI is provided for lawful, productive use. You are responsible for the content you submit and for verifying important AI-generated information.</p><p>Do not use the service to violate law, compromise security, infringe intellectual property, or harm others.</p><p>Product features and usage limits may evolve. Review provider terms and add final business terms before commercial launch.</p></div></div></main>;
}
