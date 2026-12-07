import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type GradientTextProps = ComponentProps<"span"> & {
  /** `light` for paper sections: deeper tea and marigold, so the word keeps its contrast. */
  tone?: "dark" | "light";
};

/** Tea-to-marigold text. One word or short phrase per headline, no more. */
export function GradientText({ tone = "dark", className, ...props }: GradientTextProps) {
  return (
    <span
      className={cn(
        "bg-linear-to-r bg-clip-text text-transparent",
        tone === "dark" ? "from-tea to-marigold" : "from-[#3d7a5c] to-[#a5731a]",
        className,
      )}
      {...props}
    />
  );
}
