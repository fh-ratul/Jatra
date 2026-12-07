"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ProductWindow } from "@/components/landing/product-window";
import { introducing } from "@/content/site";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const MOTION = "(prefers-reduced-motion: no-preference)";
/** Final shape; the static layout gets the same corners from `rounded-[2rem]`. */
const OPEN = "inset(0% 0% 0% 0% round 2rem)";

/**
 * Pattern 5. A tea-to-marigold panel opens from a small rounded rect to the full width as it scrolls in,
 * the name's letters rise in one by one, and the product window slides up into it. Not pinned.
 * Reduced motion: the open panel, still.
 */
export function Introducing() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add({ desktop: `(min-width: 768px) and ${MOTION}`, phone: `(max-width: 767px) and ${MOTION}` }, (ctx) => {
        const desktop = Boolean(ctx.conditions?.desktop);
        const closed = desktop ? "inset(8% 22% 8% 22% round 3rem)" : "inset(3% 5% 3% 5% round 2rem)";

        const tl = gsap.timeline({
          scrollTrigger: { trigger: "[data-panel]", start: "top 90%", end: "top 10%", scrub: 1 },
        });
        tl.fromTo("[data-panel]", { clipPath: closed }, { clipPath: OPEN, ease: "power1.inOut", duration: 1 }, 0);
        tl.from("[data-eyebrow]", { y: 24, opacity: 0, ease: "power2.out", duration: 0.4 }, 0.1);
        tl.from(
          "[data-letter]",
          { yPercent: 45, opacity: 0, ease: "power3.out", duration: 0.45, stagger: 0.09 },
          0.2,
        );
        tl.from("[data-tagline]", { y: 24, opacity: 0, ease: "power2.out", duration: 0.4 }, 0.55);

        gsap.from("[data-window]", {
          y: desktop ? 140 : 60,
          scale: 0.94,
          ease: "none",
          scrollTrigger: { trigger: "[data-window]", start: "top bottom", end: "top 45%", scrub: 1 },
        });
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} id="introducing" aria-labelledby="introducing-heading" className="relative pb-16 md:pb-24">
      <div
        data-panel
        className="relative mx-2 overflow-hidden rounded-[2rem] bg-linear-150 from-tea to-marigold text-night will-change-[clip-path] md:mx-4"
      >
        {/* Soft light from the top so the gradient reads as a surface, not a flat fill. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,rgb(255_255_255/0.35),transparent)]"
        />

        <div className="landing-container relative flex flex-col items-center pt-20 pb-16 text-center md:pt-28 md:pb-24">
          <p data-eyebrow className="pl-[0.5em] text-xs font-semibold tracking-[0.5em] text-night/70 uppercase md:text-sm">
            {introducing.eyebrow}
          </p>
          <h2
            id="introducing-heading"
            className="mt-4 font-landing-display text-[clamp(5.5rem,22vw,17rem)] leading-[0.85] font-bold tracking-[-0.04em]"
          >
            <span className="sr-only">{introducing.name}</span>
            <span aria-hidden="true">
              {introducing.name.split("").map((letter, i) => (
                <span key={i} data-letter className="inline-block">
                  {letter}
                </span>
              ))}
            </span>
          </h2>
          <p data-tagline className="mt-6 max-w-xl text-base text-pretty text-night/75 md:text-lg">
            {introducing.tagline}
          </p>

          <div data-window className="mt-12 w-full max-w-5xl md:mt-16">
            <ProductWindow />
          </div>
        </div>
      </div>
    </section>
  );
}
