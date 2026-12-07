import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  /** `light` for the paper-coloured sections. */
  tone?: "dark" | "light";
  /** The hero uses `h1`; every other section keeps the default. */
  as?: "h1" | "h2";
  /** For `aria-labelledby` on the section. */
  id?: string;
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "dark",
  as: Heading = "h2",
  id,
  className,
}: SectionHeadingProps) {
  const muted = tone === "dark" ? "text-night-muted" : "text-paper-muted";
  return (
    <div className={cn("flex max-w-3xl flex-col gap-5", align === "center" && "mx-auto items-center text-center", className)}>
      {eyebrow && <p className={cn("text-xs font-semibold tracking-[0.3em] uppercase", muted)}>{eyebrow}</p>}
      <Heading
        id={id}
        className={cn(
          "font-landing-display font-semibold tracking-tight text-balance",
          // `length:` hint: tailwind-merge would otherwise read text-hero as a colour and drop it.
          // leading must come after the size, or tailwind-merge drops it.
          Heading === "h1" ? "text-[length:var(--text-hero)]" : "text-[length:var(--text-section)]",
          "leading-[1.05]",
          tone === "dark" ? "text-night-fg" : "text-paper-fg",
        )}
      >
        {title}
      </Heading>
      {description && <p className={cn("max-w-xl text-base text-pretty md:text-lg", muted)}>{description}</p>}
    </div>
  );
}
