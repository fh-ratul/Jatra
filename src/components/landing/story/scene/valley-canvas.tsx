"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import type { ProgressCell } from "../timeline";
import { Atmosphere } from "./atmosphere";
import { CameraRig } from "./camera-rig";
import { CardProjector, SceneCards } from "./cards";
import { ClockDriver, ClockProvider, createClock } from "./clock";
import { Train } from "./moving";
import { AdaptiveQuality } from "./quality";
import { StaticWorld, createMaterials } from "./static-world";
import { Ground, Water } from "./terrain";
import { populate } from "./world/populate";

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

/** The river country: loaded on the client only (see Story), never during server rendering. */
export default function ValleyCanvas({ progress, reduced, low, paused, onReady }: ValleyCanvasProps) {
  const clock = useMemo(() => createClock(reduced, low), [reduced, low]);
  const world = useMemo(() => populate(low), [low]);
  const materials = useMemo(() => createMaterials(), []);
  useEffect(
    () => () => {
      for (const m of [materials.solid, materials.leaf, materials.glow, materials.bobSolid, materials.bobLeaf]) m.dispose();
    },
    [materials],
  );
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  }, [onReady]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Built once per clock: re-rendering the canvas (pausing, the poster fading) must not rebuild the world.
  const scene = useMemo(
    () => (
      <ClockProvider clock={clock}>
        <ClockDriver progress={progress} />
        <CameraRig />
        <Atmosphere low={low} />
        <Ground low={low} />
        <Water />
        <StaticWorld world={world} materials={materials} />
        <Train railway={world.railway} materials={materials} />
        <CardProjector refs={cardRefs} anchors={world.anchors} />
        <AdaptiveQuality low={low} />
        <FirstFrame onReady={ready} />
      </ClockProvider>
    ),
    [clock, progress, low, world, materials],
  );
  return (
    <>
      <Canvas
        flat
        shadows="percentage"
        dpr={1}
        gl={{ antialias: !low, powerPreference: "high-performance", stencil: false }}
        camera={{ fov: 40, near: 0.5, far: 2000, position: [17, 3.6, 100] }}
        frameloop={paused ? "never" : "always"}
        onCreated={({ gl }) => {
          gl.shadowMap.type = THREE.PCFShadowMap;
        }}
        aria-hidden="true"
      >
        {scene}
      </Canvas>
      <SceneCards refs={cardRefs} />
    </>
  );
}
