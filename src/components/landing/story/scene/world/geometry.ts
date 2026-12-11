import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Everything static in the world is built from plain geometries painted with vertex colours, then
 * merged into a handful of meshes (see static-world.tsx). These helpers keep that pipeline uniform:
 * every piece is non-indexed with position, normal and colour, nothing else.
 */

/** Which shared material a piece is drawn with. */
export type Layer = "solid" | "leaf" | "glow";
export type Piece = { layer: Layer; geo: THREE.BufferGeometry };

/** Non-indexed, position + normal + colour only, no groups. Takes ownership of `geo`. */
export function prep(geo: THREE.BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "color") g.deleteAttribute(name);
  }
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("color")) {
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 3).fill(1), 3));
  }
  g.clearGroups();
  return g;
}

const c = new THREE.Color();
const c2 = new THREE.Color();

type Shade = {
  /** Local height where the darkening starts and where it has faded out. */
  from: number;
  to: number;
  /** How dark the base gets (0..1). */
  amount: number;
};

/**
 * Paints a geometry one colour. `shade` darkens it towards the base: a baked contact shadow that
 * gives buildings and trees weight without real ambient occlusion.
 */
export function paint(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, shade?: Shade, top?: { color: THREE.ColorRepresentation; from: number; to: number }) {
  const g = prep(geo);
  const pos = g.getAttribute("position");
  const col = g.getAttribute("color") as THREE.BufferAttribute;
  c.set(color);
  if (top) c2.set(top.color);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    let r = c.r;
    let gr = c.g;
    let b = c.b;
    if (top) {
      const t = THREE.MathUtils.smoothstep(y, top.from, top.to);
      r += (c2.r - r) * t;
      gr += (c2.g - gr) * t;
      b += (c2.b - b) * t;
    }
    const k = shade ? 1 - shade.amount * (1 - THREE.MathUtils.smoothstep(y, shade.from, shade.to)) : 1;
    col.setXYZ(i, r * k, gr * k, b * k);
  }
  return g;
}

/** Paints each triangle with `pick(faceIndex, centre)`, for patchwork, tiles and stripes. */
export function paintFaces(geo: THREE.BufferGeometry, pick: (face: number, centre: THREE.Vector3) => THREE.ColorRepresentation) {
  const g = prep(geo);
  const pos = g.getAttribute("position");
  const col = g.getAttribute("color") as THREE.BufferAttribute;
  const centre = new THREE.Vector3();
  for (let f = 0; f < pos.count / 3; f++) {
    centre.set(0, 0, 0);
    for (let k = 0; k < 3; k++) centre.x += pos.getX(f * 3 + k) / 3;
    for (let k = 0; k < 3; k++) centre.y += pos.getY(f * 3 + k) / 3;
    for (let k = 0; k < 3; k++) centre.z += pos.getZ(f * 3 + k) / 3;
    c.set(pick(f, centre));
    for (let k = 0; k < 3; k++) col.setXYZ(f * 3 + k, c.r, c.g, c.b);
  }
  return g;
}

const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p = new THREE.Vector3();
const s = new THREE.Vector3();

/** Moves, turns (about y, then x and z) and scales a geometry in place. */
export function move(
  geo: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  scale: number | readonly [number, number, number] = 1,
  rotX = 0,
  rotZ = 0,
) {
  e.set(rotX, rotY, rotZ, "YXZ");
  q.setFromEuler(e);
  p.set(x, y, z);
  if (typeof scale === "number") s.setScalar(scale);
  else s.set(scale[0], scale[1], scale[2]);
  m.compose(p, q, s);
  geo.applyMatrix4(m);
  return geo;
}

/** Applies the same move to every piece. */
export function movePieces(pieces: Piece[], x: number, y: number, z: number, rotY = 0, scale: number | readonly [number, number, number] = 1) {
  for (const piece of pieces) move(piece.geo, x, y, z, rotY, scale);
  return pieces;
}

/** Merges prepared geometries into one and frees the inputs. */
export function merge(list: THREE.BufferGeometry[]) {
  if (list.length === 0) return null;
  const merged = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  return merged;
}

/** A box sitting on y = 0 (not centred), which is what buildings want. */
export function block(w: number, h: number, d: number) {
  return new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
}

/**
 * A grid surface from a function of (u, v) in 0..1, for hulls, sails and banners. Smooth normals
 * unless `flat`.
 */
export function surface(fn: (u: number, v: number, out: THREE.Vector3) => void, nu: number, nv: number) {
  const positions: number[] = [];
  const indices: number[] = [];
  const v3 = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      fn(i / nu, j / nv, v3);
      positions.push(v3.x, v3.y, v3.z);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      const b = a + 1;
      const d = a + nu + 1;
      const cc = d + 1;
      indices.push(a, d, b, b, d, cc);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** An arch-topped opening as a 2D shape path (for holes in walls), springing at `spring`. */
export function archPath(cx: number, bottom: number, width: number, spring: number, segments = 10) {
  const r = width / 2;
  const path = new THREE.Path();
  path.moveTo(cx - r, bottom);
  path.lineTo(cx + r, bottom);
  path.lineTo(cx + r, spring);
  for (let i = 1; i <= segments; i++) {
    const a = (i / segments) * Math.PI;
    path.lineTo(cx + Math.cos(a) * r, spring + Math.sin(a) * r);
  }
  path.lineTo(cx - r, bottom);
  return path;
}
