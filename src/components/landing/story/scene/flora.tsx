"use client";

import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import { useClock } from "./clock";
import { RATARGUL, colors, distanceToRoute, isClearing, rng, terrainHeight, waterDepth } from "./world-data";

export type Placement = {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  ry?: number;
  color?: string;
};

/** Many copies of one mesh in a single draw call. Placements are fixed, so matrices are set once. */
export function Instances({ items, children }: { items: Placement[]; children: ReactNode }) {
  const setRef = (mesh: THREE.InstancedMesh | null) => {
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    items.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.ry ?? 0, 0);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (p.color) mesh.setColorAt(i, color.set(p.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  if (items.length === 0) return null;
  return (
    <instancedMesh ref={setRef} args={[undefined, undefined, items.length]}>
      {children}
    </instancedMesh>
  );
}

const shade = (r: () => number, base: string, spread = 0.06) =>
  `#${new THREE.Color(base).offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * spread).getHexString()}`;

/** Free ground for planting: off the road, out of the water. */
const isFree = (x: number, z: number, road = 5, water = -2) =>
  distanceToRoute(x, z) > road && waterDepth(x, z) < water && !isClearing(x, z);

/** Tea bushes in rows across the hills of the estate (the first half of the trip). */
function useTeaRows(low: boolean) {
  return useMemo(() => {
    const r = rng(31);
    const items: Placement[] = [];
    const stepX = low ? 3 : 2.3;
    const stepZ = low ? 4 : 3.1;
    for (let z = -20; z <= 128; z += stepZ) {
      for (let x = -150; x <= 150; x += stepX) {
        const rz = z + Math.sin(x * 0.07 + z * 0.02) * 1.4;
        const h = terrainHeight(x, rz);
        if (h < 1.2 || h > 26 || !isFree(x, rz, 8)) continue;
        if (Math.sin(x * 0.031 + rz * 0.027) > 0.82) continue; // gaps between estate blocks
        items.push({ x, y: h + 0.35, z: rz, sx: 1.25 + r() * 0.2, sy: 0.75 + r() * 0.15, sz: 1.1, ry: r() * 3, color: shade(r, "#4d8f50") });
      }
    }
    return items;
  }, [low]);
}

/** Tall shade trees with flat crowns standing over the tea (a Sylhet estate's look). */
function useShadeTrees(low: boolean) {
  return useMemo(() => {
    const r = rng(41);
    const trunks: Placement[] = [];
    const crowns: Placement[] = [];
    const step = low ? 22 : 15;
    for (let z = -15; z <= 125; z += step) {
      for (let x = -140; x <= 140; x += step) {
        const px = x + (r() - 0.5) * step;
        const pz = z + (r() - 0.5) * step;
        const h = terrainHeight(px, pz);
        if (h < 1.5 || !isFree(px, pz, 9)) continue;
        const tall = 7 + r() * 3;
        trunks.push({ x: px, y: h + tall / 2, z: pz, sx: 0.28, sy: tall, sz: 0.28 });
        crowns.push({ x: px, y: h + tall, z: pz, sx: 2.8 + r(), sy: 0.6, sz: 2.5 + r() * 0.8, ry: r() * 3, color: shade(r, "#3f7a4b") });
      }
    }
    return { trunks, crowns };
  }, [low]);
}

/** Round village trees around the valley floor, the river and the lakes. */
function useRoundTrees(low: boolean) {
  return useMemo(() => {
    const r = rng(51);
    const trunks: Placement[] = [];
    const crowns: Placement[] = [];
    const count = low ? 160 : 320;
    for (let i = 0; i < count * 3 && crowns.length < count; i++) {
      const x = -170 + r() * 340;
      const z = -270 + r() * 330;
      const h = terrainHeight(x, z);
      if (!isFree(x, z, 6) || (z > -20 && h > 1.2)) continue;
      const size = 2 + r() * 1.6;
      trunks.push({ x, y: h + 1.2, z, sx: 0.32, sy: 2.4, sz: 0.32 });
      crowns.push({ x, y: h + 2.4 + size * 0.6, z, sx: size, sy: size * 0.9, sz: size, ry: r() * 3, color: shade(r, "#4a8a55", 0.1) });
    }
    return { trunks, crowns };
  }, [low]);
}

/** Palms along the river banks and by the stalls. */
function usePalms() {
  return useMemo(() => {
    const r = rng(61);
    const trunks: Placement[] = [];
    const leaves: Placement[] = [];
    for (let i = 0; i < 240 && trunks.length < 34; i++) {
      const x = -120 + r() * 220;
      const z = -120 + r() * 100;
      const water = waterDepth(x, z);
      if (water < -9 || water > -2.2 || distanceToRoute(x, z) < 4 || isClearing(x, z)) continue;
      const h = terrainHeight(x, z);
      const tall = 6 + r() * 3;
      trunks.push({ x, y: h + tall / 2, z, sx: 0.22, sy: tall, sz: 0.22 });
      for (let k = 0; k < 6; k++) {
        const angle = (k / 6) * Math.PI * 2 + r();
        leaves.push({ x: x + Math.cos(angle) * 1.4, y: h + tall - 0.3, z: z + Math.sin(angle) * 1.4, sx: 3, sy: 0.12, sz: 0.7, ry: -angle });
      }
    }
    return { trunks, leaves };
  }, []);
}

/** Ratargul: a swamp forest whose trees stand in the water. */
function useSwampTrees() {
  return useMemo(() => {
    const r = rng(71);
    const trunks: Placement[] = [];
    const crowns: Placement[] = [];
    for (let i = 0; i < 400 && crowns.length < 46; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * (RATARGUL.r - 1);
      const x = RATARGUL.x + Math.cos(a) * d;
      const z = RATARGUL.z + Math.sin(a) * d;
      if (distanceToRoute(x, z) < 4) continue;
      const tall = 5 + r() * 3;
      trunks.push({ x, y: tall / 2 - 1, z, sx: 0.35, sy: tall, sz: 0.35 });
      crowns.push({ x, y: tall - 0.5, z, sx: 2.4 + r(), sy: 1.6, sz: 2.4 + r(), ry: r() * 3, color: shade(r, "#3c6f48", 0.08) });
    }
    return { trunks, crowns };
  }, []);
}

export type House = { x: number; y: number; z: number; ry: number; roof: string };

/** Village houses with tin and terracotta roofs near the valley floor. Lanterns hang at their doors at dusk. */
export const houses: House[] = (() => {
  const r = rng(81);
  const list: House[] = [];
  for (let i = 0; i < 600 && list.length < 34; i++) {
    const x = -110 + r() * 220;
    const z = -190 + r() * 260;
    const d = distanceToRoute(x, z);
    const h = terrainHeight(x, z);
    // Houses are big: keep them well away from set pieces and out of every camera's foreground.
    if (d < 10 || d > 24 || waterDepth(x, z) > -3 || h > 2.5 || isClearing(x, z, 1.9)) continue;
    if (list.some((o) => Math.hypot(o.x - x, o.z - z) < 7)) continue;
    list.push({ x, y: h, z, ry: r() * Math.PI, roof: r() > 0.45 ? colors.tin : colors.terracotta });
  }
  return list;
})();

/** A three-sided prism with its ridge along x and its apex up: the gable roof. */
const roofGeometry = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);

function Houses() {
  const walls = houses.map((h) => ({ x: h.x, y: h.y + 1.3, z: h.z, sx: 4.4, sy: 2.6, sz: 3.4, ry: h.ry, color: "#efe4cf" }));
  const roofs = houses.map((h) => ({ x: h.x, y: h.y + 3.35, z: h.z, sx: 5, sy: 1.5, sz: 2.2, ry: h.ry, color: h.roof }));
  return (
    <>
      <Instances items={walls}>
        <boxGeometry />
        <meshLambertMaterial />
      </Instances>
      <Instances items={roofs}>
        <primitive object={roofGeometry} attach="geometry" />
        <meshLambertMaterial flatShading />
      </Instances>
    </>
  );
}

export function Flora() {
  const { low } = useClock();
  const tea = useTeaRows(low);
  const shadeTrees = useShadeTrees(low);
  const round = useRoundTrees(low);
  const palms = usePalms();
  const swamp = useSwampTrees();
  const trunks = [...shadeTrees.trunks, ...round.trunks, ...palms.trunks, ...swamp.trunks];
  return (
    <>
      <Instances items={tea}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial flatShading />
      </Instances>
      <Instances items={trunks}>
        <cylinderGeometry args={[0.6, 1, 1, 5]} />
        <meshLambertMaterial color="#6b5a44" flatShading />
      </Instances>
      <Instances items={[...shadeTrees.crowns, ...swamp.crowns]}>
        <cylinderGeometry args={[1, 0.8, 1, 7]} />
        <meshLambertMaterial flatShading />
      </Instances>
      <Instances items={round.crowns}>
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial flatShading />
      </Instances>
      <Instances items={palms.leaves}>
        <boxGeometry />
        <meshLambertMaterial color="#3f7d4a" flatShading />
      </Instances>
      <Houses />
    </>
  );
}
