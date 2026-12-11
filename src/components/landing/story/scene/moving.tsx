"use client";

import { useEffect, useMemo, useRef } from "react";
import type * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import type { Materials } from "./static-world";
import { toGeometry, type WorldData } from "./world/arrays";

/**
 * The hill train crossing the viaduct, tunnel to tunnel, northbound. It stops in the middle of the
 * span while chapter 2 holds, so it is there to be seen, then carries on.
 */
export function Train({ railway, train, materials }: { railway: WorldData["railway"]; train: WorldData["train"]; materials: Materials }) {
  const clock = useClock();
  const { length } = train;
  const solid = useMemo(() => toGeometry(train.solid), [train]);
  const glow = useMemo(() => toGeometry(train.glow), [train]);
  useEffect(
    () => () => {
      solid.dispose();
      glow.dispose();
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
      <mesh geometry={solid} material={materials.solid} />
      <mesh geometry={glow} material={materials.glow} />
    </group>
  );
}
