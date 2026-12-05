"use client";

import dynamic from "next/dynamic";
import { useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";
import { STEPS, stepAt, type Story } from "./story";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// The 3D layer is progressive enhancement: never server-rendered, loaded after the page is usable.
const RouteStoryScene = dynamic(() => import("./route-story-scene"), { ssr: false });

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false,
  );
}

function StepDot({ i, active }: { i: number; active: boolean }) {
  const last = i === STEPS.length - 1;
  return (
    <span
      className={cn(
        "relative block size-4 shrink-0 rounded-full border-2 bg-background transition-colors duration-500",
        active ? (i === 0 ? "border-[#e0b155] bg-[#e0b155]" : last ? "border-accent bg-accent" : "border-foreground bg-foreground") : "border-foreground/30",
      )}
    />
  );
}

/** Static version: reduced motion, and the layout the text keeps for screen readers. */
function StaticSteps() {
  return (
    <section className="reveal mx-auto max-w-6xl px-6 pt-32 pb-24">
      <h2 className="font-display text-4xl leading-tight sm:text-5xl">How re-planning works</h2>
      <ol className="relative mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
        <span aria-hidden="true" className="absolute top-[7px] right-0 left-0 hidden border-t-2 border-dotted border-foreground/15 sm:block" />
        {STEPS.map((step, i) => (
          <li key={step.title} className="relative space-y-3">
            <StepDot i={i} active={i === STEPS.length - 1} />
            <p className="pt-2 text-sm text-muted-foreground tabular-nums">Step {i + 1}</p>
            <p className="text-lg font-medium">{step.title}</p>
            <p className="max-w-xs text-[15px] leading-6 text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * "How re-planning works" as a pinned, scroll-driven 3D scene: rain over two stops, a detour
 * to the next free slot, and the group's vote moving them. GSAP owns scroll; the scene reads
 * progress from a shared ref every frame (no React re-render per scroll tick).
 */
export function RouteStory() {
  const reducedMotion = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  // Written on scroll, read by the scene each frame (never during render).
  const storyRef = useRef<Story>({ progress: 0, invalidate: null });
  const [step, setStep] = useState(0);

  useGSAP(
    () => {
      if (reducedMotion) return;
      ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          storyRef.current.progress = self.progress;
          storyRef.current.invalidate?.();
          const next = stepAt(self.progress);
          setStep((current) => (current === next ? current : next));
        },
      });
    },
    { scope: section, dependencies: [reducedMotion] },
  );

  if (reducedMotion) return <StaticSteps />;

  return (
    <section ref={section} aria-labelledby="replan-heading" className="relative h-[320vh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* The scene bleeds to the edges and fades into the paper under the text (no hard canvas edge). */}
        <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_45%,transparent_78%)] lg:left-[34%] lg:[mask-image:linear-gradient(to_right,transparent,black_22%),linear-gradient(to_bottom,black_80%,transparent)] lg:[mask-composite:intersect]">
          <RouteStoryScene storyRef={storyRef} />
        </div>
        <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col justify-end px-6 pb-8 lg:justify-center lg:pb-0">
          <div className="max-w-sm">
            <h2 id="replan-heading" className="font-display text-4xl leading-tight text-balance sm:text-5xl">
              How re-planning works
            </h2>
            <ol className="mt-6 space-y-1 lg:mt-10 lg:space-y-2">
              {STEPS.map((s, i) => {
                const active = i === step;
                return (
                  <li
                    key={s.title}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "grid grid-cols-[16px_1fr] gap-x-4 rounded-2xl py-3 transition-opacity duration-500 ease-[var(--ease-out-soft)] lg:py-4",
                      active ? "opacity-100" : "opacity-35 max-lg:hidden",
                    )}
                  >
                    <span className="pt-1.5">
                      <StepDot i={i} active={active} />
                    </span>
                    <span className="space-y-1.5">
                      <span className="block text-sm text-muted-foreground tabular-nums">Step {i + 1}</span>
                      <span className="block text-lg font-medium">{s.title}</span>
                      <span className="block max-w-xs text-[15px] leading-6 text-muted-foreground">{s.body}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
            {/* Scroll progress along the three beats, as the dotted route */}
            <div aria-hidden="true" className="mt-6 flex items-center gap-2 lg:mt-8">
              {STEPS.map((s, i) => (
                <span
                  key={s.title}
                  className={cn(
                    "h-0.5 flex-1 rounded-full transition-colors duration-500",
                    i <= step ? "bg-foreground/70" : "bg-foreground/12",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
