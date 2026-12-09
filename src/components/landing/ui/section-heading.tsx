import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  /** The hero uses `h1`; every other section keeps the default. */
  as?: "h1" | "h2";
  /** For `aria-labelledby` on the section. */
  id?: string;
  className?: string;
};

export function SectionHeading({ eyebrow, title, description, align = "left", as: Heading = "h2", id, className }: SectionHeadingProps) {
  return (
    <div className={cn("flex max-w-3xl flex-col gap-5", align === "center" && "mx-auto items-center text-center", className)}>
      {eyebrow && (
        <p className="flex items-center gap-2 text-sm font-medium text-accent">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          {eyebrow}
        </p>
      )}
      <Heading
        id={id}
        className={cn(
          "font-display text-balance text-foreground",
          // `length:` hint: tailwind-merge would otherwise read text-hero as a colour and drop it.
          // leading must come after the size, or tailwind-merge drops it.
          Heading === "h1" ? "text-[length:var(--text-hero)]" : "text-[length:var(--text-section)]",
          "leading-none",
        )}
      >
        {title}
      </Heading>
      {description && <p className="max-w-xl text-base text-pretty text-muted-foreground md:text-lg">{description}</p>}
    </div>
  );
}
