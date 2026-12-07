import { Fragment, type CSSProperties } from "react";
import { ArrowRight, KeyRound } from "lucide-react";
import { HeroVisual } from "@/components/landing/hero-visual";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { hero } from "@/content/site";

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/** Pattern 1: headline words rise in on load, glow drifts, the 3D island sits on the right. */
export function Hero() {
  const words = hero.headline.lead.split(" ");
  const afterHeadline = words.length + 3;

  return (
    <section className="relative isolate overflow-hidden">
      <GlowBlob className="-top-56 -left-40 size-[420px] md:size-[600px]" />
      <GlowBlob color="marigold" className="top-1/2 -right-48 size-[300px] opacity-15 md:top-1/3 md:size-[520px] md:opacity-20" />
      <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10" />

      <div className="landing-container grid min-h-svh items-center gap-4 pt-28 pb-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-2 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:pt-24 lg:pb-16">
        <div className="relative z-10 flex flex-col items-start gap-7">
          <p className="animate-enter text-xs font-semibold tracking-[0.3em] text-night-muted uppercase">
            {hero.eyebrow}
          </p>

          <h1 className="font-landing-display text-hero font-semibold tracking-tight text-balance">
            {words.map((word, i) => (
              <Fragment key={i}>
                <span className="animate-word-rise inline-block" style={stagger(i)}>
                  {word}
                </span>{" "}
              </Fragment>
            ))}
            <span className="animate-word-rise inline-block" style={stagger(words.length)}>
              <GradientText>{hero.headline.highlight}</GradientText>
            </span>
          </h1>

          <p className="animate-enter max-w-[34rem] text-base text-pretty text-night-muted md:text-lg" style={stagger(afterHeadline)}>
            {hero.subtitle}
          </p>

          <div className="animate-enter flex flex-wrap gap-3 pt-1" style={stagger(afterHeadline + 2)}>
            <ButtonLink href={hero.primary.href} size="lg">
              {hero.primary.label} <ArrowRight aria-hidden="true" className="size-4" />
            </ButtonLink>
            <ButtonLink href={hero.secondary.href} variant="glass" size="lg">
              <KeyRound aria-hidden="true" className="size-4" /> {hero.secondary.label}
            </ButtonLink>
          </div>
        </div>

        <HeroVisual className="-mx-6 -mt-6 h-[340px] sm:mt-0 sm:h-[460px] md:-mx-10 lg:mr-[-4.5rem] lg:ml-0 lg:h-[620px]" />
      </div>

      {/* Lets the glow fade into the next section instead of stopping at a hard edge. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent to-night" />
    </section>
  );
}
