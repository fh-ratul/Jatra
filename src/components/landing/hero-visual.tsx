"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "./use-reduced-motion";

// Progressive enhancement: the headline renders first; the 3D island loads in the browser only.
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

/** The hero's 3D island. Reduced motion gets the same scene as a still picture. */
export function HeroVisual({ className }: { className?: string }) {
  const reducedMotion = useReducedMotion();
  return (
    <div aria-hidden="true" className={className}>
      <HeroScene still={reducedMotion} />
    </div>
  );
}
