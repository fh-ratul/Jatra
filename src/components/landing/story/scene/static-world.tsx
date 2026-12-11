"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import { merge, type Layer } from "./world/geometry";
import { palette } from "./world/layout";
import type { World } from "./world/populate";

/** Size of a culling tile, in world units. Each tile is one draw call per material. */
const TILE = 100;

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

type Built = { key: string; layer: Layer | "bobSolid" | "bobLeaf"; geometry: THREE.BufferGeometry };

/** Merges everything static into tiles and everything floating into two bobbing meshes. */
function build(world: World): Built[] {
  const tiles = new Map<string, Record<Layer, THREE.BufferGeometry[]>>();
  for (const piece of world.placed) {
    const key = piece.layer === "glow" ? "glow" : `${Math.floor(piece.x / TILE)},${Math.floor(piece.z / TILE)}`;
    let tile = tiles.get(key);
    if (!tile) {
      tile = { solid: [], leaf: [], glow: [] };
      tiles.set(key, tile);
    }
    tile[piece.layer].push(piece.geo);
  }
  const out: Built[] = [];
  for (const [key, tile] of tiles) {
    for (const layer of ["solid", "leaf", "glow"] as const) {
      const geometry = merge(tile[layer]);
      if (geometry) out.push({ key: `${key}:${layer}`, layer, geometry });
    }
  }
  const bob: Record<"bobSolid" | "bobLeaf", THREE.BufferGeometry[]> = { bobSolid: [], bobLeaf: [] };
  const floatGlow: THREE.BufferGeometry[] = [];
  for (const thing of world.floating) {
    for (const piece of thing.pieces) {
      const count = piece.geo.getAttribute("position").count;
      const data = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) data.set([thing.x, thing.z, thing.phase, thing.amp], i * 4);
      piece.geo.setAttribute("aBob", new THREE.BufferAttribute(data, 4));
      if (piece.layer === "glow") floatGlow.push(piece.geo);
      else bob[piece.layer === "leaf" ? "bobLeaf" : "bobSolid"].push(piece.geo);
    }
  }
  for (const layer of ["bobSolid", "bobLeaf"] as const) {
    const geometry = merge(bob[layer]);
    if (geometry) out.push({ key: layer, layer, geometry });
  }
  for (const g of floatGlow) g.dispose();
  return out;
}

/** Everything that never moves, plus the boats: a few dozen draw calls in all. */
export function StaticWorld({ world, materials }: { world: World; materials: Materials }) {
  const clock = useClock();
  const meshes = useMemo(() => build(world), [world]);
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
