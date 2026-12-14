import { Check, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A line under a form field: a problem (red, linked to the field with aria-describedby), a hint,
 * or a "done" note. Slides in when it changes so a new problem is noticed.
 */
export function FieldMessage({
  id,
  tone,
  children,
}: {
  id: string;
  tone: "error" | "hint" | "ok";
  children: React.ReactNode;
}) {
  const Icon = tone === "error" ? CircleAlert : tone === "ok" ? Check : null;
  return (
    <p
      id={id}
      className={cn(
        "flex items-center gap-1.5 text-[13px] leading-5 animate-field-message",
        tone === "error" ? "text-destructive" : tone === "ok" ? "text-accent" : "text-muted-foreground",
      )}
    >
      {Icon ? <Icon className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" /> : null}
      <span>{children}</span>
    </p>
  );
}

/** A small sideways nudge on a field that needs attention (skipped with reduced motion). */
export function nudge(element: HTMLElement | null) {
  if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  element.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-5px)" },
      { transform: "translateX(4px)" },
      { transform: "translateX(-2px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
  );
}
