"use client";

import { useSyncExternalStore } from "react";

/** Live `matchMedia` result. The server snapshot is `false`, so render the desktop/full-motion case first. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
