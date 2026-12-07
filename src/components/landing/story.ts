/**
 * Shared between the scroll timeline (HTML) and the 3D scene. GSAP writes `progress` on scroll;
 * the scene reads it every frame. Kept in a mutable object rather than React state so scrolling
 * never re-renders React (only the active step index does, three times per pass).
 */
export type Story = {
  progress: number;
  invalidate: (() => void) | null;
};

/** Where each beat sits on the 0–1 scroll progress of the pinned section. */
export const BEATS = {
  rain: [0.08, 0.3],
  detour: [0.36, 0.6],
  move: [0.66, 0.9],
} as const;

export function stepAt(progress: number): number {
  if (progress < 0.34) return 0;
  if (progress < 0.64) return 1;
  return 2;
}

/** 0 before `range[0]`, 1 after `range[1]`, eased in between. */
export function beat(progress: number, [from, to]: readonly [number, number]): number {
  const t = Math.min(1, Math.max(0, (progress - from) / (to - from)));
  return t * t * (3 - 2 * t);
}
