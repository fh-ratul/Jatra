import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type Nudge = { key: string; icon: LucideIcon; title: string; detail: string; href: string; tone?: "amber" | "route" };



/** A short row of things the group needs from you next. Hidden when there's nothing. */
export function WaitingOnYou({ nudges }: { nudges: Nudge[] }) {
  if (nudges.length === 0) return null;
  return (
    <section aria-labelledby="waiting-heading" className="space-y-4">
      <h2 id="waiting-heading" className="eyebrow">
        Waiting on you
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {nudges.map(({ key, icon: Icon, title, detail, href, tone }, i) => (
          <li key={key} className="animate-enter" style={{ "--i": i } as React.CSSProperties}>
            <Link
              href={href}
              className="group flex h-full items-start gap-3 rounded-2xl border bg-card p-4 outline-none transition-[border-color,box-shadow,translate] duration-300 ease-(--ease-out-soft) hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-[0_12px_28px_-18px_rgb(15_38_33/0.35)] focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  tone === "amber" ? "bg-warning text-warning-foreground" : "bg-route-soft text-route-ink",
                )}
              >
                <Icon className="size-[18px]" strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold tracking-[-0.01em]">{title}</span>
                <span className="line-clamp-2 text-sm text-muted-foreground">{detail}</span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
