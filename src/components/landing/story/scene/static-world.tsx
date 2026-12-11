"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import { toGeometry, type WorldData } from "./world/arrays";
import { palette } from "./world/layout";

export type Materials = {
  solid: THREE.MeshLambertMaterial;
  leaf: THREE.MeshLambertMaterial;
  glow: THREE.MeshBasicMaterial;
  bobSolid: THREE.MeshLambertMaterial;
  bobLeaf: THREE.MeshLambertMaterial;
  time: { value: number };
};

/** Floating things bob and roll on the water in the vertex shader, so boats cost no CPU per frame. */
function withBob(material: THREE.MeshLambertMaterial, time: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aBob;\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float bobT = uTime * 1.15 + aBob.z;
        transformed.y += sin(bobT) * aBob.w
          + (transformed.x - aBob.x) * sin(bobT * 0.83 + 1.3) * aBob.w * 0.1
          + (transformed.z - aBob.y) * cos(bobT * 0.71) * aBob.w * 0.03;`,
      );
  };
  material.customProgramCacheKey = () => "bob";
  return material;
}

export function createMaterials(): Materials {
  const time = { value: 0 };
  return {
    solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
    leaf: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ color: palette.window }),
    bobSolid: withBob(new THREE.MeshLambertMaterial({ vertexColors: true }), time),
    bobLeaf: withBob(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), time),
    time,
  };
}

/** Everything that never moves, plus the boats: a few dozen draw calls in all. */
export function StaticWorld({ meshes: data, materials }: { meshes: WorldData["meshes"]; materials: Materials }) {
  const clock = useClock();
  const meshes = useMemo(() => data.map(({ key, layer, arrays }) => ({ key, layer, geometry: toGeometry(arrays) })), [data]);
  useEffect(() => () => meshes.forEach((m) => m.geometry.dispose()), [meshes]);
  const day = useMemo(() => new THREE.Color(palette.window), []);
  const lit = useMemo(() => new THREE.Color("#ffcf7e"), []);
  useFrame(() => {
    materials.time.value = clock.time;
    materials.glow.color.copy(day).lerp(lit, clock.mood.dusk);
  });
  return (
    <>
      {meshes.map(({ key, layer, geometry }) => (
        <mesh
          key={key}
          geometry={geometry}
          material={materials[layer]}
          castShadow={layer === "solid" || layer === "leaf"}
          receiveShadow={layer !== "glow"}
        />
      ))}
    </>
  );
}
