import Link from "next/link";
import { cn } from "@/lib/utils";

/** The landing's mark: a dotted route from a start stop to an orange destination. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 34 16" aria-hidden="true" className={cn("h-4 w-[34px] shrink-0", className)}>
      <path d="M3 13 C 12 13, 14 3, 31 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="2 3.5" />
      <circle cx="3" cy="13" r="3" fill="currentColor" />
      <circle cx="31" cy="3" r="3.2" className="fill-route" />
    </svg>
  );
}

export function Logo({ href = "/", className, tone = "default" }: { href?: string; className?: string; tone?: "default" | "light" }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 rounded-md text-[22px] font-extrabold tracking-[-0.04em] outline-none focus-visible:ring-3 focus-visible:ring-ring",
        tone === "light" && "text-white",
        className,
      )}
    >
      <LogoMark />
      <span>Jatra</span>
    </Link>
  );
}
