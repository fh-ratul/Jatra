"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Check, CloudRain } from "lucide-react";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { Highlight } from "@/components/landing/ui/highlight";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { replan } from "@/content/site";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Same conditions as the `md:motion-safe:` classes that switch the CSS layout to the pinned story.
const PINNED = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const PHONE = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";

const { board } = replan;
const last = replan.steps.length - 1;
/** Scroll progress where steps 2 and 3 begin; matches the timeline's beats below (out of 10). */
const STEP_AT = [0.36, 0.64];
const stepAt = (p: number) => (p < STEP_AT[0] ? 0 : p < STEP_AT[1] ? 1 : 2);

/**
 * The whole story as one timeline over the trip card, in 10 beats. The DOM is the finished state
 * (stops moved, vote passed), so reduced motion and no-JS show the outcome; every tween starts from
 * the "before" state.
 */
function buildStory(root: HTMLElement) {
  const q = gsap.utils.selector(root);
  // Vertical distance from a moved stop back to its Day 2 slot, ignoring any transform already applied.
  const backToDayTwo = (el: HTMLElement) => {
    const ghost = root.querySelector<HTMLElement>(`[data-ghost="${el.dataset.chip}"]`);
    if (!ghost) return 0;
    return ghost.getBoundingClientRect().top - (el.getBoundingClientRect().top - Number(gsap.getProperty(el, "y")));
  };
  /** One tween per element, `gap` apart. (Staggered from() tweens only set the first element's start state here.) */
  const each = (selector: string, at: number, gap: number, add: (el: HTMLElement, at: number) => void) =>
    q(selector).forEach((el, i) => add(el as HTMLElement, at + i * gap));

  const tl = gsap.timeline({ defaults: { ease: "power2.out", duration: 0.8 } });
  // 1. A disruption is posted.
  tl.from(q("[data-cloud]"), { x: 90, opacity: 0, duration: 1.2 }, 0.4);
  each("[data-rain]", 1.2, 0.06, (el, at) => tl.from(el, { y: -8, opacity: 0, duration: 0.5 }, at));
  tl.from(q("[data-alert]"), { y: -12, opacity: 0 }, 1.5);
  // 2. The plan is checked: both Jaflong stops are flagged, Day 3 shows its free slots.
  each("[data-warn]", 3.8, 0.2, (el, at) => tl.fromTo(el, { opacity: 0 }, { opacity: 1 }, at));
  each("[data-affected]", 3.9, 0.2, (el, at) => tl.fromTo(el, { opacity: 0 }, { opacity: 1 }, at));
  each("[data-free]", 4.9, 0.2, (el, at) => tl.fromTo(el, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1 }, at));
  // 3. The group decides: the vote fills, then the stops move down to Day 3 and turn tea.
  tl.from(q("[data-vote]"), { y: 24, opacity: 0 }, 6.5);
  each("[data-bar]", 7.1, 0.35, (el, at) => tl.from(el, { scaleX: 0, transformOrigin: "left center", duration: 0.5 }, at));
  tl.fromTo(q("[data-pending]"), { opacity: 1 }, { opacity: 0, duration: 0.3 }, 7.9);
  tl.from(q("[data-done]"), { opacity: 0, duration: 0.3 }, 8);
  tl.to(q("[data-free]"), { opacity: 0, duration: 0.3 }, 8.2);
  each("[data-chip]", 8.2, 0.15, (el, at) => tl.from(el, { y: () => backToDayTwo(el), ease: "power2.inOut", duration: 1 }, at));
  each("[data-warn]", 8.6, 0.15, (el, at) => tl.to(el, { opacity: 0, duration: 0.5 }, at));
  each("[data-affected]", 8.6, 0.15, (el, at) => tl.to(el, { opacity: 0, duration: 0.3 }, at));
  each("[data-ok]", 8.8, 0.15, (el, at) => tl.from(el, { opacity: 0, duration: 0.5 }, at));
  each("[data-moved]", 9, 0.15, (el, at) => tl.from(el, { opacity: 0, duration: 0.4 }, at));
  each("[data-ghost]", 8.9, 0.15, (el, at) => tl.from(el, { opacity: 0, duration: 0.5 }, at));
  tl.to({}, { duration: 0.4 }, 9.6);
  return tl;
}

/** Marigold for the disruption, tea for the fix, plain in between. */
function StepDot({ i, active }: { i: number; active: boolean }) {
  const fill = i === 0 ? "border-marigold bg-marigold" : i === last ? "border-accent bg-accent" : "border-foreground bg-foreground";
  return (
    <span
      className={cn(
        "relative block size-4 shrink-0 rounded-full border-2 transition-colors duration-500",
        fill,
        !active && "md:motion-safe:border-foreground/20 md:motion-safe:bg-card",
      )}
    />
  );
}

const chipBase = "relative rounded-xl border px-3 py-2.5 text-left";

/** Time and title of a stop; `children` are its colour layers, which fade over each other (opacity only). */
function Stop({ time, title, children }: { time: string; title: string; children?: React.ReactNode }) {
  return (
    <>
      {children}
      <span className="relative block text-[11px] text-foreground/70 tabular-nums">{time}</span>
      <span className="relative block text-xs leading-snug font-medium sm:text-sm">{title}</span>
    </>
  );
}

function Board() {
  return (
    <div
      data-board
      className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-[0_40px_80px_-48px_rgb(31_27_22/0.5)] sm:p-7"
    >
      {/* Faint contour lines: a map, not a spreadsheet. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full text-foreground/[0.05]"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M-20 ${330 - i * 60} C120 ${270 - i * 60} 260 ${390 - i * 60} 380 ${300 - i * 60} S560 ${250 - i * 60} 640 ${290 - i * 60}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        ))}
      </svg>

      <div className="relative flex items-baseline justify-between gap-4">
        <p className="font-medium">{board.trip}</p>
        <p className="text-xs text-muted-foreground">{board.meta}</p>
      </div>

      {/* Right-aligned, so the cloud can hang over the Jaflong stops on the left. */}
      <div className="relative mt-4 flex justify-end">
        <p data-alert className="inline-flex items-center gap-2 rounded-full bg-warning px-3 py-1.5 text-xs text-warning-foreground sm:text-sm">
          <CloudRain aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} /> {board.alert}
        </p>
      </div>

      <div className="relative mt-6 space-y-6">
        {/* The rain cloud hangs over Day 2's two Jaflong stops. */}
        <div data-cloud aria-hidden="true" className="pointer-events-none absolute -top-12 left-[8%] z-10 w-[30%] sm:-top-14 sm:left-[14%]">
          <svg viewBox="0 0 200 70" className="w-full drop-shadow-[0_8px_12px_rgb(31_27_22/0.12)]">
            <g fill="var(--raised)" stroke="rgb(31 27 22 / 0.08)">
              <ellipse cx="62" cy="34" rx="34" ry="22" />
              <ellipse cx="104" cy="26" rx="38" ry="26" />
              <ellipse cx="144" cy="36" rx="30" ry="20" />
              <rect x="40" y="34" width="128" height="22" rx="11" />
            </g>
          </svg>
          <div className="mx-auto -mt-1 flex w-3/5 justify-between">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} data-rain className="block h-3 w-0.5 rotate-12 rounded-full bg-warning-foreground/40" />
            ))}
          </div>
        </div>

        {/* Day 2: the two Jaflong stops start here; ghost outlines remain once they've moved. */}
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">{board.days[0]}</p>
          <div className="grid grid-cols-3 gap-2 border-t-2 border-dotted border-foreground/15 pt-2 sm:gap-3">
            {board.moving.map((s) => (
              <div
                key={s.title}
                data-ghost={s.title}
                className={cn(chipBase, "min-h-[76px] border-dashed border-foreground/20 text-muted-foreground")}
              >
                <span className="block text-[11px] line-through tabular-nums">{s.time}</span>
                <span className="block text-xs leading-snug sm:text-sm">{board.movedNote}</span>
              </div>
            ))}
            <div className={cn(chipBase, "border-border bg-card")}>
              <Stop time={board.stay.time} title={board.stay.title} />
            </div>
          </div>
        </div>

        {/* Day 3: free slots appear, then the moved stops land on them. */}
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">{board.days[1]}</p>
          <div className="grid grid-cols-3 gap-2 border-t-2 border-dotted border-foreground/15 pt-2 sm:gap-3">
            {board.moving.map((s) => (
              <div key={s.title} className="grid">
                <div
                  data-free
                  className="col-start-1 row-start-1 grid place-items-center rounded-xl border-2 border-dashed border-accent/40 text-xs font-medium text-accent opacity-0"
                >
                  {board.free}
                </div>
                <div data-chip={s.title} className={cn(chipBase, "col-start-1 row-start-1 min-h-[76px] border-border bg-card")}>
                  <Stop time={s.time} title={s.title}>
                    <span data-warn className="absolute inset-0 rounded-xl bg-warning opacity-0" />
                    <span data-ok className="absolute inset-0 rounded-xl bg-success" />
                  </Stop>
                  <span className="relative mt-1 grid text-[11px] font-medium">
                    <span data-affected className="col-start-1 row-start-1 text-warning-foreground opacity-0">
                      {board.affected}
                    </span>
                    <span data-moved className="col-start-1 row-start-1 flex items-center gap-1 text-success-foreground">
                      <Check aria-hidden="true" className="size-3" strokeWidth={2.5} /> {board.moved}
                    </span>
                  </span>
                </div>
              </div>
            ))}
            <div className={cn(chipBase, "border-border bg-card")}>
              <Stop time={board.dayThree.time} title={board.dayThree.title} />
            </div>
          </div>
        </div>
      </div>

      <div data-vote className="relative mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background/80 p-4">
        <p className="text-sm font-medium">{board.vote.title}</p>
        <div className="flex items-center gap-3">
          <div className="flex h-1.5 w-20 gap-1 rounded-full bg-muted" aria-hidden="true">
            <span data-bar className="flex-1 rounded-full bg-accent" />
            <span data-bar className="flex-1 rounded-full bg-accent" />
          </div>
          <span className="grid text-xs">
            <span data-pending className="col-start-1 row-start-1 text-muted-foreground opacity-0">
              {board.vote.pending}
            </span>
            <span data-done className="col-start-1 row-start-1 flex items-center gap-1 font-medium text-success-foreground">
              <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} /> {board.vote.done}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * "How re-planning works". Desktop: pinned (CSS sticky); scroll plays the story on the trip card
 * (rain, flagged stops, the vote, the stops moving to Day 3) while the matching step lights up.
 * Phones: no pin; the steps, then the card plays the story once when it comes into view.
 * Reduced motion: the card in its finished state.
 */
export function RouteStory() {
  const section = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(false);

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(PINNED, () => {
        setPinned(true);
        ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          animation: buildStory(root),
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const next = stepAt(self.progress);
            setStep((current) => (current === next ? current : next));
          },
        });
        return () => setPinned(false);
      });

      mm.add(PHONE, () => {
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 24, duration: 0.6, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 88%" } });
        });
        const story = buildStory(root).pause().timeScale(2.2);
        ScrollTrigger.create({ trigger: "[data-board]", start: "top 65%", once: true, onEnter: () => void story.play() });
      });

      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section
      ref={section}
      id="replan"
      aria-labelledby="replan-heading"
      className="relative isolate overflow-x-clip py-24 md:py-32 md:motion-safe:h-[320vh] md:motion-safe:py-0"
    >
      <div className="md:motion-safe:sticky md:motion-safe:top-0 md:motion-safe:flex md:motion-safe:h-svh md:motion-safe:items-center md:motion-safe:pt-16">
        <GlowBlob className="top-1/4 -left-48 size-[360px] opacity-25 md:size-[520px]" />

        <div className="landing-container relative grid w-full gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-16 md:motion-safe:gap-8">
          <div>
            <SectionHeading
              id="replan-heading"
              eyebrow={replan.eyebrow}
              title={
                <>
                  {replan.title.lead} <Highlight className="whitespace-nowrap">{replan.title.highlight}</Highlight>{" "}
                  {replan.title.tail}
                </>
              }
            />

            <ol className="mt-10 grid gap-6 md:max-lg:grid-cols-3 md:motion-safe:mt-6 md:motion-safe:block md:motion-safe:space-y-1 lg:motion-safe:mt-10 lg:motion-safe:space-y-2">
              {replan.steps.map((s, i) => {
                const active = pinned && i === step;
                return (
                  <li
                    key={s.title}
                    data-step
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      // The current step gets a soft panel rather than dimming the others, so every step keeps 4.5:1 contrast.
                      "grid grid-cols-[16px_1fr] gap-x-4 rounded-2xl transition-[background-color,box-shadow] duration-500 ease-out-soft md:motion-safe:-mx-4 md:motion-safe:px-4 md:motion-safe:py-3 lg:motion-safe:py-4",
                      active && "md:motion-safe:bg-card md:motion-safe:shadow-[0_12px_32px_-20px_rgb(31_27_22/0.35)]",
                      pinned && !active && "md:max-lg:motion-safe:hidden",
                    )}
                  >
                    <span className="pt-1.5">
                      <StepDot i={i} active={!pinned || active} />
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="font-mono text-xs text-foreground/70 tabular-nums">
                        {String(i + 1).padStart(2, "0")} / {String(last + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-2xl">{s.title}</span>
                      <span className="max-w-xs text-[15px] leading-6 text-pretty text-muted-foreground">{s.body}</span>
                    </span>
                  </li>
                );
              })}
            </ol>

            {/* Scroll progress along the three beats, while pinned. */}
            <div aria-hidden="true" className="mt-6 hidden items-center gap-2 md:motion-safe:flex lg:motion-safe:mt-8">
              {replan.steps.map((s, i) => (
                <span
                  key={s.title}
                  className={cn("h-0.5 flex-1 rounded-full transition-colors duration-500", i <= step ? "bg-accent" : "bg-foreground/10")}
                />
              ))}
            </div>
          </div>

          <Board />
        </div>
      </div>
    </section>
  );
}
