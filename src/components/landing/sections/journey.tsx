"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CalendarDays, CloudRain, HandCoins, MapPin, MapPinPlus, UserPlus, type LucideIcon } from "lucide-react";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { journey } from "@/content/site";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const icons: Record<(typeof journey.steps)[number]["icon"], LucideIcon> = {
  create: MapPinPlus,
  invite: UserPlus,
  plan: CalendarDays,
  travel: CloudRain,
  settle: HandCoins,
};

// Same breakpoint as the `md:` classes that turn the vertical list into the horizontal track.
const WIDE = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const NARROW = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";

/** Deep tea to deep marigold: the brand gradient, dark enough to read on paper. */
const fillGradient = "from-[#3d7a5c] to-[#a5731a]";

/**
 * Pattern 9, the page's light section. Wide: a horizontal dotted route whose fill follows scroll,
 * each stop lighting up as the fill reaches it. Narrow: the same journey as a vertical route.
 * Reduced motion: every stop lit, the route full.
 */
export function Journey() {
  const section = useRef<HTMLElement>(null);
  const last = journey.steps.length - 1;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const lits = gsap.utils.toArray<HTMLElement>("[data-lit]");
      const labels = gsap.utils.toArray<HTMLElement>("[data-label]");

      mm.add(WIDE, () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: "[data-steps]", start: "top 75%", end: "bottom 50%", scrub: 1 },
        });
        tl.fromTo("[data-fill]", { scaleX: 0 }, { scaleX: 1, ease: "none", duration: 1 }, 0);
        // The track runs from the first stop's centre to the last one's, so stop i sits at i / last.
        lits.forEach((lit, i) => {
          const at = i / last;
          tl.fromTo(lit, { opacity: 0 }, { opacity: 1, ease: "power1.out", duration: 0.06 }, Math.max(0, at - 0.03));
          tl.fromTo(labels[i], { opacity: 0.35, y: 8 }, { opacity: 1, y: 0, ease: "power2.out", duration: 0.12 }, Math.max(0, at - 0.06));
        });
      });

      mm.add(NARROW, () => {
        gsap.utils.toArray<HTMLElement>("[data-seg]").forEach((seg) => {
          gsap.fromTo(seg, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: seg, start: "top 60%", end: "bottom 60%", scrub: true } });
        });
        lits.forEach((lit, i) => {
          const scrollTrigger = { trigger: lit, start: "center 60%", toggleActions: "play none none reverse" };
          gsap.fromTo(lit, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power1.out", scrollTrigger });
          gsap.fromTo(labels[i], { opacity: 0.35 }, { opacity: 1, duration: 0.4, ease: "power1.out", scrollTrigger });
        });
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} id="journey" aria-labelledby="journey-heading" className="relative py-8 md:py-12">
      <div className="relative mx-2 overflow-hidden rounded-[2rem] bg-paper text-paper-fg md:mx-4">
        <div className="landing-container py-24 md:py-32">
          <SectionHeading
            id="journey-heading"
            tone="light"
            align="center"
            eyebrow={journey.eyebrow}
            title={
              <>
                {journey.title.lead} <GradientText tone="light">{journey.title.highlight}</GradientText>
              </>
            }
          />

          <p className="mx-auto mt-10 flex w-fit items-center gap-2 rounded-full border border-paper-fg/10 bg-white/70 px-4 py-2 text-sm text-paper-muted shadow-[0_8px_24px_-12px_rgb(31_27_22/0.25)]">
            <MapPin aria-hidden="true" className="size-4 text-[#3d7a5c]" strokeWidth={1.75} /> {journey.trip}
          </p>

          <ol data-steps className="relative mt-14 grid gap-10 md:mt-20 md:grid-cols-5 md:gap-6">
            {/* Wide only: one dotted route from the first stop's centre to the last one's. */}
            <span
              aria-hidden="true"
              className="absolute top-7 right-[10%] left-[10%] hidden -translate-y-1/2 border-t-2 border-dotted border-paper-fg/25 md:block"
            >
              <span data-fill className={cn("absolute inset-x-0 -top-0.5 h-0.5 origin-left rounded-full bg-linear-to-r", fillGradient)} />
            </span>

            {journey.steps.map((step, i) => {
              const Icon = icons[step.icon];
              const disruption = step.icon === "travel";
              return (
                <li key={step.title} className="relative grid grid-cols-[56px_1fr] gap-x-5 md:flex md:flex-col md:items-center md:text-center">
                  {/* Narrow only: the route segment down to the next stop. */}
                  {i < last && (
                    <span
                      aria-hidden="true"
                      className="absolute top-7 left-[27px] h-[calc(100%+2.5rem)] border-l-2 border-dotted border-paper-fg/25 md:hidden"
                    >
                      <span data-seg className={cn("absolute inset-y-0 -left-0.5 w-0.5 origin-top rounded-full bg-linear-to-b", fillGradient)} />
                    </span>
                  )}

                  <span className="relative z-10 grid size-14 place-items-center rounded-full border border-paper-fg/15 bg-paper text-paper-muted">
                    <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    <span
                      data-lit
                      className={cn(
                        "absolute -inset-px grid place-items-center rounded-full motion-safe:opacity-0",
                        disruption ? "bg-marigold text-paper-fg" : "bg-paper-fg text-tea",
                      )}
                    >
                      <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    </span>
                  </span>

                  <div data-label className="pt-1 md:pt-0 md:mt-5">
                    <p className="text-xs font-semibold tracking-[0.2em] text-paper-muted uppercase">{step.when}</p>
                    <h3 className="mt-2 font-landing-display text-lg font-semibold tracking-tight">{step.title}</h3>
                    <p className="mt-1.5 text-sm text-pretty text-paper-muted">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
