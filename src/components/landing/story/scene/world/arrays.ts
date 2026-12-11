import * as THREE from "three";
import type { Layer } from "./geometry";

/** The world as plain typed arrays: what the build worker sends to the main thread. */

export type Arrays = {
  attributes: Record<string, { array: Float32Array; size: number }>;
  index?: Uint32Array;
};

export type MeshLayer = Layer | "bobSolid" | "bobLeaf";

export type WorldData = {
  meshes: { key: string; layer: MeshLayer; arrays: Arrays }[];
  terrain: Arrays;
  river: Arrays;
  creek: Arrays;
  train: { solid: Arrays; glow: Arrays; length: number };
  railway: { x: number; y: number; z0: number; z1: number };
  anchors: [number, number, number][];
};

export function toArrays(geo: THREE.BufferGeometry): Arrays {
  const attributes: Arrays["attributes"] = {};
  for (const [name, attr] of Object.entries(geo.attributes)) {
    attributes[name] = { array: attr.array as Float32Array, size: attr.itemSize };
  }
  const index = geo.index ? Uint32Array.from(geo.index.array) : undefined;
  return { attributes, index };
}

/** Rebuilds a geometry on the main thread around arrays that came from the worker. */
export function toGeometry(arrays: Arrays) {
  const geo = new THREE.BufferGeometry();
  for (const [name, { array, size }] of Object.entries(arrays.attributes)) geo.setAttribute(name, new THREE.BufferAttribute(array, size));
  if (arrays.index) geo.setIndex(new THREE.BufferAttribute(arrays.index, 1));
  geo.computeBoundingSphere();
  return geo;
}

/** Every buffer inside, for postMessage's transfer list. */
export function transferables(data: WorldData) {
  const out: ArrayBuffer[] = [];
  const add = (a: Arrays) => {
    for (const { array } of Object.values(a.attributes)) out.push(array.buffer as ArrayBuffer);
    if (a.index) out.push(a.index.buffer as ArrayBuffer);
  };
  data.meshes.forEach((m) => add(m.arrays));
  [data.terrain, data.river, data.creek, data.train.solid, data.train.glow].forEach(add);
  return out;
}
