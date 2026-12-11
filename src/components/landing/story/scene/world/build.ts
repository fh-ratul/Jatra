import * as THREE from "three";
import { toArrays, type Arrays, type WorldData } from "./arrays";
import { merge, type Layer } from "./geometry";
import { TERRAIN, TOWN, WATER_Y, creek, ground, groundHeight, noise, river, townMask } from "./layout";
import { populate } from "./populate";
import { train } from "./vehicles";

/*
 * Builds every geometry in the world as plain typed arrays. It runs in a Web Worker (see
 * world.worker.ts) so the page never stalls while the world is made, then the arrays are handed to
 * the main thread without copying.
 */

/* ─── Static meshes ────────────────────────────────────────────────────────── */

/** Size of a culling tile, in world units. Each tile is one draw call per material. */
const TILE = 100;

function meshes(world: ReturnType<typeof populate>): WorldData["meshes"] {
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
  const out: WorldData["meshes"] = [];
  for (const [key, tile] of tiles) {
    for (const layer of ["solid", "leaf", "glow"] as const) {
      const geo = merge(tile[layer]);
      if (geo) out.push({ key: `${key}:${layer}`, layer, arrays: toArrays(geo) });
    }
  }
  // Floating things carry their bob pivot, phase and size on every vertex.
  const bob: Record<"bobSolid" | "bobLeaf", THREE.BufferGeometry[]> = { bobSolid: [], bobLeaf: [] };
  for (const thing of world.floating) {
    for (const piece of thing.pieces) {
      if (piece.layer === "glow") continue;
      const count = piece.geo.getAttribute("position").count;
      const data = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) data.set([thing.x, thing.z, thing.phase, thing.amp], i * 4);
      piece.geo.setAttribute("aBob", new THREE.BufferAttribute(data, 4));
      bob[piece.layer === "leaf" ? "bobLeaf" : "bobSolid"].push(piece.geo);
    }
  }
  for (const layer of ["bobSolid", "bobLeaf"] as const) {
    const geo = merge(bob[layer]);
    if (geo) out.push({ key: layer, layer, arrays: toArrays(geo) });
  }
  return out;
}

/* ─── Terrain ──────────────────────────────────────────────────────────────── */

const tones = {
  grass: new THREE.Color("#a8c66a"),
  grass2: new THREE.Color("#93b95b"),
  hill: new THREE.Color("#7fac57"),
  high: new THREE.Color("#6f9e50"),
  far: new THREE.Color("#a3b9a3"),
  peak: new THREE.Color("#cdd6c3"),
  bank: new THREE.Color("#ddc99c"),
  bed: new THREE.Color("#5d9a8a"),
  town: new THREE.Color("#d7cda9"),
};

/**
 * Grid lines from `min` to `max`: `step` apart inside [innerMin, innerMax] where the story happens,
 * widening steadily towards the edges. A tensor grid of these has no cracks between densities.
 */
function lines(min: number, max: number, innerMin: number, innerMax: number, step: number) {
  const out = [innerMin];
  for (let v = innerMin + step; v < innerMax; v += step) out.push(v);
  out.push(innerMax);
  for (let v = innerMax, s = step; v < max; ) {
    s = Math.min(s * 1.12, step * 5);
    v = Math.min(max, v + s);
    out.push(v);
  }
  for (let v = innerMin, s = step; v > min; ) {
    s = Math.min(s * 1.12, step * 5);
    v = Math.max(min, v - s);
    out.unshift(v);
  }
  return out;
}

function terrain(step: number): Arrays {
  const xs = lines(TERRAIN.minX, TERRAIN.maxX, -175, 165, step);
  const zs = lines(TERRAIN.minZ, TERRAIN.maxZ, -205, 150, step);
  const count = xs.length * zs.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const masks = new Float32Array(count * 2);
  const c = new THREE.Color();
  zs.forEach((z, j) =>
    xs.forEach((x, i) => {
      const k = j * xs.length + i;
      const g = ground(x, z);
      positions.set([x, g.height, z], k * 3);
      const n = noise(x * 0.05, z * 0.05) * 0.5 + 0.5;
      c.copy(tones.grass).lerp(tones.grass2, n);
      c.lerp(tones.hill, THREE.MathUtils.smoothstep(g.height, 3, 10));
      c.lerp(tones.high, THREE.MathUtils.smoothstep(g.height, 14, 30) * 0.7);
      c.lerp(tones.town, townMask(x, z, 4) * 0.75 * (g.height > TOWN.y - 0.5 ? 1 : 0));
      c.lerp(tones.far, g.far);
      c.lerp(tones.peak, g.far * THREE.MathUtils.smoothstep(g.height, 70, 110));
      c.lerp(tones.bank, g.bank);
      c.lerp(tones.bed, THREE.MathUtils.smoothstep(-g.height, -WATER_Y + 0.2, 1.6));
      colors.set([c.r, c.g, c.b], k * 3);
      masks.set([g.tea, g.field * (1 - g.bank)], k * 2);
    }),
  );
  const index = new Uint32Array((xs.length - 1) * (zs.length - 1) * 6);
  let n = 0;
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const a = j * xs.length + i;
      const b = a + xs.length;
      index.set([a, b, a + 1, a + 1, b, b + 1], n);
      n += 6;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeVertexNormals();
  return {
    attributes: {
      position: { array: positions, size: 3 },
      normal: { array: geo.getAttribute("normal").array as Float32Array, size: 3 },
      color: { array: colors, size: 3 },
      aMask: { array: masks, size: 2 },
    },
    index,
  };
}

/* ─── Water ────────────────────────────────────────────────────────────────── */

/** A ribbon of water along a path, a little wider than its banks; `uv.x` is metres downstream. */
function ribbon(path: typeof river, margin: number, across: number): Arrays {
  const positions: number[] = [];
  const uvs: number[] = [];
  const depths: number[] = [];
  const indices: number[] = [];
  const { points, lengths } = path;
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const tx = b.x - a.x;
    const tz = b.z - a.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = tz / len;
    const nz = -tx / len;
    const hw = path.halfWidth(i / (points.length - 1)) + margin;
    for (let j = 0; j <= across; j++) {
      const s = (j / across) * 2 - 1;
      const x = points[i].x + nx * hw * s;
      const z = points[i].z + nz * hw * s;
      positions.push(x, WATER_Y, z);
      uvs.push(lengths[i], j / across);
      depths.push(Math.max(0, WATER_Y - groundHeight(x, z)));
    }
  }
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j;
      const b = a + across + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return {
    attributes: {
      position: { array: new Float32Array(positions), size: 3 },
      uv: { array: new Float32Array(uvs), size: 2 },
      aDepth: { array: new Float32Array(depths), size: 1 },
    },
    index: new Uint32Array(indices),
  };
}

/* ─── All of it ────────────────────────────────────────────────────────────── */

export function buildWorld(low: boolean): WorldData {
  const world = populate(low);
  const built = train();
  const trainSolid = merge(built.pieces.filter((p) => p.layer !== "glow").map((p) => p.geo));
  const trainGlow = merge(built.pieces.filter((p) => p.layer === "glow").map((p) => p.geo));
  if (!trainSolid || !trainGlow) throw new Error("train has no geometry");
  return {
    meshes: meshes(world),
    terrain: terrain(low ? 4.4 : 2.9),
    river: ribbon(river, 4, 10),
    creek: ribbon(creek, 2.5, 3),
    train: { solid: toArrays(trainSolid), glow: toArrays(trainGlow), length: built.length },
    railway: world.railway,
    anchors: world.anchors.map((v) => [v.x, v.y, v.z]),
  };
}
