import { landingFonts } from "@/components/landing/fonts";
import { Destinations } from "@/components/landing/sections/destinations";
import { Faq } from "@/components/landing/sections/faq";
import { Features } from "@/components/landing/sections/features";
import { FinalCta } from "@/components/landing/sections/final-cta";
import { Footer } from "@/components/landing/sections/footer";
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
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
  );
}
