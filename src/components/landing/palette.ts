"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";

/** Scene colours read from the design tokens, so the 3D layers follow light/dark theme. */
export type Palette = { background: string; foreground: string; raised: string; accent: string; marigold: string; card: string };

function readPalette(): Palette {
  // The scenes only live on the landing page, whose root forces the dark theme with its own `dark` class.
  const scope = document.querySelector<HTMLElement>(".landing") ?? document.documentElement;
  const css = getComputedStyle(scope);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const dark = scope.closest(".dark") !== null;
  return {
    background: v("--background", "#f7f4ee"),
    foreground: v("--foreground", "#1f1b16"),
    raised: v("--raised", "#efe9df"),
    card: v("--card", "#fffdf9"),
    accent: v("--accent", "#2f6b4f"),
    // Marigold is the "affected" colour (same as the step dots on the landing page).
    marigold: dark ? "#f0c873" : "#e0b155",
  };
}

export function usePalette(): Palette {
  const [palette, setPalette] = useState<Palette>(readPalette);
  useEffect(() => {
    const observer = new MutationObserver(() => setPalette(readPalette()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => observer.disconnect();
  }, []);
  return palette;
}

export const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
