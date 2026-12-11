"use client";

import { useEffect, useMemo, useRef } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import type { Materials } from "./static-world";
import { merge } from "./world/geometry";
import type { World } from "./world/populate";
import { train } from "./world/vehicles";

/**
 * The hill train crossing the viaduct, tunnel to tunnel, northbound. It stops in the middle of the
 * span while chapter 2 holds, so it is there to be seen, then carries on.
 */
export function Train({ railway, materials }: { railway: World["railway"]; materials: Materials }) {
  const clock = useClock();
  const { solid, glow, length } = useMemo(() => {
    const built = train();
    return {
      solid: merge(built.pieces.filter((p) => p.layer !== "glow").map((p) => p.geo)),
      glow: merge(built.pieces.filter((p) => p.layer === "glow").map((p) => p.geo)),
      length: built.length,
    };
  }, []);
  useEffect(
    () => () => {
      solid?.dispose();
      glow?.dispose();
    },
    [solid, glow],
  );
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const group = ref.current;
    if (!group) return;
    const middle = (railway.z0 + railway.z1) / 2 - length / 2;
    // Story position drives it near chapter 2; elsewhere it loops on its own.
    const near = 1 - Math.min(1, Math.abs(clock.t - 1) * 1.6);
    const span = railway.z1 - railway.z0 + length + 20;
    const loop = railway.z1 + 10 - ((clock.time * 5) % span);
    const story = middle - (clock.t - 1) * 60;
    const z = near > 0 ? story * near + loop * (1 - near) : loop;
    group.position.set(railway.x, railway.y, z);
    group.visible = z < railway.z1 + 4 && z + length > railway.z0 - 4;
  });
  return (
    <group ref={ref}>
      {solid && <mesh geometry={solid} material={materials.solid} />}
      {glow && <mesh geometry={glow} material={materials.glow} />}
    </group>
  );
}
