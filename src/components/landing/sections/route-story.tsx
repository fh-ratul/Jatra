"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { GlowBlob } from "@/components/landing/ui/glow-blob";
import { GradientText } from "@/components/landing/ui/gradient-text";
import { SectionHeading } from "@/components/landing/ui/section-heading";
import { replan } from "@/content/site";
import { cn } from "@/lib/utils";
import { stepAt, type Story } from "../story";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// The 3D layer is progressive enhancement: never server-rendered, loaded after the page is usable.
const RouteStoryScene = dynamic(() => import("../route-story-scene"), { ssr: false });

// Same conditions as the `md:motion-safe:` classes that switch the CSS layout to the pinned story.
const PINNED = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const STILL = "(max-width: 767px), (prefers-reduced-motion: reduce)";
const PHONE = "(max-width: 767px) and (prefers-reduced-motion: no-preference)";

const last = replan.steps.length - 1;

/** Marigold for the disruption, tea for the fix, plain in between. Dimmed only while pinned. */
function StepDot({ i, active }: { i: number; active: boolean }) {
  const fill = i === 0 ? "border-marigold bg-marigold" : i === last ? "border-tea bg-tea" : "border-night-fg bg-night-fg";
  return (
    <span
      className={cn(
        "relative block size-4 shrink-0 rounded-full border-2 transition-colors duration-500",
        fill,
        !active && "md:motion-safe:border-white/25 md:motion-safe:bg-night",
      )}
    />
  );
}

/**
 * "How re-planning works". Desktop: pinned (CSS sticky), scroll drives the 3D route scene through
 * rain, detour and the group's vote while the matching step lights up. Phones and reduced motion:
 * no pin; the steps in a list and a still of the scene's last frame (the stops moved).
 */
export function RouteStory() {
  const section = useRef<HTMLElement>(null);
  // Written on scroll, read by the scene each frame (never during render).
  const storyRef = useRef<Story>({ progress: 0, invalidate: null });
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(PINNED, () => {
        setPinned(true);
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
        return () => setPinned(false);
      });

      // Runs before the lazily loaded scene mounts, so it starts on the last frame instead of gliding there.
      mm.add(STILL, () => {
        storyRef.current.progress = 1;
        storyRef.current.invalidate?.();
      });

      mm.add(PHONE, () => {
        gsap.utils.toArray<HTMLElement>("[data-step]").forEach((el) => {
          gsap.from(el, { opacity: 0, y: 32, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
        });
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
      className="relative isolate py-24 md:py-32 md:motion-safe:h-[320vh] md:motion-safe:py-0"
    >
      <div className="md:motion-safe:sticky md:motion-safe:top-0 md:motion-safe:h-svh md:motion-safe:overflow-hidden">
        <GlowBlob className="top-1/3 -left-48 size-[360px] opacity-15 md:size-[520px]" />

        <div className="landing-container relative z-10 md:motion-safe:flex md:motion-safe:h-full md:motion-safe:flex-col md:motion-safe:justify-end md:motion-safe:pb-8 lg:motion-safe:justify-center lg:motion-safe:pb-0">
          <div className="md:motion-safe:max-w-md">
            <SectionHeading
              id="replan-heading"
              eyebrow={replan.eyebrow}
              title={
                <>
                  {replan.title.lead} <GradientText className="whitespace-nowrap">{replan.title.highlight}</GradientText> {replan.title.tail}
                </>
              }
            />

            <ol className="mt-10 grid gap-8 md:grid-cols-3 md:motion-safe:mt-8 md:motion-safe:block md:motion-safe:space-y-1 lg:motion-safe:mt-10 lg:motion-safe:space-y-2">
              {replan.steps.map((s, i) => {
                const active = pinned && i === step;
                return (
                  <li
                    key={s.title}
                    data-step
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      // The current step gets a soft panel rather than dimming the others, so every step keeps 4.5:1 contrast.
                      "grid grid-cols-[16px_1fr] gap-x-4 rounded-2xl transition-colors duration-500 ease-out-soft md:motion-safe:-mx-4 md:motion-safe:px-4 md:motion-safe:py-3 lg:motion-safe:py-4",
                      active && "md:motion-safe:bg-white/6",
                      pinned && !active && "md:max-lg:motion-safe:hidden",
                    )}
                  >
                    <span className="pt-1">
                      <StepDot i={i} active={!pinned || active} />
                    </span>
                    <span className="flex flex-col gap-1.5">
                      <span className="font-mono text-xs text-night-muted tabular-nums">
                        {String(i + 1).padStart(2, "0")} / {String(last + 1).padStart(2, "0")}
                      </span>
                      <span className="font-landing-display text-xl font-semibold tracking-tight">{s.title}</span>
                      <span className="max-w-xs text-[15px] leading-6 text-night-muted text-pretty">{s.body}</span>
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
                  className={cn("h-0.5 flex-1 rounded-full transition-colors duration-500", i <= step ? "bg-tea" : "bg-white/12")}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Pinned: the scene fills the frame and fades out under the text. Still: a picture under the steps. */}
        <div className="relative mt-12 h-[340px] [mask-image:linear-gradient(to_bottom,black_70%,transparent)] sm:h-[440px] md:motion-safe:absolute md:motion-safe:inset-0 md:motion-safe:mt-0 md:motion-safe:h-auto md:motion-safe:[mask-image:linear-gradient(to_bottom,black_45%,transparent_78%)] lg:motion-safe:left-[34%] lg:motion-safe:[mask-image:linear-gradient(to_right,transparent,black_22%),linear-gradient(to_bottom,black_80%,transparent)] lg:motion-safe:[mask-composite:intersect]">
          <RouteStoryScene storyRef={storyRef} />
        </div>
      </div>
    </section>
  );
}
