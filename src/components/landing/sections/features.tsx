"use client";

import { useRef, type ComponentType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PlanVisual, QuoteVisual, SettleVisual } from "@/components/landing/feature-visuals";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { features } from "@/content/site";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Same conditions as the `lg:motion-safe:` classes that switch the CSS layout to the pinned scroller.
const PINNED = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
const FLOW = "(max-width: 1023px) and (prefers-reduced-motion: no-preference)";

const visuals: Record<(typeof features.items)[number]["key"], ComponentType> = {
  plan: PlanVisual,
  money: SettleVisual,
  prices: QuoteVisual,
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Counts the balances total up from zero, writing straight to the DOM (no React render per tick). */
function counterTween(el: HTMLElement) {
  const total = Number(el.dataset.counter);
  const value = { v: 0 };
  return {
    total,
    target: value,
    vars: { v: total, onUpdate: () => void (el.textContent = formatBDT(value.v)) },
    reset: () => void (el.textContent = formatBDT(total)),
  };
}

/**
 * Pattern 4. Desktop: pinned (CSS sticky); each scroll step crossfades to the next feature and its
 * card, the outlined number rolls like an odometer and the rail fills. Smaller screens: each feature
 * with its card, fading in. Reduced motion: the same, still.
 */
export function Features() {
  const section = useRef<HTMLElement>(null);
  const count = features.items.length;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const counterEl = section.current?.querySelector<HTMLElement>("[data-counter]");

      mm.add(PINNED, () => {
        const texts = gsap.utils.toArray<HTMLElement>("[data-text]");
        const cards = gsap.utils.toArray<HTMLElement>("[data-visual]");
        const moneyAt = features.items.findIndex((f) => f.key === "money");

        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: section.current, start: "top top", end: "bottom bottom", scrub: 1 },
        });
        // One unit of scroll per feature; each change is centred on the boundary between two units.
        tl.fromTo("[data-progress]", { scaleY: 0 }, { scaleY: 1, ease: "none", duration: count }, 0);
        for (let i = 1; i < count; i++) {
          const at = i - 0.3;
          tl.to(texts[i - 1], { opacity: 0, y: -24, duration: 0.3 }, at);
          tl.fromTo(texts[i], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.3 }, at + 0.3);
          tl.to(cards[i - 1], { opacity: 0, y: -40, scale: 0.96, duration: 0.35 }, at);
          tl.fromTo(cards[i], { opacity: 0, y: 60, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.4 }, at + 0.2);
          tl.to("[data-digits]", { yPercent: -(100 / count) * i, duration: 0.6 }, at);
        }

        if (!counterEl || moneyAt < 1) return;
        const counter = counterTween(counterEl);
        tl.fromTo(counter.target, { v: 0 }, { ...counter.vars, ease: "power1.out", duration: 0.6 }, moneyAt - 0.1);
        return counter.reset;
      });

      mm.add(FLOW, () => {
        gsap.utils.toArray<HTMLElement>("[data-feature]").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 40, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%" } });
        });

        if (!counterEl) return;
        const counter = counterTween(counterEl);
        gsap.fromTo(counter.target, { v: 0 }, {
          ...counter.vars,
          duration: 1.2,
          ease: "power2.out",
          scrollTrigger: { trigger: counterEl, start: "top 85%" },
        });
        return counter.reset;
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section
      ref={section}
      id="features"
      aria-labelledby="features-heading"
      className="relative isolate overflow-x-clip py-24 md:py-32 lg:motion-safe:h-[300vh] lg:motion-safe:py-0"
    >
      <div className="lg:motion-safe:sticky lg:motion-safe:top-0 lg:motion-safe:flex lg:motion-safe:h-svh lg:motion-safe:items-center lg:motion-safe:overflow-hidden lg:motion-safe:pt-16">
        <GlowBlob color="marigold" className="top-1/4 -right-40 size-[420px] opacity-10 md:size-[520px]" />

        <div className="landing-container w-full">
          <SectionHeading
            id="features-heading"
            eyebrow={features.eyebrow}
            title={
              <>
                {features.title.lead} <GradientText>{features.title.highlight}</GradientText>
              </>
            }
          />

          <div className="mt-14 flex flex-col gap-20 md:gap-24 lg:motion-safe:mt-12 lg:motion-safe:grid lg:motion-safe:grid-cols-[2px_minmax(0,0.9fr)_minmax(0,1fr)] lg:motion-safe:grid-rows-[auto_1fr] lg:motion-safe:gap-x-14 lg:motion-safe:gap-y-4">
            {/* Pinned only: progress rail and the rolling number. */}
            <div aria-hidden="true" className="relative col-start-1 row-span-2 row-start-1 hidden rounded-full bg-white/10 lg:motion-safe:block">
              <div data-progress className="absolute inset-0 origin-top rounded-full bg-linear-to-b from-tea to-marigold" />
            </div>
            <p
              aria-hidden="true"
              className="col-start-2 row-start-1 hidden font-landing-display text-[clamp(4.5rem,7vw,6.5rem)] leading-none font-bold text-transparent [-webkit-text-stroke:1.5px_var(--color-tea)] lg:motion-safe:block"
            >
              0
              <span className="inline-block h-[1em] overflow-hidden align-top">
                <span data-digits className="flex flex-col">
                  {features.items.map((item, i) => (
                    <span key={item.key} className="h-[1em]">
                      {i + 1}
                    </span>
                  ))}
                </span>
              </span>
            </p>

            {features.items.map((item, i) => {
              const Visual = visuals[item.key];
              const later = i > 0 && "lg:motion-safe:opacity-0";
              return (
                <div
                  key={item.key}
                  data-feature
                  className="flex flex-col gap-8 md:grid md:grid-cols-2 md:items-center md:gap-12 lg:motion-safe:contents"
                >
                  <div data-text className={cn("flex flex-col gap-4 lg:motion-safe:col-start-2 lg:motion-safe:row-start-2", later)}>
                    <span className="font-mono text-sm text-tea tabular-nums lg:motion-safe:hidden">
                      {pad(i + 1)} / {pad(count)}
                    </span>
                    <h3 className="font-landing-display text-3xl font-semibold tracking-tight text-balance md:text-4xl">{item.title}</h3>
                    <p className="max-w-md text-base text-pretty text-night-muted md:text-lg">{item.body}</p>
                  </div>
                  <div
                    data-visual
                    className={cn(
                      "w-full max-w-lg lg:motion-safe:col-start-3 lg:motion-safe:row-span-2 lg:motion-safe:row-start-1 lg:motion-safe:self-center lg:motion-safe:justify-self-end",
                      later,
                    )}
                  >
                    <Visual />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
