import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = {
  glow: "bg-linear-to-r from-tea to-marigold text-night shadow-[0_0_40px_-8px_var(--color-marigold)] hover:scale-[1.03] hover:shadow-[0_0_48px_-6px_var(--color-marigold)]",
  glass: "border border-white/10 bg-white/5 text-night-fg backdrop-blur-xl hover:bg-white/10",
  ink: "bg-paper-fg text-paper hover:bg-paper-fg/90",
} as const;

const sizes = {
  sm: "h-10 px-5 text-sm",
  md: "h-11 px-6 text-sm",
  lg: "h-13 px-8 text-base",
} as const;

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

/** The landing page's call-to-action. Every landing CTA navigates, so it is always a link. */
export function ButtonLink({ variant = "glow", size = "md", className, ...props }: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap",
        "transition-[transform,background-color,box-shadow] duration-200 ease-out-soft active:scale-[0.98]",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marigold",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
