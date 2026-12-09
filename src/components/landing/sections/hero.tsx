"use client";

import { Fragment, useRef, type CSSProperties } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, BusFront, CloudRain, KeyRound } from "lucide-react";
import { ButtonLink } from "@/components/landing/ui/button-link";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { Highlight } from "@/components/landing/ui/highlight";
import { hero } from "@/content/site";
import { photos } from "@/lib/covers";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SCRUBBED = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const PHONE = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;
const at = (i: number) => i / (hero.route.length - 1);
const floating = "rounded-2xl bg-card shadow-[0_24px_48px_-20px_rgb(0_0_0/0.45)]";

/**
 * The bus travels Dhaka → Jaflong, lighting each stop it passes, and the rain alert lands at the end.
 * Built from the finished state (all `from()`), so without the timeline the trip is already complete.
 */
function buildTrip(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>("[data-track]");
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  if (!track) return tl;
  tl.from("[data-travelled]", { scaleX: 0, duration: 1 }, 0);
  tl.from("[data-bus]", { x: () => -track.offsetWidth, duration: 1 }, 0);
  gsap.utils.toArray<HTMLElement>("[data-lit]", root).forEach((el) => {
    tl.from(el, { opacity: 0, scale: 0.4, duration: 0.05 }, Math.max(0, Number(el.dataset.lit) - 0.05));
  });
  tl.from("[data-alert]", { autoAlpha: 0, y: -16, duration: 0.15, ease: "power2.out" }, 1);
  return tl;
}

/** The trip's route along the bottom of the photo: dotted line, stops, labels and the bus. */
function TripRoute() {
  const last = hero.route.length - 1;
  return (
    <div className="absolute inset-x-0 bottom-0 px-6 pb-6 md:px-12 md:pb-10">
      <div data-track className="relative h-4">
        <div className="absolute inset-x-0 top-1.5 h-1 bg-[radial-gradient(circle,rgb(255_255_255/0.75)_1.5px,transparent_2px)] bg-size-[10px_4px] bg-repeat-x" />
        <div data-travelled className="absolute inset-x-0 top-[7px] h-0.5 origin-left rounded-full bg-white" />
        {hero.route.map((stop, i) => (
          <span
            key={stop.place}
            className="absolute top-0 size-4 -translate-x-1/2 rounded-full border-2 border-white bg-black/30"
            style={{ left: `${at(i) * 100}%` }}
          >
            <span
              data-lit={i === 0 ? undefined : at(i)}
              className={cn("absolute -inset-0.5 rounded-full", i === last ? "bg-marigold" : "bg-white")}
            />
          </span>
        ))}
        <div data-bus className="absolute top-2 left-full">
          <span className="-mt-[18px] -ml-[18px] grid size-9 place-items-center rounded-full bg-card text-foreground shadow-[0_8px_20px_-6px_rgb(0_0_0/0.5)]">
            <BusFront className="size-4.5" strokeWidth={1.75} />
          </span>
        </div>
      </div>

      <div className="relative mt-4 h-6 sm:h-10">
        {hero.route.map((stop, i) => (
          <p
            key={stop.place}
            className={cn(
              "absolute top-0 whitespace-nowrap",
              i === 0 && "left-0",
              i === last && "right-0 text-right",
              i > 0 && i < last && "-translate-x-1/2 text-center",
            )}
            style={i > 0 && i < last ? { left: `${at(i) * 100}%` } : undefined}
          >
            <span className="block text-sm font-medium text-white md:text-base">{stop.place}</span>
            <span className="hidden text-xs text-white/80 sm:block">{stop.when}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

/**
 * Pattern 1, centred. Headline words rise in on load, then a wide Srimangal rail photo carries the
 * demo trip. Scrolling widens the photo and drives the bus along the route (scrubbed on md+; on
 * phones it plays once in view). Reduced motion: the finished trip, nothing moves.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const words = hero.headline.lead.split(" ");
  const afterHeadline = words.length + 3;
  const photo = photos[hero.photo];

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(SCRUBBED, () => {
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: "[data-frame]", start: "top bottom", end: "center center", scrub: 1 },
          })
          .from("[data-frame]", { scale: 0.88 }, 0)
          .from("[data-photo]", { scale: 1.18 }, 0);
        gsap.to("[data-intro]", {
          y: -90,
          ease: "none",
          scrollTrigger: { trigger: root, start: "top top", end: "+=600", scrub: 1 },
        });
        ScrollTrigger.create({
          trigger: "[data-frame]",
          start: "bottom bottom",
          end: "bottom 50%",
          scrub: 1,
          animation: buildTrip(root),
          invalidateOnRefresh: true,
        });
      });

      mm.add(PHONE, () => {
        const trip = buildTrip(root).pause();
        trip.duration(2.4);
        ScrollTrigger.create({ trigger: "[data-frame]", start: "bottom 95%", once: true, onEnter: () => void trip.play() });
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} className="relative isolate overflow-x-clip pb-8 md:pb-12">
      <GlowBlob className="-top-56 -left-40 size-[420px] opacity-30 md:size-[620px]" />
      <GlowBlob color="marigold" className="-top-40 -right-48 size-[320px] opacity-25 md:size-[520px]" />
      <div aria-hidden="true" className="dot-grid absolute inset-x-0 top-0 -z-10 h-[80svh]" />

      <div data-intro className="landing-container flex flex-col items-center gap-7 pt-32 pb-12 text-center md:pt-40 md:pb-16">
        <p className="animate-enter flex items-center gap-2 text-sm font-medium text-accent">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          {hero.eyebrow}
        </p>

        <h1 className="max-w-5xl font-display text-[length:var(--text-hero)] leading-[0.98] text-balance">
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

        <p className="animate-enter max-w-[38rem] text-base text-pretty text-muted-foreground md:text-lg" style={stagger(afterHeadline)}>
          {hero.subtitle}
        </p>

        <div className="animate-enter flex flex-wrap justify-center gap-3 pt-1" style={stagger(afterHeadline + 2)}>
          <ButtonLink href={hero.primary.href} size="lg">
            {hero.primary.label} <ArrowRight aria-hidden="true" className="size-4" />
          </ButtonLink>
          <ButtonLink href={hero.secondary.href} variant="outline" size="lg">
            <KeyRound aria-hidden="true" className="size-4" /> {hero.secondary.label}
          </ButtonLink>
        </div>
      </div>

      {/* Illustration of a trip in progress; the copy above carries the message, so it's hidden from screen readers. */}
      <div aria-hidden="true" className="px-3 md:px-6">
        <div data-frame className="mx-auto max-w-[1400px] origin-top">
          <div className="animate-slide-up relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-muted shadow-[0_40px_80px_-40px_rgb(31_27_22/0.55)] sm:aspect-[16/10] md:aspect-[2/1] md:rounded-[2.5rem]">
            <Image
              data-photo
              src={photo.src}
              alt=""
              fill
              preload
              placeholder="blur"
              sizes="(min-width: 1400px) 1400px, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-black/70 via-black/25 to-transparent" />

            <div className={cn(floating, "absolute top-4 left-4 flex items-center gap-3 rounded-full py-1.5 pr-5 pl-1.5 md:top-6 md:left-6")}>
              <span className="flex -space-x-2">
                {hero.trip.people.map((initial, i) => (
                  <span
                    key={initial}
                    className={cn(
                      "grid size-8 place-items-center rounded-full border-2 border-card text-xs font-medium text-foreground",
                      ["bg-tea", "bg-marigold", "bg-muted"][i],
                    )}
                  >
                    {initial}
                  </span>
                ))}
              </span>
              <span className="text-left">
                <span className="block text-sm font-medium">{hero.trip.name}</span>
                <span className="block text-xs text-muted-foreground">{hero.trip.meta}</span>
              </span>
            </div>

            <div
              data-alert
              className={cn(floating, "absolute top-20 left-4 flex items-center gap-3 p-3 md:top-auto md:right-12 md:bottom-36 md:left-auto md:p-4")}
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warning text-warning-foreground">
                <CloudRain className="size-5" strokeWidth={1.75} />
              </span>
              <span className="text-left">
                <span className="block text-sm font-medium">{hero.alert.title}</span>
                <span className="block text-xs text-muted-foreground">{hero.alert.meta}</span>
              </span>
            </div>

            <TripRoute />
          </div>
        </div>
      </div>
    </section>
  );
}
