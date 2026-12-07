import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { landingFonts } from "@/components/landing/fonts";
import { Destinations } from "@/components/landing/sections/destinations";
import { Features } from "@/components/landing/sections/features";
import { Hero } from "@/components/landing/sections/hero";
import { Introducing } from "@/components/landing/sections/introducing";
import { Journey } from "@/components/landing/sections/journey";
import { Navbar } from "@/components/landing/sections/navbar";
import { ProblemStack } from "@/components/landing/sections/problem-stack";
import { RouteStory } from "@/components/landing/sections/route-story";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  return (
    <SmoothScroll>
      <div className={cn(landingFonts, "landing dark relative flex flex-1 flex-col")}>
        <div aria-hidden="true" className="noise fixed inset-0 z-50" />
        <Navbar />
        <main className="flex-1">
          <Hero />
          <ProblemStack />

          <Introducing />

          <RouteStory />
          <Features />
          <Journey />
          <Destinations />

          {/* Sections below are the previous landing page, rebuilt one prompt at a time (DESIGN.md Part 6). */}

        <section className="reveal mx-auto max-w-6xl px-6 pb-24">
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-ink px-8 py-12 text-ink-foreground sm:flex-row sm:items-center sm:px-12">
            <div className="space-y-2">
              <h2 className="font-display text-4xl leading-tight">Where is the group going next?</h2>
              <p className="text-ink-foreground/70">Create the trip, share the code, plan the days together</p>
            </div>
            <Link
              href="/sign-up"
              className="pressable inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink-foreground px-5 text-[15px] font-medium text-ink hover:bg-ink-foreground/90"
            >
              Start a trip <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
        </main>
      </div>
    </SmoothScroll>
  );
}
