import { cn } from "@/lib/utils";

const colors = { tea: "bg-tea", marigold: "bg-marigold" } as const;

type GlowBlobProps = {
  color?: keyof typeof colors;
  /** Position and size, e.g. `-top-40 left-1/4 size-[480px]`. The parent needs `relative overflow-hidden`. */
  className?: string;
  /** Slow drift loop; switched off by the reduced-motion rule in globals.css. */
  drift?: boolean;
};

export function GlowBlob({ color = "tea", className, drift = true }: GlowBlobProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute rounded-full opacity-25 blur-[120px] will-change-transform",
        colors[color],
        drift && "animate-drift",
        className,
      )}
    />
  );
}
