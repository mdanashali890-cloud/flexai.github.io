import Link from "next/link";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="FLEX AI home">
      <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-cyan-300 via-blue-500 to-indigo-600 shadow-[0_0_24px_rgba(56,189,248,.28)]">
        <span className="absolute h-4 w-4 rotate-45 rounded-sm border-2 border-white" />
        <span className="absolute h-2 w-2 rotate-45 rounded-sm bg-white" />
      </span>
      {!compact && (
        <span className="text-lg font-semibold tracking-tight text-white">
          FLEX <span className="text-cyan-300">AI</span>
        </span>
      )}
    </Link>
  );
}
