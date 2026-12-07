"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { MapPin, Pause, Play } from "lucide-react";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { destinations } from "@/content/site";
import { photos } from "@/lib/covers";
import { cn } from "@/lib/utils";

type Place = (typeof destinations.rows)[number][number];

/** Each half of a row repeats its photos so one half is always wider than the screen (seamless loop). */
const SETS_PER_HALF = 3;

function PhotoCard({ place, decorative }: { place: Place; decorative?: boolean }) {
  const photo = photos[place.photo];
  return (
    <figure className="group/card relative aspect-[4/3] w-[280px] shrink-0 overflow-hidden rounded-2xl bg-night-raised md:w-[400px]">
      <Image
        src={photo.src}
        alt={decorative ? "" : photo.alt}
        fill
        placeholder="blur"
        sizes="(min-width: 768px) 400px, 280px"
        className="object-cover transition-transform duration-700 ease-out-soft group-hover/card:scale-105"
      />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-night/85 to-transparent" />
      <figcaption className="absolute inset-x-0 bottom-0 p-5">
        <p className="font-landing-display text-lg font-semibold tracking-tight text-night-fg">{place.name}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-sm text-night-fg/75">
          <MapPin aria-hidden="true" className="size-3.5" strokeWidth={1.75} /> {place.note}
        </p>
      </figcaption>
    </figure>
  );
}

function Row({ places, reverse, paused }: { places: readonly Place[]; reverse?: boolean; paused: boolean }) {
  const half = (copy: number) =>
    Array.from({ length: SETS_PER_HALF }, (_, set) =>
      places.map((place) => {
        // Only the very first set is read out; every repeat is decoration for the loop.
        const decorative = copy > 0 || set > 0;
        return (
          <li key={`${set}-${place.name}`} aria-hidden={decorative || undefined} className={cn(decorative && "motion-reduce:hidden")}>
            <PhotoCard place={place} decorative={decorative} />
          </li>
        );
      }),
    );

  return (
    <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] motion-reduce:overflow-x-auto motion-reduce:[mask-image:none]">
      <div
        className={cn(
          "flex w-max animate-marquee group-hover/rows:[animation-play-state:paused] motion-reduce:mx-auto motion-reduce:animate-none",
          reverse && "[animation-direction:reverse]",
          paused && "[animation-play-state:paused]",
        )}
        style={{ "--marquee-duration": "110s" } as CSSProperties}
      >
        {/* Trailing padding equals the gap, so moving by exactly half lands on the same frame. */}
        <ul className="flex gap-5 pr-5 motion-reduce:px-6 md:motion-reduce:px-10">{half(0)}</ul>
        <ul aria-hidden="true" className="flex gap-5 pr-5 motion-reduce:hidden">
          {half(1)}
        </ul>
      </div>
    </div>
  );
}

/**
 * Pattern 11. Two rows of destination photos sliding in opposite directions (pure CSS), edges
 * faded. Hovering pauses them, and a button stops them for keyboard and touch users.
 * Reduced motion: still rows of the six photos that scroll sideways by hand.
 */
export function Destinations() {
  const [paused, setPaused] = useState(false);

  return (
    <section id="destinations" aria-labelledby="destinations-heading" className="relative py-24 md:py-32">
      <div className="landing-container flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          id="destinations-heading"
          eyebrow={destinations.eyebrow}
          title={
            <>
              {destinations.title.lead} <GradientText>{destinations.title.highlight}</GradientText>
            </>
          }
          description={destinations.description}
        />
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? destinations.play : destinations.pause}
          className="grid size-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-night-fg backdrop-blur-xl transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marigold motion-reduce:hidden"
        >
          {paused ? <Play aria-hidden="true" className="size-4" /> : <Pause aria-hidden="true" className="size-4" />}
        </button>
      </div>

      <div className="group/rows mt-12 flex flex-col gap-5 md:mt-16">
        {destinations.rows.map((places, i) => (
          <Row key={i} places={places} reverse={i % 2 === 1} paused={paused} />
        ))}
      </div>
    </section>
  );
}
