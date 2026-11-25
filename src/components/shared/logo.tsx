import Link from "next/link";
import { cn } from "@/lib/utils";

/** Flat mark: a dotted route from a start stop to a marigold destination. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <rect width="32" height="32" rx="8" className="fill-ink" />
      <path
        d="M8.5 22.5c3.5 0 4-6 7.5-6s4.5-7.5 7.5-7.5"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="0.1 4.2"
        className="stroke-ink-foreground"
      />
      <circle cx="8.5" cy="22.5" r="2.4" className="fill-ink-foreground" />
      <circle cx="23.5" cy="9" r="2.6" fill="#e0b155" />
    </svg>
  );
}

export function Logo({ href = "/", className, tone = "default" }: { href?: string; className?: string; tone?: "default" | "light" }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 rounded-md text-[17px] font-medium tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring",
        tone === "light" && "text-white",
        className,
      )}
    >
      <LogoMark />
      <span>Jatra</span>
    </Link>
  );
}
