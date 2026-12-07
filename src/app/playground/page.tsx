import type { Metadata } from "next";
import { ArrowRight, KeyRound } from "lucide-react";
import { landingFonts } from "@/components/landing/fonts";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { GlassCard } from "@/components/landing/ui/glass-card";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { cn } from "@/lib/utils";

// Dev-only showcase of the landing design system (DESIGN.md, Prompt 2). Delete before merging.
export const metadata: Metadata = { title: "Playground", robots: { index: false, follow: false } };

const swatches = [
  { name: "night", className: "bg-night" },
  { name: "night-raised", className: "bg-night-raised" },
  { name: "night-fg", className: "bg-night-fg" },
  { name: "night-muted", className: "bg-night-muted" },
  { name: "tea", className: "bg-tea" },
  { name: "marigold", className: "bg-marigold" },
  { name: "paper", className: "bg-paper" },
  { name: "paper-fg", className: "bg-paper-fg" },
];

function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("landing-container py-24 md:py-32", className)}>
      <p className="mb-10 font-mono text-xs text-night-muted">{title}</p>
      {children}
    </section>
  );
}

export default function PlaygroundPage() {
  return (
    <SmoothScroll>
      <main className={cn(landingFonts, "landing relative min-h-screen overflow-hidden")}>
        <div aria-hidden="true" className="noise fixed inset-0 z-50" />

        <section className="relative overflow-hidden">
          <GlowBlob className="-top-40 left-1/4 size-[520px]" />
          <GlowBlob color="marigold" className="top-20 -right-20 size-[420px]" />
          <div aria-hidden="true" className="dot-grid absolute inset-0" />
          <div className="landing-container relative flex flex-col justify-center gap-10 py-32 md:py-48">
            <SectionHeading
              as="h1"
              eyebrow="Design system"
              title={
                <>
                  Plan the trip together. Re-plan it when the road <GradientText>closes</GradientText>
                </>
              }
              description="SectionHeading as h1 with the hero size, GradientText on one word, two GlowBlobs, the dot grid and the noise overlay."
            />
            <div className="flex flex-wrap gap-4">
              <ButtonLink href="/playground" size="lg">
                Start a trip <ArrowRight aria-hidden="true" className="size-4" />
              </ButtonLink>
              <ButtonLink href="/playground" variant="glass" size="lg">
                <KeyRound aria-hidden="true" className="size-4" /> Join with a code
              </ButtonLink>
            </div>
          </div>
        </section>

        <Block title="Colours">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {swatches.map((swatch) => (
              <li key={swatch.name} className="flex flex-col gap-2">
                <span className={cn("h-20 rounded-2xl border border-white/10", swatch.className)} />
                <span className="font-mono text-xs text-night-muted">{swatch.name}</span>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Type scale">
          <div className="flex flex-col gap-8">
            <p className="font-landing-display text-hero font-semibold tracking-tight">Hero · Space Grotesk</p>
            <p className="font-landing-display text-section font-semibold tracking-tight">Section title</p>
            <p className="max-w-xl text-lg text-night-muted">
              Body · Plus Jakarta Sans. One shared itinerary, votes and money for the whole group.
            </p>
            <p className="text-xs font-semibold tracking-[0.3em] text-night-muted uppercase">Eyebrow label</p>
          </div>
        </Block>

        <Block title="Buttons">
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href="/playground">Glow · md</ButtonLink>
            <ButtonLink href="/playground" size="lg">
              Glow · lg
            </ButtonLink>
            <ButtonLink href="/playground" variant="glass">
              Glass · md
            </ButtonLink>
            <ButtonLink href="/playground" variant="glass" size="lg">
              Glass · lg
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-night-muted">Tab through them to check the focus ring.</p>
        </Block>

        <Block title="Glass cards">
          <div className="grid gap-6 md:grid-cols-3">
            <GlassCard>
              <h3 className="font-landing-display text-xl font-semibold">Plain glass</h3>
              <p className="mt-2 text-night-muted">White 5% fill, 10% border, backdrop blur.</p>
            </GlassCard>
            <GlassCard gradientBorder>
              <h3 className="font-landing-display text-xl font-semibold">Gradient border</h3>
              <p className="mt-2 text-night-muted">One per view, for the card that matters.</p>
            </GlassCard>
            <GlassCard>
              <h3 className="font-landing-display text-xl font-semibold">৳13,250 spent</h3>
              <p className="mt-2 text-night-muted">Settled in 2 payments.</p>
            </GlassCard>
          </div>
        </Block>

        <section className="bg-paper py-24 text-paper-fg md:py-32">
          <div className="landing-container flex flex-col gap-10">
            <p className="font-mono text-xs text-paper-muted">Light section</p>
            <SectionHeading
              tone="light"
              eyebrow="Your trip in 5 steps"
              title="A paper section to reset the eye"
              description="SectionHeading with tone light, used for the timeline mid-page."
            />
            <div>
              <ButtonLink href="/playground" variant="ink">
                Ink button on paper
              </ButtonLink>
            </div>
          </div>
        </section>

        <Block title="Centered heading" className="relative">
          <GlowBlob className="top-1/2 left-1/2 size-[400px] -translate-x-1/2 -translate-y-1/2" drift={false} />
          <SectionHeading
            align="center"
            eyebrow="Introducing"
            title={<GradientText>Jatra</GradientText>}
            description="Centered SectionHeading over a still GlowBlob."
            className="relative"
          />
        </Block>

        <div className="h-[60vh]" aria-hidden="true" />
      </main>
    </SmoothScroll>
  );
}
