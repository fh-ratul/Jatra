"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so pinned ScrollTrigger sections stay in step.
 * Landing page only: it is destroyed when the visitor navigates into the app.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    // Fonts swap in after first paint and shift layout; re-measure every trigger once they land.
    void document.fonts.ready.then(() => ScrollTrigger.refresh());

    // Touch screens keep native momentum scrolling (better feel, no per-frame loop on phones).
    if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
    // `anchors`: in-page links (navbar, footer) glide instead of jumping.
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);

  return children;
}
