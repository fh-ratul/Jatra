import * as THREE from "three";
import { block, move, paint, paintFaces, prep, surface, type Piece } from "./geometry";
import { palette } from "./layout";
import { friendColours, person, skinTones } from "./nature";

/* ─── Boats ────────────────────────────────────────────────────────────────── */

type HullSpec = {
  length: number;
  beam: number;
  depth: number;
  /** How far the bow and stern sweep up above the middle. */
  sheer: number;
  /** Painted bands under the gunwale, top first. */
  bands: readonly string[];
  wood: string;
};

/** Gunwale height at `u` along the boat (0 bow, 1 stern), relative to the waterline. */
const gunwale = (spec: HullSpec, u: number) => spec.depth * 0.45 + spec.sheer * (2 * u - 1) ** 4;
const halfBeam = (spec: HullSpec, u: number) => (spec.beam / 2) * Math.max(0.02, Math.sin(Math.PI * u) ** 0.55);

/**
 * A Bengali country boat: long, narrow and swept up at both ends, painted in bands under the
 * gunwale. Bow towards -z. Two sided (leaf layer) so the inside shows from above.
 */
export function hull(spec: HullSpec): Piece[] {
  const geo = surface(
    (u, v, out) => {
      const th = Math.PI * (v - 0.5);
      const top = gunwale(spec, u);
      out.set(halfBeam(spec, u) * Math.sin(th), top - spec.depth * Math.cos(th), (u - 0.5) * spec.length);
    },
    28,
    10,
  );
  const prepped = prep(geo);
  const pos = prepped.getAttribute("position");
  const col = prepped.getAttribute("color") as THREE.BufferAttribute;
  const colours = spec.bands.map((b) => new THREE.Color(b));
  const wood = new THREE.Color(spec.wood);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const u = z / spec.length + 0.5;
    const below = gunwale(spec, u) - pos.getY(i);
    const band = Math.max(0, Math.floor(below / 0.22));
    c.copy(band < colours.length ? colours[band] : wood);
    if (band >= colours.length) c.multiplyScalar(0.8 + 0.2 * Math.min(1, below / spec.depth));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  const deck = surface(
    (u, v, out) => {
      const uu = 0.08 + u * 0.84;
      out.set((v - 0.5) * 2 * halfBeam(spec, uu) * 0.92, spec.depth * 0.08, (uu - 0.5) * spec.length);
    },
    16,
    1,
  );
  return [
    { layer: "leaf", geo: prepped },
    { layer: "solid", geo: paintFaces(deck, (f) => (Math.floor(f / 2) % 2 === 0 ? "#9a7550" : "#8c6a47")) },
  ];
}

/** A curved bamboo hood (chhoi) over part of a boat, from z0 to z1. */
function hood(radius: number, z0: number, z1: number, y: number, colour: string): Piece {
  const g = new THREE.CylinderGeometry(radius, radius, z1 - z0, 12, 4, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  const geo = paintFaces(g, (_, c) => (Math.floor((c.z + 20) * 1.6) % 2 === 0 ? colour : "#b98d52"));
  return { layer: "leaf", geo: move(geo, 0, y, (z0 + z1) / 2) };
}

/** Mostly sun-bleached cream, with the odd ochre, terracotta and teal patch. */
/** Mostly weathered cream cloth in close shades, with a few faded patches: it reads as one sail from afar. */
const sailCloth = ["#f4e9d0", "#f0e2c3", "#ece0c6", "#f6efdf", "#e9d8b4"] as const;
const sailPatches = ["#e2bd85", "#d6996b", "#c97650"] as const;

/** The patched sail, billowing towards +z (the camera in chapter 1). */
function sail(width: number, topWidth: number, height: number, billow: number): THREE.BufferGeometry {
  const cols = 6;
  const rows = 8;
  const pick = (() => {
    let seed = 7;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  })();
  const patches = Array.from({ length: cols * rows }, () => {
    const r = pick();
    return r < 0.13 ? sailPatches[Math.floor((r / 0.13) * sailPatches.length)] : sailCloth[Math.floor(pick() * sailCloth.length)];
  });
  const geo = surface(
    (u, v, out) => {
      const w = width + (topWidth - width) * v;
      out.set((u - 0.5) * w, v * height, billow * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + v * 0.85)) ** 0.8);
    },
    cols * 2,
    rows * 2,
  );
  return paintFaces(geo, (_, c) => {
    const v = c.y / height;
    const w = width + (topWidth - width) * v;
    const u = c.x / w + 0.5;
    const i = Math.min(cols - 1, Math.max(0, Math.floor(u * cols)));
    const j = Math.min(rows - 1, Math.max(0, Math.floor(v * rows)));
    return patches[j * cols + i];
  });
}

const pole = (from: THREE.Vector3, to: THREE.Vector3, radius: number, colour: string) => {
  const len = from.distanceTo(to);
  const g = paint(new THREE.CylinderGeometry(radius, radius, len, 5).translate(0, len / 2, 0), colour);
  const dir = to.clone().sub(from).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
  g.translate(from.x, from.y, from.z);
  return g;
};

/**
 * The hero of chapter 1: a big sailing boat with a towering patched sail, a boatman at the stern
 * and the five friends on the foredeck.
 */
export function heroBoat(): Piece[] {
  const spec: HullSpec = { length: 17, beam: 4.4, depth: 1.7, sheer: 3.2, bands: ["#2f6b4f", "#f0c873", "#c8643b"], wood: "#6b4a32" };
  const pieces = hull(spec);
  const mastZ = -1.6;
  const deckY = spec.depth * 0.08;
  const mastH = 24;
  pieces.push({ layer: "solid", geo: pole(new THREE.Vector3(0, deckY, mastZ), new THREE.Vector3(0, deckY + mastH, mastZ), 0.16, palette.darkWood) });
  const sailBottom = 4.6;
  const sailH = 17;
  pieces.push({ layer: "leaf", geo: move(sail(11, 13.4, sailH, 1.5), 0, deckY + sailBottom, mastZ + 0.25) });
  pieces.push({ layer: "solid", geo: pole(new THREE.Vector3(-6.9, deckY + sailBottom + sailH, mastZ + 0.2), new THREE.Vector3(6.9, deckY + sailBottom + sailH, mastZ + 0.2), 0.12, palette.darkWood) });
  pieces.push({ layer: "solid", geo: pole(new THREE.Vector3(-5.8, deckY + sailBottom, mastZ + 0.3), new THREE.Vector3(5.8, deckY + sailBottom, mastZ + 0.3), 0.1, palette.darkWood) });
  const top = new THREE.Vector3(0, deckY + mastH, mastZ);
  pieces.push({ layer: "solid", geo: pole(top, new THREE.Vector3(0, gunwale(spec, 0.02), -spec.length / 2 + 0.4), 0.035, "#5a4a3a") });
  pieces.push({ layer: "solid", geo: pole(top, new THREE.Vector3(0, gunwale(spec, 0.97), spec.length / 2 - 0.6), 0.035, "#5a4a3a") });
  const flag = paint(new THREE.PlaneGeometry(1.6, 0.8).translate(0.8, 0, 0), palette.terracotta);
  pieces.push({ layer: "leaf", geo: move(flag, 0, deckY + mastH - 0.5, mastZ) });
  pieces.push(hood(1.75, 1.5, 6.2, deckY, "#d0a463"));
  // Boatman with a long steering oar.
  for (const piece of person({ shirt: "#f4efe3", legs: "#8a7a62" }, skinTones[2])) pieces.push({ layer: piece.layer, geo: move(piece.geo, 0.2, gunwale(spec, 0.86) - 0.55, 6.9) });
  pieces.push({ layer: "solid", geo: pole(new THREE.Vector3(0.6, 2.2, 6.6), new THREE.Vector3(1.4, -0.8, 10.4), 0.06, palette.darkWood) });
  // The friends on the foredeck, sitting except the one looking ahead.
  const seats = [[-0.9, -3.6], [0.9, -3.9], [-0.7, -5.4], [0.8, -5.6], [0, -6.9]] as const;
  seats.forEach(([x, z], i) => {
    for (const piece of person(friendColours[i], skinTones[i % skinTones.length], i !== 4)) {
      pieces.push({ layer: piece.layer, geo: move(piece.geo, x, deckY, z, i * 0.7) });
    }
  });
  return pieces;
}

/** A covered country boat, as moored at the ghat. */
export function countryBoat(r: () => number): Piece[] {
  const bandSets = [["#2f6b4f", "#f0c873"], ["#c8643b", "#f6efe0"], ["#3e6f9a", "#f0c873"], ["#2f6b4f", "#c8643b"]] as const;
  const spec: HullSpec = { length: 9 + r() * 2, beam: 2.5, depth: 1.1, sheer: 1.5, bands: bandSets[Math.floor(r() * bandSets.length)], wood: "#6e4d34" };
  const pieces = hull(spec);
  pieces.push(hood(1.05, -1.6, 1.8, spec.depth * 0.08, "#c99a5a"));
  return pieces;
}

const goodsColours = ["#f29a3b", "#e8c547", "#7aa33a", "#d9583b", "#6c9a3a", "#f2d27a", "#c9433a"] as const;
const parasols = ["#c8643b", "#2f6b4f", "#f0c873", "#3e6f9a", "#f6efe0"] as const;

/** A market boat heaped with fruit and vegetables, a vendor and maybe a parasol. */
export function marketBoat(r: () => number): Piece[] {
  const spec: HullSpec = { length: 7 + r() * 1.5, beam: 2.3, depth: 1, sheer: 1.2, bands: [goodsColours[Math.floor(r() * 3)], "#f6efe0"], wood: "#6e4d34" };
  const pieces = hull(spec);
  const heap = goodsColours[Math.floor(r() * goodsColours.length)];
  const heap2 = goodsColours[Math.floor(r() * goodsColours.length)];
  for (let i = 0; i < 14; i++) {
    const rad = 0.22 + r() * 0.12;
    const z = -1.6 + r() * 2.6;
    const lift = (1 - Math.abs(z + 0.3) / 1.6) * 0.5;
    const g = paint(new THREE.SphereGeometry(rad, 6, 5), i % 3 === 0 ? heap2 : heap);
    pieces.push({ layer: "solid", geo: move(g, (r() - 0.5) * 1.1, spec.depth * 0.08 + rad + lift * r(), z) });
  }
  for (const piece of person({ shirt: ["#d9cdb5", "#c9a77a", "#9aa7a0"][Math.floor(r() * 3)], legs: "#5a4a3a" }, skinTones[Math.floor(r() * 4)], true)) {
    pieces.push({ layer: piece.layer, geo: move(piece.geo, 0, spec.depth * 0.08, 2.2, Math.PI) });
  }
  if (r() < 0.55) {
    const canopy = paintFaces(new THREE.ConeGeometry(1.7, 0.7, 8, 1, true), (f) => (f % 2 === 0 ? parasols[Math.floor(r() * parasols.length)] : "#f6efe0"));
    pieces.push({ layer: "leaf", geo: move(canopy, 0, 2.9, 1.6) });
    pieces.push({ layer: "solid", geo: move(paint(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 4), palette.darkWood), 0, 1.4, 1.6) });
  }
  return pieces;
}

/** The friends' own boat in the market, the five of them sitting along it. */
export function friendsBoat(): Piece[] {
  const spec: HullSpec = { length: 9, beam: 2.5, depth: 1.1, sheer: 1.6, bands: ["#2f6b4f", "#f0c873"], wood: "#6b4a32" };
  const pieces = hull(spec);
  [-2.8, -1.4, 0, 1.4, 2.8].forEach((z, i) => {
    for (const piece of person(friendColours[i], skinTones[i % skinTones.length], true)) {
      pieces.push({ layer: piece.layer, geo: move(piece.geo, i % 2 === 0 ? 0.35 : -0.35, spec.depth * 0.08, z, i % 2 === 0 ? -1.2 : 1.2) });
    }
  });
  return pieces;
}

/* ─── The hill train ───────────────────────────────────────────────────────── */

/** One carriage, tea green with a cream band and a curved roof; facing -z. */
function carriage(length: number, colour: string): Piece[] {
  const w = 2.6;
  const body = paintFaces(new THREE.BoxGeometry(w, 2.4, length, 1, 6, 1).translate(0, 1.2 + 0.55, 0), (_, c) => (c.y > 2.0 && c.y < 2.45 ? "#f2e7cf" : colour));
  const roof = paint(new THREE.CylinderGeometry(1.5, 1.5, length + 0.2, 10, 1, false, -Math.PI / 2.6, (Math.PI * 2) / 2.6).rotateX(-Math.PI / 2), "#4a5552");
  roof.translate(0, 1.95, 0);
  const pieces: Piece[] = [
    { layer: "solid", geo: body },
    { layer: "solid", geo: roof },
    { layer: "solid", geo: move(paint(block(w - 0.4, 0.5, length - 1), "#2a2622"), 0, 0.05, 0) },
  ];
  for (let i = 0; i < Math.floor(length / 1.6); i++) {
    const z = -length / 2 + 1 + i * 1.6;
    for (const x of [w / 2 + 0.02, -w / 2 - 0.02]) {
      pieces.push({ layer: "glow", geo: move(prep(new THREE.PlaneGeometry(0.9, 0.7)), x, 2.45, z, x > 0 ? Math.PI / 2 : -Math.PI / 2) });
    }
  }
  return pieces;
}

/** Locomotive and three carriages, nose towards -z, as one group of pieces. */
export function train(): { pieces: Piece[]; length: number } {
  const pieces: Piece[] = [];
  let z = 0;
  const loco: Piece[] = [
    { layer: "solid", geo: paint(block(2.7, 3.2, 7.5), palette.terracotta, { from: 0, to: 1, amount: 0.25 }) },
    { layer: "solid", geo: move(paint(block(2.9, 0.3, 7.7), "#3a3430"), 0, 3.2, 0) },
    { layer: "solid", geo: move(paint(block(2.4, 0.9, 0.2), "#2a2622"), 0, 2, -3.8) },
    { layer: "glow", geo: move(prep(new THREE.CircleGeometry(0.28, 10)), 0, 1.3, -3.78, Math.PI) },
  ];
  for (const piece of loco) pieces.push({ layer: piece.layer, geo: move(piece.geo, 0, 0.2, z) });
  z += 8.2;
  for (let i = 0; i < 3; i++) {
    for (const piece of carriage(8, "#2f6b4f")) pieces.push({ layer: piece.layer, geo: move(piece.geo, 0, 0.2, z) });
    z += 8.6;
  }
  return { pieces, length: z };
}
