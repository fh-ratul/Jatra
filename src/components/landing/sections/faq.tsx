"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { faq } from "@/content/site";
import { cn } from "@/lib/utils";

/**
 * Pattern 12, FAQ. An accordion whose answers open with a height animation (grid rows 0fr to 1fr),
 * one open at a time. Closed answers are `inert`, so they are skipped by keyboard and screen readers.
 * Reduced motion: answers open instantly.
 */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" aria-labelledby="faq-heading" className="relative py-24 md:py-32">
      <div className="landing-container grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
        <SectionHeading
          id="faq-heading"
          eyebrow={faq.eyebrow}
          title={
            <>
              {faq.title.lead} <GradientText>{faq.title.highlight}</GradientText>
            </>
          }
          description={faq.description}
        />

        <ul className="divide-y divide-white/10 border-y border-white/10">
          {faq.items.map((item, i) => {
            const isOpen = open === i;
            return (
              <li key={item.q} className="reveal">
                <h3>
                  <button
                    type="button"
                    id={`faq-q-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group/q flex w-full items-center justify-between gap-6 py-6 text-left font-landing-display text-lg font-medium tracking-tight text-night-fg transition-colors hover:text-tea focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marigold md:text-xl"
                  >
                    {item.q}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full border border-white/10 transition-[transform,background-color,color] duration-300 ease-out-soft",
                        isOpen ? "rotate-45 bg-tea text-night" : "bg-white/5 text-night-muted group-hover/q:text-night-fg",
                      )}
                    >
                      <Plus className="size-4" strokeWidth={2} />
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  inert={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-300 ease-out-soft motion-reduce:transition-none",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="overflow-hidden">
                    <p
                      className={cn(
                        "max-w-2xl pr-12 pb-6 text-base text-pretty text-night-muted transition-opacity duration-300 ease-out-soft motion-reduce:transition-none",
                        isOpen ? "opacity-100" : "opacity-0",
                      )}
                    >
                      {item.a}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
