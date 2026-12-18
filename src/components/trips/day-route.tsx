import Link from "next/link";
import { cn } from "@/lib/utils";

export type RouteStop = {
  /** "Day 2" */
  label: string;
  /** "Sat 26" or "4 stops" */
  detail?: string;
  /** today (filled ink), the destination (route orange), or needs attention (marigold) */
  tone?: "today" | "end" | "affected";
  href?: string;
};

/**
 * A trip's days as stops on the landing's dashed route. Long trips fold their middle days into
 * one "+N days" stop so the line always fits.
 */
export function DayRoute({ stops, className, light = false }: { stops: RouteStop[]; className?: string; light?: boolean }) {
  const shown: RouteStop[] =
    stops.length > 6 ? [...stops.slice(0, 2), { label: `+${stops.length - 4} days` }, ...stops.slice(-2)] : stops;
  return (
    <ol className={cn("relative flex justify-between gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-[6px] right-[6px] left-[6px] border-t-2 border-dashed",
          light ? "border-white/40" : "border-foreground/20",
        )}
      />
      {shown.map((stop, i) => {
        const align = i === 0 ? "items-start text-left" : i === shown.length - 1 ? "items-end text-right" : "items-center text-center";
        const dot = (
          <span
            aria-hidden="true"
            className={cn(
              "relative block size-3.5 rounded-full border-[2.5px] transition-transform duration-200",
              light ? "border-white bg-white/20" : "border-foreground bg-card",
              stop.tone === "today" && (light ? "bg-white" : "bg-foreground"),
              stop.tone === "end" && "border-route bg-route",
              stop.tone === "affected" && "border-[#c98a12] bg-[#e9b443]",
              stop.href && "group-hover/stop:scale-125",
            )}
          />
        );
        const text = (
          <>
            {dot}
            <span className={cn("mt-2 block text-xs font-semibold", light && "text-white")}>{stop.label}</span>
            {stop.detail ? (
              <span className={cn("eyebrow block text-[11px]", light && "text-white/75")}>{stop.detail}</span>
            ) : null}
          </>
        );
        return (
          <li key={`${stop.label}-${i}`} className={cn("relative flex min-w-0 flex-col", align)}>
            {stop.href ? (
              <Link href={stop.href} className={cn("group/stop flex flex-col rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring", align)}>
                {text}
              </Link>
            ) : (
              text
            )}
          </li>
        );
      })}
    </ol>
  );
}
