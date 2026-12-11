"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { ProgressCell } from "../timeline";
import { Atmosphere } from "./atmosphere";
import { CameraRig } from "./camera-rig";
import { ClockDriver, ClockProvider, createClock } from "./clock";
import { Flora } from "./flora";
import { SetPieces } from "./set-pieces";
import { Terrain } from "./terrain";

/** Tells the page once the first frame is on screen, so the poster can fade out. */
function FirstFrame({ onReady }: { onReady: RefObject<() => void> }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => onReady.current());
  });
  return null;
}

type ValleyCanvasProps = {
  progress: RefObject<ProgressCell>;
  reduced: boolean;
  low: boolean;
  /** Off screen: stop rendering entirely. */
  paused: boolean;
  onReady: () => void;
};

/** The Sylhet valley: loaded on the client only (see Story), never during server rendering. */
export default function ValleyCanvas({ progress, reduced, low, paused, onReady }: ValleyCanvasProps) {
  const clock = useMemo(() => createClock(reduced, low), [reduced, low]);
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  }, [onReady]);
  // Built once per clock: re-rendering the canvas (pausing, the poster fading) must not rebuild the
  // world or its text textures.
  const world = useMemo(
    () => (
      <ClockProvider clock={clock}>
        <ClockDriver progress={progress} />
        <CameraRig />
        <Atmosphere />
        <Terrain />
        <Flora />
        <SetPieces />
        <FirstFrame onReady={ready} />
      </ClockProvider>
    ),
    [clock, progress],
  );
  return (
    <Canvas
      flat
      dpr={low ? 1 : [1, 1.5]}
      gl={{ antialias: !low, powerPreference: "high-performance" }}
      camera={{ fov: low ? 50 : 40, near: 0.5, far: 1400, position: [0, 26, 152] }}
      frameloop={paused ? "never" : "always"}
      aria-hidden="true"
    >
      {world}
    </Canvas>
  );
}
