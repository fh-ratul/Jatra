import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { landingFonts } from "@/components/landing/fonts";
import { Features } from "@/components/landing/sections/features";
import { Hero } from "@/components/landing/sections/hero";
import { Introducing } from "@/components/landing/sections/introducing";
import { Journey } from "@/components/landing/sections/journey";
import { Navbar } from "@/components/landing/sections/navbar";
import { ProblemStack } from "@/components/landing/sections/problem-stack";
import { RouteStory } from "@/components/landing/sections/route-story";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import { photos } from "@/lib/covers";
import { cn } from "@/lib/utils";

const destinations = [
  { photo: photos.sylhetTea, name: "Sylhet tea gardens", note: "Srimangal, Malnichhara" },
  { photo: photos.coxsBoat, name: "Cox's Bazar", note: "Marine Drive, Himchari" },
  { photo: photos.sajekSunset, name: "Sajek Valley", note: "Rangamati hill tracts" },
  { photo: photos.jaintapur, name: "Jaintapur", note: "Lalakhal, Shapla Bil" },
];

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

          {/* Sections below are the previous landing page, rebuilt one prompt at a time (DESIGN.md Part 6). */}

        {/* Places */}
        <section className="reveal mx-auto max-w-6xl px-6 py-24">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-4xl leading-tight sm:text-5xl">Made for weekends like these</h2>
            <p className="text-muted-foreground">Hill tracts, tea country and the longest beach</p>
          </div>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {destinations.map((d) => (
              <li key={d.name} className="space-y-3">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-raised">
                  <Image
                    src={d.photo.src}
                    alt={d.photo.alt}
                    fill
                    placeholder="blur"
                    sizes="(min-width: 1024px) 280px, 50vw"
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-3.5" strokeWidth={1.75} /> {d.note}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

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
