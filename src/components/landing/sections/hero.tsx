"use client";

import { Fragment, useRef, type CSSProperties } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Check, CloudRain, KeyRound } from "lucide-react";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { Highlight } from "@/components/landing/ui/highlight";
import { hero } from "@/content/site";
import { photos } from "@/lib/covers";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PARALLAX = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
const floating = "rounded-2xl border border-border bg-card shadow-[0_24px_48px_-20px_rgb(31_27_22/0.35)]";

/** A dotted route over the photo, drawn once on load; the marigold stop is the destination. */
function RouteDoodle() {
  const d = "M40 470 C120 410 70 340 165 305 S300 260 275 175 S320 70 360 45";
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      <defs>
        <mask id="hero-route">
          <path d={d} pathLength={1} fill="none" stroke="white" strokeWidth={16} className="animate-draw" />
        </mask>
      </defs>
      <g mask="url(#hero-route)" className="drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]">
        <path d={d} fill="none" stroke="white" strokeWidth={4} strokeLinecap="round" strokeDasharray="0 11" />
      </g>
      <circle cx={40} cy={470} r={7} fill="white" />
      <circle cx={165} cy={305} r={6} fill="white" className="animate-enter" style={stagger(16)} />
      <circle cx={360} cy={45} r={9} fill="var(--color-marigold)" stroke="white" strokeWidth={3} className="animate-enter" style={stagger(24)} />
    </svg>
  );
}

/**
 * Pattern 1. Headline words rise in on load; on the right a framed Sylhet photo with a dotted route
 * and three real UI states floating over it. Scrolling slowly zooms the photo and drifts the cards
 * at different speeds (depth). Phones: no parallax. Reduced motion: everything still.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const words = hero.headline.lead.split(" ");
  const afterHeadline = words.length + 3;
  const photo = photos[hero.photo];
  const { alert, vote, owed } = hero.cards;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(PARALLAX, () => {
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section.current, start: "top top", end: "bottom top", scrub: 1 },
        });
        tl.to("[data-photo]", { scale: 1.12 }, 0);
        tl.to("[data-frame]", { yPercent: 6 }, 0);
        gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
          tl.to(el, { y: -Number(el.dataset.depth) }, 0);
        });
      });
      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} className="relative isolate overflow-hidden">
      <GlowBlob className="-top-48 -left-40 size-[420px] opacity-30 md:size-[620px]" />
      <GlowBlob color="marigold" className="top-1/3 -right-40 size-[320px] opacity-30 md:size-[520px]" />
      <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10" />

      <div className="landing-container grid min-h-svh items-center gap-16 pt-32 pb-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12 lg:pt-28">
        <div className="relative z-10 flex flex-col items-start gap-7">
          <p className="animate-enter flex items-center gap-2 text-sm font-medium text-accent">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
            {hero.eyebrow}
          </p>

          <h1 className="font-display text-[length:var(--text-hero)] leading-[0.98] text-balance">
            {words.map((word, i) => (
              <Fragment key={i}>
                <span className="animate-word-rise inline-block" style={stagger(i)}>
                  {word}
                </span>{" "}
              </Fragment>
            ))}
            <span className="animate-word-rise inline-block" style={stagger(words.length)}>
              <Highlight>{hero.headline.highlight}</Highlight>
            </span>
          </h1>

          <p className="animate-enter max-w-[34rem] text-base text-pretty text-muted-foreground md:text-lg" style={stagger(afterHeadline)}>
            {hero.subtitle}
          </p>

          <div className="animate-enter flex flex-wrap gap-3 pt-1" style={stagger(afterHeadline + 2)}>
            <ButtonLink href={hero.primary.href} size="lg">
              {hero.primary.label} <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
            <ButtonLink href={hero.secondary.href} variant="outline" size="lg">
              <KeyRound aria-hidden="true" className="size-4" /> {hero.secondary.label}
            </ButtonLink>
          </div>
        </div>

        {/* Illustration of the product in use; the same content is in the copy, so it's hidden from screen readers. */}
        <div aria-hidden="true" className="relative mx-auto w-full max-w-[500px] lg:mr-0">
          <div
            data-frame
            className="animate-slide-up relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-muted shadow-[0_40px_80px_-40px_rgb(31_27_22/0.55)] md:aspect-[4/5] md:rounded-[2.5rem]"
          >
            <Image
              data-photo
              src={photo.src}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(min-width: 1024px) 500px, (min-width: 768px) 60vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/25 via-transparent to-transparent" />
            <RouteDoodle />
          </div>

          <div data-depth={90} className="absolute top-4 -left-3 md:top-10 md:-left-14">
            <div className={cn(floating, "animate-enter flex w-56 items-center gap-3 p-3 md:w-64 md:p-4")} style={stagger(10)}>
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning text-warning-foreground">
                <CloudRain className="size-5" strokeWidth={1.75} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{alert.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{alert.meta}</span>
              </span>
            </div>
          </div>

          <div data-depth={160} className="absolute -right-3 -bottom-10 md:right-auto md:bottom-14 md:-left-10 lg:-left-14">
            <div className={cn(floating, "animate-enter w-64 space-y-3 p-4 md:w-72")} style={stagger(13)}>
              <p className="text-sm font-medium">{vote.title}</p>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-md border border-border bg-muted px-2 py-1 text-muted-foreground line-through">{vote.from}</span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
                <span className="rounded-md bg-success px-2 py-1 font-medium text-success-foreground">{vote.to}</span>
              </div>
              <div className="flex h-1.5 gap-1">
                <span className="flex-1 rounded-full bg-accent" />
                <span className="flex-1 rounded-full bg-accent" />
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Check className="size-3.5 text-accent" strokeWidth={2.5} /> {vote.tally}
              </p>
            </div>
          </div>

          <div data-depth={60} className="absolute top-1/2 -right-8 hidden md:block">
            <div className={cn(floating, "animate-enter flex items-center gap-3 rounded-full py-2 pr-5 pl-2")} style={stagger(16)}>
              <span className="grid size-8 place-items-center rounded-full bg-tea text-sm font-medium text-foreground">R</span>
              <span className="text-sm">
                <span className="text-muted-foreground">{owed.label}</span>{" "}
                <span className="font-medium text-success-foreground tabular-nums">{formatBDT(owed.amount)}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Lets the glow fade into the next section instead of stopping at a hard edge. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-linear-to-b from-transparent to-background" />
    </section>
  );
}
