import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The one emphasised word or short phrase in a headline: italic serif in deep tea. */
export function Highlight({ className, ...props }: ComponentProps<"em">) {
  return <em className={cn("font-display text-accent italic", className)} {...props} />;
}
