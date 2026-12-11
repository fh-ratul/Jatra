"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { story } from "@/content/site";
import { cn } from "@/lib/utils";
import poster from "@/assets/story/valley-poster.jpg";
import { StoryPanel } from "./story-panel";
import { StoryRail } from "./story-rail";
import { CHAPTER_COUNT, SVH_PER_CHAPTER, chapterAnchor, storyPosition, type ProgressCell } from "./timeline";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ValleyCanvas = dynamic(() => import("./scene/valley-canvas"), { ssr: false });

function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let webglSupport: boolean | undefined;
const hasWebGL = () => {
  webglSupport ??= (() => {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  })();
  return webglSupport;
};
const useWebGL = () => useSyncExternalStore(() => () => {}, hasWebGL, () => false);

/**
 * The 3D valley, mounted once fonts are in (its boards draw text) and paused while off screen. The
 * poster (a capture of the opening shot) shows while it loads and stays put without WebGL.
 */
function Scene({ progress, sectionRef }: { progress: RefObject<ProgressCell>; sectionRef: RefObject<HTMLElement | null> }) {
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const low = useMedia("(max-width: 767px)");
  const webgl = useWebGL();
  const [fontsReady, setFontsReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => live && setFontsReady(true));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, [sectionRef]);

  return (
    <div aria-hidden="true" className="absolute inset-0 bg-[#eadfc4]">
      <Image src={poster} alt="" fill sizes="100vw" placeholder="blur" loading="eager" fetchPriority="high" className="object-cover" />
      {webgl && fontsReady && (
        <div className={cn("absolute inset-0 transition-opacity duration-1000 ease-out-soft", ready ? "opacity-100" : "opacity-0")}>
          <ValleyCanvas progress={progress} reduced={reduced} low={low} paused={!onScreen} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}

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
          <Scene progress={progress} sectionRef={sectionRef} />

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
