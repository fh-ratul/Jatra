import { cn } from "@/lib/utils";
import type { ItemStatus } from "@/lib/view-types";

/**
 * A stop on the dotted route rail (Jatra's signature, same as the logo).
 * Planned: open ring in ink · Affected: marigold · Cancelled: faint ring.
 */
export function RailDot({ status, className }: { status: ItemStatus; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative block size-2.5 shrink-0 rounded-full border-2",
        status === "PLANNED" && "border-foreground/70 bg-card",
        status === "AFFECTED" && "border-[#d39a2c] bg-[#e0b155]",
        status === "CANCELLED" && "border-foreground/20 bg-card",
        className,
      )}
    />
  );
}
