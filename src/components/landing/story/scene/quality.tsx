"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

/** Resolution steps, as a multiple of CSS pixels. The device's own ratio caps the top one. */
const STEPS = { high: [0.85, 1, 1.25, 1.5, 1.75], low: [0.75, 1, 1.25, 1.5] } as const;
/** Frames per sample: about three quarters of a second at 60 fps. */
const WINDOW = 45;
const SLOW = 1 / 50;
const FAST = 1 / 58;

/**
 * Keeps the scene smooth on whatever it runs on: it measures real frame times and steps the render
 * resolution down when frames run slow, and back up (at most twice) when there is room. In
 * development it also exposes renderer stats on `window.__jatraScene` for budget checks.
 */
export function AdaptiveQuality({ low }: { low: boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const steps = low ? STEPS.low : STEPS.high;
  const state = useRef({ level: -1, frames: 0, total: 0, ups: 0 });

  useEffect(() => {
    const cap = window.devicePixelRatio || 1;
    let level = steps.length - 1;
    while (level > 0 && steps[level] > cap) level--;
    state.current.level = level;
    setDpr(steps[level]);
  }, [steps, setDpr]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const target = window as unknown as { __jatraScene?: unknown };
    target.__jatraScene = { info: gl.info, scene, dpr: () => gl.getPixelRatio(), level: () => state.current.level };
    return () => {
      delete target.__jatraScene;
    };
  }, [gl, scene]);

  useFrame((_, delta) => {
    const s = state.current;
    if (s.level < 0 || delta > 0.25) return;
    s.frames++;
    s.total += delta;
    if (s.frames < WINDOW) return;
    const average = s.total / s.frames;
    s.frames = 0;
    s.total = 0;
    if (average > SLOW && s.level > 0) {
      s.level--;
      setDpr(steps[s.level]);
    } else if (average < FAST && s.ups < 2 && s.level < steps.length - 1 && steps[s.level + 1] <= (window.devicePixelRatio || 1)) {
      s.level++;
      s.ups++;
      setDpr(steps[s.level]);
    }
  });
  return null;
}
