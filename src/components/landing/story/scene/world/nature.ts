import * as THREE from "three";
import { move, paint, prep, surface, type Piece } from "./geometry";
import { palette } from "./layout";

const greens = ["#4f8f3f", "#5c9a44", "#44803c", "#6aa34a", "#3f7a3a"] as const;
const lightGreens = ["#8cc063", "#9ccb6a", "#7fb85a", "#a6cf74", "#79b157"] as const;

/** A broadleaf tree (mango, rain tree): a short trunk and a crown of soft overlapping balls. */
export function roundTree(r: () => number, size = 1): Piece[] {
  const h = (2.2 + r() * 1.2) * size;
  const trunk = paint(new THREE.CylinderGeometry(0.16 * size, 0.26 * size, h + 0.6, 6).translate(0, (h + 0.6) / 2 - 0.3, 0), palette.trunk, { from: -0.3, to: 0.8, amount: 0.3 });
  const tone = Math.floor(r() * greens.length);
  const crown: THREE.BufferGeometry[] = [];
  const balls = 3 + Math.floor(r() * 2);
  for (let i = 0; i < balls; i++) {
    const rad = (1.5 + r() * 1.1) * size;
    const a = (i / balls) * Math.PI * 2 + r();
    const off = i === 0 ? 0 : (0.9 + r() * 0.6) * size;
    const ball = new THREE.SphereGeometry(rad, 8, 6);
    const y = h + rad * 0.55 + (i === 0 ? 0.9 * size : r() * 0.8 * size);
    // Dark underside, light top: the crown reads as one lit volume.
    const g = paint(ball, greens[tone], { from: -rad, to: rad * 0.4, amount: 0.38 }, { color: lightGreens[tone], from: 0, to: rad });
    crown.push(move(g, Math.cos(a) * off, y, Math.sin(a) * off, 0, [1, 0.86, 1]));
  }
  return [{ layer: "solid", geo: trunk }, ...crown.map((geo) => ({ layer: "solid" as const, geo }))];
}

/** A tall, slim tree with an oval crown, the vertical accent among the round ones. */
export function tallTree(r: () => number, size = 1): Piece[] {
  const h = (4 + r() * 2) * size;
  const trunk = paint(new THREE.CylinderGeometry(0.12 * size, 0.2 * size, h, 5).translate(0, h / 2, 0), palette.trunk);
  const tone = Math.floor(r() * greens.length);
  const crownH = (6 + r() * 3) * size;
  const crown = paint(new THREE.SphereGeometry(1, 8, 8), greens[tone], { from: -1, to: 0.3, amount: 0.35 }, { color: lightGreens[tone], from: -0.2, to: 1 });
  move(crown, 0, h + crownH * 0.35, 0, 0, [1.5 * size, crownH / 2, 1.5 * size]);
  return [{ layer: "solid", geo: trunk }, { layer: "solid", geo: crown }];
}

/** One drooping palm frond: a folded, tapering blade. */
function frond(length: number, droop: number, width: number) {
  return surface(
    (u, v, out) => {
      const s = u;
      const across = (v - 0.5) * 2;
      const w = width * Math.sin(Math.PI * Math.min(1, s * 1.15)) ** 0.7;
      out.set(across * w, s * length * 0.5 - s * s * droop + Math.abs(across) * -0.12 * w, s * length);
    },
    5,
    2,
  );
}

/** A coconut palm: a leaning ringed trunk and a crown of fronds. */
export function palm(r: () => number, size = 1): Piece[] {
  const h = (7 + r() * 4) * size;
  const lean = (0.8 + r() * 1.6) * size;
  const dir = r() * Math.PI * 2;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, -0.3, 0),
    new THREE.Vector3(0, h * 0.55, 0),
    new THREE.Vector3(Math.cos(dir) * lean, h, Math.sin(dir) * lean),
  );
  const trunk = new THREE.TubeGeometry(curve, 7, 0.2 * size, 5, false);
  const trunkGeo = paint(trunk, "#8d7154", { from: -0.3, to: 1, amount: 0.25 });
  // Rings up the trunk.
  const col = trunkGeo.getAttribute("color") as THREE.BufferAttribute;
  const pos = trunkGeo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const k = Math.sin(pos.getY(i) * 5) > 0.6 ? 0.82 : 1;
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  const top = curve.getPoint(1);
  const pieces: Piece[] = [{ layer: "solid", geo: trunkGeo }];
  const fronds = 8;
  for (let i = 0; i < fronds; i++) {
    const len = (3.6 + r() * 1.2) * size;
    const f = paint(frond(len, (1.6 + r() * 0.8) * size, 0.55 * size), "#4a8a3a", undefined, { color: "#8fc062", from: 0, to: len * 0.4 });
    move(f, top.x, top.y, top.z, (i / fronds) * Math.PI * 2 + r() * 0.3, 1, -0.15 + r() * 0.3);
    pieces.push({ layer: "leaf", geo: f });
  }
  const nuts = paint(new THREE.SphereGeometry(0.42 * size, 6, 5), "#6b7a35");
  pieces.push({ layer: "solid", geo: move(nuts, top.x, top.y - 0.35 * size, top.z) });
  return pieces;
}

/** A betel-nut palm: very tall and thin with a small tuft, planted in rows by houses. */
export function betelPalm(r: () => number, size = 1): Piece[] {
  const h = (10 + r() * 4) * size;
  const trunk = paint(new THREE.CylinderGeometry(0.09 * size, 0.13 * size, h, 5).translate(0, h / 2, 0), "#9a8a70");
  const pieces: Piece[] = [{ layer: "solid", geo: trunk }];
  for (let i = 0; i < 6; i++) {
    const len = (2.2 + r() * 0.6) * size;
    const f = paint(frond(len, 1.4 * size, 0.38 * size), "#4f8d3c", undefined, { color: "#93c464", from: 0, to: len * 0.4 });
    pieces.push({ layer: "leaf", geo: move(f, 0, h, 0, (i / 6) * Math.PI * 2 + r() * 0.4, 1, -0.3) });
  }
  return pieces;
}

/** A low rounded shrub. */
export function bush(r: () => number, size = 1): Piece[] {
  const tone = Math.floor(r() * greens.length);
  const pieces: Piece[] = [];
  for (let i = 0; i < 3; i++) {
    const rad = (0.6 + r() * 0.5) * size;
    const g = paint(new THREE.SphereGeometry(rad, 7, 5), greens[tone], { from: -rad, to: rad * 0.3, amount: 0.35 }, { color: lightGreens[tone], from: 0, to: rad });
    pieces.push({ layer: "solid", geo: move(g, (r() - 0.5) * 1.4 * size, rad * 0.5, (r() - 0.5) * 1.4 * size, 0, [1, 0.8, 1]) });
  }
  return pieces;
}

/** A pale weathered rock. */
export function rock(r: () => number, size = 1): Piece[] {
  const g = new THREE.DodecahedronGeometry(1, 0);
  const shade = ["#d8ccb4", "#cbbfa6", "#e2d6bd"][Math.floor(r() * 3)];
  return [{ layer: "solid", geo: move(paint(g, shade, { from: -1, to: 0.6, amount: 0.25 }), 0, 0.2 * size, 0, r() * 6, [size * (1 + r()), size * 0.6, size * (0.8 + r() * 0.6)]) }];
}

/** A haystack round a bamboo pole, as stacked in the fields after harvest. */
export function haystack(r: () => number): Piece[] {
  const h = 2.6 + r() * 0.8;
  const profile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.25, 0),
    new THREE.Vector2(1.45, h * 0.35),
    new THREE.Vector2(1.2, h * 0.7),
    new THREE.Vector2(0.45, h * 0.95),
    new THREE.Vector2(0, h),
  ];
  const stack = paint(new THREE.LatheGeometry(profile, 9), palette.straw, { from: 0, to: 1, amount: 0.25 }, { color: "#e8c27e", from: h * 0.4, to: h });
  const pole = paint(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 4).translate(0, h + 0.4, 0), palette.darkWood);
  return [{ layer: "solid", geo: stack }, { layer: "solid", geo: pole }];
}

/* ─── People ───────────────────────────────────────────────────────────────── */

export const skinTones = ["#8a5a3c", "#a06a45", "#7a4e33", "#b47c55"] as const;

/** The five friends, always in the same colours so they can be found in every chapter. */
export const friendColours = [
  { shirt: "#2f6b4f", legs: "#2b2f3a" },
  { shirt: "#f0c873", legs: "#3a3f4a" },
  { shirt: "#c8643b", legs: "#2b2f3a" },
  { shirt: "#f4efe3", legs: "#4a5a6a" },
  { shirt: "#3e6f9a", legs: "#2b2f3a" },
] as const;

export const townColours = [
  { shirt: "#d9cdb5", legs: "#6a5a48" },
  { shirt: "#9aa7a0", legs: "#4a4a4a" },
  { shirt: "#c9a77a", legs: "#5a4a3a" },
  { shirt: "#b88a8a", legs: "#4a3a3a" },
] as const;

type Clothes = { shirt: string; legs: string };

/**
 * A simple turned figure about 1.7 tall: legs, shirt, face and hair painted in bands on one
 * lathe, so a crowd costs almost nothing.
 */
export function person(clothes: Clothes, skin: string, sitting = false): Piece[] {
  const profile = [
    [0, 0], [0.17, 0], [0.19, 0.08], [0.2, 0.82], [0.27, 0.9], [0.28, 1.3], [0.22, 1.42], [0.09, 1.47],
    [0.15, 1.53], [0.17, 1.64], [0.14, 1.75], [0, 1.8],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = prep(new THREE.LatheGeometry(profile, 8));
  const legs = new THREE.Color(clothes.legs);
  const shirt = new THREE.Color(clothes.shirt);
  const face = new THREE.Color(skin);
  const hair = new THREE.Color("#211a16");
  const pos = lathe.getAttribute("position");
  const col = lathe.getAttribute("color") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    // Hair on the crown and the back of the head.
    const isHair = y > 1.7 || (y > 1.55 && pos.getZ(i) < -0.05);
    const cc = isHair ? hair : y > 1.44 ? face : y > 0.84 ? shirt : legs;
    col.setXYZ(i, cc.r, cc.g, cc.b);
  }
  if (sitting) lathe.scale(1, 0.68, 1);
  return [{ layer: "solid", geo: lathe }];
}
