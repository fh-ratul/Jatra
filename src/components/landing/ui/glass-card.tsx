import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type GlassCardProps = ComponentProps<"div"> & {
  /** Tea-to-marigold hairline border instead of the plain white one. Use on one card per view. */
  gradientBorder?: boolean;
};

export function GlassCard({ gradientBorder = false, className, children, ...props }: GlassCardProps) {
  if (!gradientBorder) {
    return (
      <div
        className={cn("rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl", className)}
        {...props}
      >
        {children}
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-linear-to-br from-tea/70 via-white/10 to-marigold/70 p-px" {...props}>
      <div className={cn("h-full rounded-[calc(1rem-1px)] bg-night-raised p-6", className)}>{children}</div>
    </div>
  );
}
