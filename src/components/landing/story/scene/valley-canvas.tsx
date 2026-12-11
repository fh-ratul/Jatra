"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ProgressCell } from "../timeline";
import { Atmosphere } from "./atmosphere";
import { CameraRig } from "./camera-rig";
import { CardProjector, SceneCards } from "./cards";
import { ClockDriver, ClockProvider, createClock } from "./clock";
import { Train } from "./moving";
import { AdaptiveQuality } from "./quality";
import { StaticWorld, createMaterials } from "./static-world";
import { Ground, Water } from "./terrain";
import { useWorld } from "./use-world";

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

/**
 * Compiles every shader in parallel (KHR_parallel_shader_compile) before the first frame, which
 * would otherwise block the main thread while the GPU driver compiles them one by one.
 */
function Precompile({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let live = true;
    gl.compileAsync(scene, camera).then(
      () => live && onDone(),
      () => live && onDone(),
    );
    return () => {
      live = false;
    };
  }, [gl, scene, camera, onDone]);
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
  const world = useWorld(low);
  const anchors = useMemo(() => world?.anchors.map(([x, y, z]) => new THREE.Vector3(x, y, z)) ?? [], [world]);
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
  const [compiled, setCompiled] = useState(false);
  const markCompiled = useMemo(() => () => setCompiled(true), []);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  // Built once per clock: re-rendering the canvas (pausing, the poster fading) must not rebuild the world.
  const scene = useMemo(
    () => (
      <ClockProvider clock={clock}>
        <ClockDriver progress={progress} />
        <CameraRig />
        <Atmosphere low={low} />
        {world && (
          <>
            <Ground arrays={world.terrain} />
            <Water river={world.river} creek={world.creek} />
            <StaticWorld meshes={world.meshes} materials={materials} />
            <Train railway={world.railway} train={world.train} materials={materials} />
            <CardProjector refs={cardRefs} anchors={anchors} />
            <AdaptiveQuality low={low} />
            <FirstFrame onReady={ready} />
            <Precompile onDone={markCompiled} />
          </>
        )}
      </ClockProvider>
    ),
    [clock, progress, low, world, anchors, materials, markCompiled],
  );
  return (
    <>
      <Canvas
        flat
        shadows="percentage"
        dpr={1}
        gl={{ antialias: !low, powerPreference: "high-performance", stencil: false }}
        camera={{ fov: 40, near: 0.5, far: 2000, position: [17, 3.6, 100] }}
        frameloop={paused || !compiled ? "never" : "always"}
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
