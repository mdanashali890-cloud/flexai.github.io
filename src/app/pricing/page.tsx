import Link from "next/link";
import { Check } from "lucide-react";
import { Logo } from "@/components/logo";

const plans = [
  { name: "Free", price: "$0", description: "For everyday questions and exploration.", features: ["Core conversations", "Indian language support", "Private chat history", "Standard usage limits"] },
  { name: "Premium", price: "Soon", description: "For high-volume work and advanced creativity.", features: ["Higher usage limits", "Priority access", "Advanced models", "Document and image tools"] },
];

export default function PricingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#090B12] px-5 py-8 text-slate-100">
      <div className="pointer-events-none absolute left-1/2 top-[-260px] h-[620px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(118,87,255,.16),transparent_68%)] blur-2xl" />
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between"><Logo /><Link href="/" className="text-sm text-slate-400 hover:text-white">Back to home</Link></div>
        <div className="mx-auto max-w-2xl pt-24 text-center">
          <p className="section-label">Simple pricing</p>
          <h1 className="mt-5 text-5xl font-semibold text-white">Start free. Upgrade when you need more.</h1>
          <p className="mt-5 text-lg text-slate-400">Flexible plans are prepared for launch. Real payments will be enabled only after business and payment credentials are configured.</p>
        </div>
        <div className="mx-auto mt-16 grid max-w-4xl gap-5 md:grid-cols-2">
          {plans.map((plan) => (
            <article key={plan.name} className={`relative rounded-3xl border p-8 shadow-[0_24px_70px_rgba(0,0,0,.22)] transition duration-300 hover:-translate-y-1 ${plan.name === "Premium" ? "border-violet-400/25 bg-[linear-gradient(145deg,rgba(118,87,255,.14),rgba(38,198,218,.035))]" : "border-white/[0.08] bg-white/[0.025]"}`}>
              <h2 className="text-xl font-medium text-white">{plan.name}</h2>
              <p className="mt-2 text-sm text-slate-500">{plan.description}</p>
              <p className="mt-7 text-4xl font-semibold text-white">{plan.price}</p>
              <ul className="mt-7 space-y-3">{plan.features.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-slate-300"><Check size={16} className="text-cyan-300" />{feature}</li>)}</ul>
              <Link href={plan.name === "Free" ? "/signup" : "/contact"} className="button-primary mt-8 w-full justify-center py-3">{plan.name === "Free" ? "Start free" : "Join waitlist"}</Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
