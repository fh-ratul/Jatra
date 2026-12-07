"use client";

import dynamic from "next/dynamic";
import { useMediaQuery } from "./use-media-query";
import { useReducedMotion } from "./use-reduced-motion";

// Progressive enhancement: the headline renders first; the 3D island loads in the browser only.
const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

/** The hero's 3D island. Reduced motion and phones get the same scene as a still picture. */
export function HeroVisual({ className }: { className?: string }) {
  const reducedMotion = useReducedMotion();
  const phone = useMediaQuery("(max-width: 767px)");
  return (
    <div aria-hidden="true" className={className}>
      <HeroScene still={reducedMotion || phone} />
    </div>
  );
}
