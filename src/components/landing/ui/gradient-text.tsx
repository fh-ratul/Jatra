import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Tea-to-marigold text. One word or short phrase per headline, no more. */
export function GradientText({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn("bg-linear-to-r from-tea to-marigold bg-clip-text text-transparent", className)}
      {...props}
    />
  );
}
