"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CloudRain, MessagesSquare, Tag, Wallet, type LucideIcon } from "lucide-react";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { problems } from "@/content/site";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const icons: Record<(typeof problems.cards)[number]["icon"], LucideIcon> = {
  chat: MessagesSquare,
  rain: CloudRain,
  money: Wallet,
  price: Tag,
};

// Same conditions as the `md:motion-safe:` classes that switch the CSS layout to the stack.
const STACKED = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const PHONE = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";

const OFFSET_Y = 18;
const SCALE_STEP = 0.05;
/** Scroll (in card-steps) the first card stays put before the stack starts moving. */
const HOLD = 0.3;

/**
 * Pattern 2. Desktop: a sticky card stack; scrolling throws each card off to the left while the
 * ones under it move up, and outline text slides behind. Phones: a plain list that fades in.
 * Reduced motion: the same list, still.
 */
export function ProblemStack() {
  const section = useRef<HTMLElement>(null);
  const count = problems.cards.length;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(STACKED, () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-card]");
        gsap.set(cards, { y: (i) => i * OFFSET_Y, scale: (i) => 1 - i * SCALE_STEP, transformOrigin: "50% 100%" });

        const tl = gsap.timeline({
          scrollTrigger: { trigger: section.current, start: "top top", end: "bottom bottom", scrub: 1 },
        });
        tl.fromTo("[data-marquee]", { xPercent: 0 }, { xPercent: -50, ease: "none", duration: count }, 0);
        cards.slice(0, -1).forEach((card, i) => {
          const at = HOLD + i;
          tl.to(card, { rotateY: -25, x: -180, scale: 0.9, ease: "power2.inOut", duration: 1 }, at);
          // Fade late, so the top card stays opaque until it has swung clear of the one under it.
          tl.to(card, { opacity: 0, ease: "power1.in", duration: 0.6 }, at + 0.4);
          tl.to(
            cards.slice(i + 1),
            { y: (k) => k * OFFSET_Y, scale: (k) => 1 - k * SCALE_STEP, ease: "power2.inOut", duration: 1 },
            at,
          );
        });
      });

      mm.add(PHONE, () => {
        gsap.utils.toArray<HTMLElement>("[data-card]").forEach((card) => {
          gsap.from(card, {
            opacity: 0,
            y: 40,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: card, start: "top 85%" },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} id="problem" aria-labelledby="problem-heading" className="relative md:motion-safe:h-[320vh]">
      <div className="py-24 md:py-32 md:motion-safe:sticky md:motion-safe:top-0 md:motion-safe:flex md:motion-safe:h-svh md:motion-safe:flex-col md:motion-safe:justify-center md:motion-safe:overflow-hidden md:motion-safe:py-0 md:motion-safe:pt-16">
        <p
          data-marquee
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-0 hidden -translate-y-1/4 font-landing-display text-[13vw] leading-none font-bold whitespace-nowrap text-transparent select-none [-webkit-text-stroke:1px_rgb(243_238_228/0.1)] md:motion-safe:block"
        >
          {problems.marquee}
          {problems.marquee}
        </p>

        <div className="landing-container relative flex flex-col gap-12 md:motion-safe:items-center md:motion-safe:gap-14">
          <SectionHeading
            id="problem-heading"
            eyebrow={problems.eyebrow}
            title={
              <>
                {problems.title.lead} <GradientText>{problems.title.highlight}</GradientText>
              </>
            }
            className="md:motion-safe:mx-auto md:motion-safe:items-center md:motion-safe:text-center"
          />

          <ol className="grid gap-5 md:grid-cols-2 md:motion-safe:relative md:motion-safe:block md:motion-safe:h-[290px] md:motion-safe:w-full md:motion-safe:max-w-[480px] md:motion-safe:[perspective:1200px]">
            {problems.cards.map((card, i) => {
              const Icon = icons[card.icon];
              const affected = card.icon === "rain";
              return (
                <li
                  key={card.title}
                  data-card
                  style={{ zIndex: count - i }}
                  className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-night-raised p-7 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.8)] will-change-transform md:motion-safe:absolute md:motion-safe:inset-0"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-3 text-sm text-night-muted">
                      <span
                        className={cn(
                          "grid size-10 place-items-center rounded-full",
                          affected ? "bg-marigold/12 text-marigold" : "bg-tea/12 text-tea",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                      </span>
                      {card.tag}
                    </span>
                    <span className="font-mono text-xs text-night-muted tabular-nums">
                      {String(i + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="font-landing-display text-2xl leading-tight font-semibold tracking-tight text-balance md:text-[1.75rem]">
                    {card.title}
                  </h3>
                  <p className="text-night-muted text-pretty">{card.body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
