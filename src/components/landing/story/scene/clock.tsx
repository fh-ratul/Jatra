"use client";

import { createContext, useContext, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CHAPTER_COUNT, storyPosition, type ProgressCell } from "../timeline";
import { moods, type Mood } from "./world/layout";

type ColorKey = { [K in keyof Mood]: Mood[K] extends string ? K : never }[keyof Mood];
type NumberKey = { [K in keyof Mood]: Mood[K] extends number ? K : never }[keyof Mood];

const colorKeys = ["skyTop", "skyHorizon", "sun", "fog", "hemiSky", "hemiGround", "light", "cloud", "water"] as const satisfies readonly ColorKey[];
const numberKeys = ["sunSize", "rays", "fogNear", "fogFar", "hemi", "lightIntensity", "rain", "dusk"] as const satisfies readonly NumberKey[];

export type LiveMood = Record<(typeof colorKeys)[number], THREE.Color> &
  Record<(typeof numberKeys)[number], number> & { sunDir: THREE.Vector3 };

/**
 * Mutable state the whole scene reads each frame (never React state, so scrolling re-renders nothing).
 * `t` is the story position: 2.5 means halfway between chapter 3 and chapter 4.
 */
export type StoryClock = {
  t: number;
  /** Seconds of ambient animation; frozen when reduced motion is on. */
  time: number;
  reduced: boolean;
  /** Phones and small screens: fewer trees and houses, coarser ground, smaller shadow map. */
  low: boolean;
  mood: LiveMood;
};

function createMood(): LiveMood {
  const live = { sunDir: new THREE.Vector3() } as LiveMood;
  for (const key of colorKeys) live[key] = new THREE.Color();
  for (const key of numberKeys) live[key] = 0;
  return live;
}

const a = new THREE.Color();
const b = new THREE.Color();
const da = new THREE.Vector3();
const db = new THREE.Vector3();

/** Blends the two moods around `t` into `out`. */
function blendMood(t: number, out: LiveMood) {
  const i = Math.min(Math.floor(t), moods.length - 2);
  const f = THREE.MathUtils.clamp(t - i, 0, 1);
  const from = moods[i];
  const to = moods[i + 1];
  for (const key of colorKeys) out[key].copy(a.set(from[key])).lerp(b.set(to[key]), f);
  for (const key of numberKeys) out[key] = THREE.MathUtils.lerp(from[key], to[key], f);
  out.sunDir.copy(da.set(...from.sunDir).normalize()).lerp(db.set(...to.sunDir).normalize(), f).normalize();
}

export function createClock(reduced: boolean, low: boolean): StoryClock {
  const clock: StoryClock = { t: 0, time: 0, reduced, low, mood: createMood() };
  blendMood(0, clock.mood);
  return clock;
}

const ClockContext = createContext<StoryClock | null>(null);

export function ClockProvider({ clock, children }: { clock: StoryClock; children: ReactNode }) {
  return <ClockContext value={clock}>{children}</ClockContext>;
}

export function useClock() {
  const clock = useContext(ClockContext);
  if (!clock) throw new Error("useClock outside ClockProvider");
  return clock;
}

/** Reads scroll progress before anything else draws and moves the clock towards it. */
export function ClockDriver({ progress }: { progress: RefObject<ProgressCell> }) {
  const clock = useClock();
  useFrame((_, delta) => {
    const { from, travel, chapter } = storyPosition(progress.current.value);
    const dt = Math.min(delta, 0.1);
    if (clock.reduced) {
      clock.t = chapter;
    } else {
      clock.t = THREE.MathUtils.damp(clock.t, from + travel, 3.2, dt);
      clock.time += dt;
    }
    clock.t = THREE.MathUtils.clamp(clock.t, 0, CHAPTER_COUNT - 1);
    blendMood(clock.t, clock.mood);
  }, -2);
  return null;
}

/** 0..1 for how far `t` is into the window [start, end], eased. */
export function windowIn(t: number, start: number, end: number) {
  return THREE.MathUtils.smoothstep(t, start, end);
}
