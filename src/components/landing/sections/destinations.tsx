"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Highlight } from "@/components/landing/ui/highlight";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { destinations } from "@/content/site";
import { photos } from "@/lib/covers";
import { cn } from "@/lib/utils";

const { places } = destinations;

/**
 * An editorial index of places. On wide screens one large photo stays in view and crossfades to
 * whichever place is being read: the row nearest the middle of the screen, or the one under the
 * pointer. On phones every row carries its own photo.
 */
export function Destinations() {
  const [active, setActive] = useState(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    // The row nearest the middle of the screen is the one being read. Measured on scroll rather
    // than with an IntersectionObserver so a jump (an anchor link, a fling) never leaves it stale.
    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      let best = 0;
      let bestDistance = Infinity;
      rows.current.forEach((row, i) => {
        if (!row) return;
        const box = row.getBoundingClientRect();
        const distance = Math.abs(box.top + box.height / 2 - middle);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const listen = () => {
      window.removeEventListener("scroll", onScroll);
      if (wide.matches) {
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
      }
    };
    listen();
    wide.addEventListener("change", listen);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      wide.removeEventListener("change", listen);
    };
  }, []);

  return (
    <section id="destinations" aria-labelledby="destinations-heading" className="relative py-24 md:py-36">
      <div className="landing-container">
        <SectionHeading
          id="destinations-heading"
          eyebrow={destinations.eyebrow}
          title={
            <>
              {destinations.title.lead} <Highlight>{destinations.title.highlight}</Highlight>
            </>
          }
          description={destinations.description}
        />

        <div className="mt-14 grid gap-16 md:mt-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-20">
          <div className="relative hidden lg:block">
            <figure className="sticky top-28 h-[min(calc(100svh-9rem),46rem)] overflow-hidden rounded-[1.75rem] bg-card">
              {places.map((place, i) => {
                const photo = photos[place.photo];
                return (
                  <Image
                    key={place.name}
                    src={photo.src}
                    alt={i === active ? photo.alt : ""}
                    aria-hidden={i !== active || undefined}
                    fill
                    placeholder="blur"
                    sizes="(min-width: 1024px) 45vw, 1px"
                    className={cn(
                      "object-cover transition-[opacity,transform] duration-700 ease-out-soft motion-reduce:transition-none",
                      i === active ? "scale-100 opacity-100" : "scale-[1.04] opacity-0",
                    )}
                  />
                );
              })}
              <figcaption className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-background/90 py-2 pr-4 pl-3 text-sm backdrop-blur-xl">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                <span className="font-medium text-foreground">{places[active].name}</span>
                <span className="text-muted-foreground">{places[active].region}</span>
              </figcaption>
            </figure>
          </div>

          <ol className="reveal flex flex-col border-t border-border">
            {places.map((place, i) => {
              const photo = photos[place.photo];
              return (
                <li
                  key={place.name}
                  ref={(el) => {
                    rows.current[i] = el;
                  }}
                  onPointerEnter={() => setActive(i)}
                  className={cn(
                    "flex flex-col gap-5 border-b border-border py-8 lg:py-12",
                    "lg:transition-opacity lg:duration-500 lg:ease-out-soft",
                    i === active ? "lg:opacity-100" : "lg:opacity-45",
                  )}
                >
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-card lg:hidden">
                    <Image src={photo.src} alt={photo.alt} fill placeholder="blur" sizes="(min-width: 1024px) 1px, 92vw" className="object-cover" />
                  </div>
                  <div className="flex items-baseline justify-between gap-6">
                    <h3 className="font-display text-4xl leading-none text-foreground md:text-5xl">{place.name}</h3>
                    <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <p className="max-w-md text-base text-pretty text-muted-foreground">{place.note}</p>
                  <p className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="rounded-full border border-border px-3 py-1 text-foreground">{place.kind}</span>
                    {place.region}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
