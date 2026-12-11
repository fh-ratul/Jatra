import { story } from "@/content/site";

export const CHAPTER_COUNT = story.chapters.length;

/** Scroll height of the story section, per chapter, in svh. */
export const SVH_PER_CHAPTER = 120;

/** Share of each step between two chapters spent holding still at the start, then travelling. */
const HOLD_START = 0.3;
const TRAVEL_END = 0.9;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export type StoryPosition = {
  /** Chapter the camera is leaving (0-based). */
  from: number;
  /** 0 while holding at `from`, eased to 1 on arrival at `from + 1`. */
  travel: number;
  /** Chapter whose text is shown: switches halfway through the flight. */
  chapter: number;
};

/**
 * Maps scroll progress (0..1 over the whole section) to camera stops. Each chapter gets a hold so its
 * text can be read; the camera only moves in the middle of each step. The first and last chapters
 * also hold at the very top and bottom of the section.
 */
export function storyPosition(progress: number): StoryPosition {
  const steps = CHAPTER_COUNT - 1;
  const s = clamp(progress * CHAPTER_COUNT - 0.5, 0, steps);
  const from = Math.min(Math.floor(s), steps - 1);
  const travel = smoothstep(HOLD_START, TRAVEL_END, s - from);
  return { from, travel, chapter: travel > 0.5 ? from + 1 : from };
}

/** Where a chapter's anchor sits, as a share of the section's height (for in-page links). */
export function chapterAnchor(index: number) {
  if (index === 0) return 0;
  const progress = (index + 0.6) / CHAPTER_COUNT;
  const sectionVh = CHAPTER_COUNT * SVH_PER_CHAPTER;
  return (progress * (sectionVh - 100)) / sectionVh;
}

/** A mutable progress cell shared between the scroll trigger and the 3D scene without re-rendering. */
export type ProgressCell = { value: number };
