"use client";

import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { story } from "@/content/site";
import { cn } from "@/lib/utils";
import poster1 from "@/assets/story/chapter-1.jpg";
import poster2 from "@/assets/story/chapter-2.jpg";
import poster3 from "@/assets/story/chapter-3.jpg";
import poster4 from "@/assets/story/chapter-4.jpg";
import poster5 from "@/assets/story/chapter-5.jpg";
import poster6 from "@/assets/story/chapter-6.jpg";
import poster7 from "@/assets/story/chapter-7.jpg";
import { StoryPanel } from "./story-panel";
import { StoryRail } from "./story-rail";
import { CHAPTER_COUNT, SVH_PER_CHAPTER, chapterAnchor, storyPosition, type ProgressCell } from "./timeline";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Captures of each chapter's held shot. */
const posters = [poster1, poster2, poster3, poster4, poster5, poster6, poster7];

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

/** If the scene fails for any reason, the poster underneath simply stays: never the whole page. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The 3D valley, mounted once fonts are in (its boards draw text) and paused while off screen. The
 * opening poster shows while it loads; without WebGL each chapter shows its own poster instead.
 */
function Scene({
  active,
  progress,
  sectionRef,
}: {
  active: number;
  progress: RefObject<ProgressCell>;
  sectionRef: RefObject<HTMLElement | null>;
}) {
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
      {(webgl ? posters.slice(0, 1) : posters).map((poster, i) => (
        <Image
          key={poster.src}
          src={poster}
          alt=""
          fill
          sizes="100vw"
          placeholder="blur"
          loading={i === 0 ? "eager" : "lazy"}
          fetchPriority={i === 0 ? "high" : "auto"}
          className={cn(
            "object-cover transition-opacity duration-700 ease-out-soft motion-reduce:transition-none",
            webgl || i === active ? "opacity-100" : "opacity-0",
          )}
        />
      ))}
      {webgl && fontsReady && (
        <div className={cn("absolute inset-0 transition-opacity duration-1000 ease-out-soft", ready ? "opacity-100" : "opacity-0")}>
          <SceneBoundary>
            <ValleyCanvas progress={progress} reduced={reduced} low={low} paused={!onScreen} onReady={() => setReady(true)} />
          </SceneBoundary>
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
          <Scene active={active} progress={progress} sectionRef={sectionRef} />

          <p
            aria-hidden="true"
            className={cn(
              "absolute bottom-4 left-4 rounded-full bg-card/90 px-3 py-1.5 text-xs shadow-sm transition-opacity duration-500 md:bottom-6 md:left-8 md:text-sm",
              active === 0 ? "opacity-100" : "opacity-0",
            )}
          >
            {story.scrollHint}
          </p>
        </div>
        <StoryPanel active={active} className="min-h-0 flex-42 md:flex-28" />
        {/* After the panel so keyboard order runs nav → chapter CTA → dots; centred on the scene. */}
        <StoryRail active={active} className="absolute top-[29%] right-3 -translate-y-1/2 md:top-[36%] md:right-6" />
      </div>

      <p aria-live="polite" className="sr-only">
        {`Chapter ${active + 1} of ${CHAPTER_COUNT}: ${chapter.title.first} ${chapter.title.lead}${chapter.title.highlight}${chapter.title.tail}`}
      </p>
    </section>
  );
}
