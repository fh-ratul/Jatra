import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        d="M8 23c3.5 0 4-6 8-6s4.5-8 8-8"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="0.1 4.4"
        className="stroke-primary-foreground"
      />
      <circle cx="8" cy="23" r="2.6" className="fill-primary-foreground" />
      <circle cx="24" cy="9" r="2.6" className="fill-[oklch(0.82_0.14_80)]" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 font-heading text-lg font-semibold", className)}>
      <LogoMark />
      <span>Jatra</span>
    </Link>
  );
}
