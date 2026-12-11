"use client";

import { useEffect, useState } from "react";
import type { WorldData } from "./world/arrays";

/**
 * The world's geometry, built in a Web Worker so scrolling never stalls while it is made (it takes
 * a second or more on a phone). Without workers it is built on the main thread after a yield.
 */
export function useWorld(low: boolean) {
  const [world, setWorld] = useState<{ low: boolean; data: WorldData } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const done = (data: WorldData) => {
      if (!cancelled) setWorld({ low, data });
    };
    const fallback = () => {
      void import("./world/build").then(({ buildWorld }) => {
        if (!cancelled) done(buildWorld(low));
      });
    };
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL("./world.worker.ts", import.meta.url), { type: "module" });
    } catch {
      fallback();
      return () => {
        cancelled = true;
      };
    }
    worker.onmessage = (event: MessageEvent<WorldData>) => done(event.data);
    worker.onerror = (event) => {
      event.preventDefault();
      fallback();
    };
    worker.postMessage({ low });
    return () => {
      cancelled = true;
      worker?.terminate();
    };
  }, [low]);
  return world?.low === low ? world.data : null;
}
