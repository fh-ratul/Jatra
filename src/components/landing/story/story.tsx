"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { story } from "@/content/site";
import { cn } from "@/lib/utils";
import { StoryPanel } from "./story-panel";
import { StoryRail } from "./story-rail";
import { CHAPTER_COUNT, SVH_PER_CHAPTER, chapterAnchor, storyPosition, type ProgressCell } from "./timeline";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * The scroll story: a tall section whose sticky stage holds the scene (top) and the text panel
 * (bottom). Scrolling never moves the stage; it drives a 0..1 progress that the scene reads every
 * frame and that picks the chapter shown in the panel.
 */
export function Story() {
  const sectionRef = useRef<HTMLElement>(null);
  const progress = useRef<ProgressCell>({ value: 0 });
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          progress.current.value = self.progress;
          const { chapter } = storyPosition(self.progress);
          setActive((current) => (current === chapter ? current : chapter));
        },
      });
    },
    { scope: sectionRef },
  );

  const chapter = story.chapters[active];

  return (
    <section
      ref={sectionRef}
      id="story"
      aria-label="The Jatra story"
      className="relative"
      style={{ height: `${CHAPTER_COUNT * SVH_PER_CHAPTER}svh` }}
    >
      {story.chapters.map((c, i) => (
        <span
          key={c.place}
          id={`chapter-${i + 1}`}
          aria-hidden="true"
          className="absolute left-0 h-px w-px"
          style={{ top: `${chapterAnchor(i) * 100}%` }}
        />
      ))}

      <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
        <div className="relative min-h-0 flex-58 md:flex-72">
          <div aria-hidden="true" className="absolute inset-0 bg-tea/30" />

          <p
            aria-hidden="true"
            className={cn(
              "absolute bottom-4 left-4 rounded-full bg-card/90 px-3 py-1.5 text-xs shadow-sm transition-opacity duration-500 md:bottom-6 md:left-8 md:text-sm",
              active === 0 ? "opacity-100" : "opacity-0",
            )}
          >
            {story.scrollHint}
          </p>
          <StoryRail active={active} className="absolute top-1/2 right-3 -translate-y-1/2 md:right-6" />
        </div>
        <StoryPanel active={active} className="min-h-0 flex-42 md:flex-28" />
      </div>

      <p aria-live="polite" className="sr-only">
        {`Chapter ${active + 1} of ${CHAPTER_COUNT}: ${chapter.title.first} ${chapter.title.lead}${chapter.title.highlight}${chapter.title.tail}`}
      </p>
    </section>
  );
}
