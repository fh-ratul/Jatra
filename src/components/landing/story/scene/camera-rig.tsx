"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import { cameraPath } from "./world-data";

const toVectors = (list: readonly (readonly number[])[]) => list.map(([x, y, z]) => new THREE.Vector3(x, y, z));

/** Index along the camera path (fractional) for a story position `t`. */
function pathIndex(t: number) {
  const stops = cameraPath.chapterPoint;
  const i = Math.min(Math.floor(t), stops.length - 2);
  const f = THREE.MathUtils.clamp(t - i, 0, 1);
  return THREE.MathUtils.lerp(stops[i], stops[i + 1], f);
}

/**
 * Flies the camera along one curve for its position and another for where it looks. Both curves pass
 * through every chapter's stop, so holding on a chapter means sitting exactly on its framing.
 */
export function CameraRig() {
  const clock = useClock();
  const { positions, targets } = useMemo(
    () => ({
      positions: new THREE.CatmullRomCurve3(toVectors(cameraPath.positions), false, "centripetal"),
      targets: new THREE.CatmullRomCurve3(toVectors(cameraPath.targets), false, "centripetal"),
    }),
    [],
  );
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    const u = pathIndex(clock.t) / (cameraPath.positions.length - 1);
    positions.getPoint(u, camera.position);
    targets.getPoint(u, target);
    if (!clock.reduced) {
      // A slow breath so a held shot never looks frozen.
      camera.position.y += Math.sin(clock.time * 0.35) * 0.18;
      target.x += Math.sin(clock.time * 0.21) * 0.25;
    }
    camera.lookAt(target);
  }, -1);
  return null;
}
