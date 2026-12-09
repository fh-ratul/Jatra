import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-primary text-primary-foreground shadow-[0_10px_24px_-12px_rgb(31_27_22/0.6)] hover:-translate-y-0.5 hover:bg-primary/90",
  outline: "border border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-foreground/20",
} as const;

const sizes = {
  sm: "h-10 px-5 text-sm",
  md: "h-11 px-6 text-sm",
  lg: "h-13 px-7 text-base",
} as const;

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

/** The landing page's call-to-action. Every landing CTA navigates, so it is always a link. */
export function ButtonLink({ variant = "primary", size = "md", className, ...props }: ButtonLinkProps) {
  return (
    <Link
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap",
        "transition-[transform,background-color,border-color,box-shadow] duration-200 ease-out-soft active:translate-y-0 active:scale-[0.98]",
        "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
