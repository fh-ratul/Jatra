import * as THREE from "three";
import { archPath, block, move, paint, paintFaces, prep, type Piece } from "./geometry";
import { palette } from "./layout";

/* ─── Roofs and houses ─────────────────────────────────────────────────────── */

/** A hipped roof (ridge along x) over a w × d footprint, eaves at y = 0. */
function hipRoof(w: number, d: number, h: number, ridgeShare: number) {
  const hw = w / 2;
  const hd = d / 2;
  const rl = (w * ridgeShare) / 2;
  const v = [
    [-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd],
    [-rl, h, 0], [rl, h, 0],
  ];
  const tris = [
    [3, 2, 5], [3, 5, 4],
    [1, 0, 4], [1, 4, 5],
    [0, 3, 4],
    [2, 1, 5],
  ];
  const positions = tris.flatMap((t) => t.flatMap((i) => v[i]));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

export const wallColours = ["#f3ead8", "#efe0c2", "#f6efe2", "#eed9c4", "#e4e6d8", "#f1dcc0"] as const;

/**
 * A town house: plastered walls, a terracotta hipped roof with a visible eave, dark windows (on
 * the glow layer, so they light up at golden hour) and a door.
 */
export function house(r: () => number, w: number, d: number, storeys: number): Piece[] {
  const h = 2.8 * storeys + 0.4;
  const wall = wallColours[Math.floor(r() * wallColours.length)];
  const pieces: Piece[] = [
    { layer: "solid", geo: paint(block(w, h, d), wall, { from: 0, to: 1.6, amount: 0.22 }) },
  ];
  const over = 0.45;
  const eave = paint(block(w + over * 2, 0.28, d + over * 2), palette.roofDark);
  pieces.push({ layer: "solid", geo: move(eave, 0, h, 0) });
  const roofH = Math.min(w, d) * (0.36 + r() * 0.12);
  const roof = hipRoof(w + over * 2, d + over * 2, roofH, 0.25 + r() * 0.35);
  pieces.push({
    layer: "solid",
    geo: move(paint(roof, palette.roof, undefined, { color: "#dc7a4c", from: 0, to: roofH }), 0, h + 0.28, 0),
  });
  // Windows: front and back, then the sides.
  const win = (x: number, y: number, z: number, ry: number) => {
    pieces.push({ layer: "glow", geo: move(prep(new THREE.PlaneGeometry(0.7, 0.95)), x, y, z, ry) });
  };
  for (let s = 0; s < storeys; s++) {
    const y = 1.5 + s * 2.8;
    const across = Math.max(1, Math.floor(w / 2.2));
    for (let i = 0; i < across; i++) {
      const x = -w / 2 + (w / across) * (i + 0.5);
      if (s === 0 && i === Math.floor(across / 2)) continue;
      win(x, y, d / 2 + 0.02, 0);
      win(x, y, -d / 2 - 0.02, Math.PI);
    }
    const deep = Math.max(1, Math.floor(d / 2.6));
    for (let i = 0; i < deep; i++) {
      const z = -d / 2 + (d / deep) * (i + 0.5);
      win(w / 2 + 0.02, y, z, Math.PI / 2);
      win(-w / 2 - 0.02, y, z, -Math.PI / 2);
    }
  }
  const door = paint(block(1, 2, 0.12), palette.darkWood);
  pieces.push({ layer: "solid", geo: move(door, 0, 0, d / 2) });
  return pieces;
}

/* ─── The viaduct ──────────────────────────────────────────────────────────── */

/**
 * Two tiers of stone arches along z from `z0` to `z1`, deck on top at `deckY`. The openings run
 * below ground so the piers meet the valley wherever it is.
 */
export function viaduct(z0: number, z1: number, deckY: number, width: number): Piece[] {
  const length = z1 - z0;
  const pieces: Piece[] = [];
  const base = -8;
  const lowTop = deckY - 6.2;
  const spans = Math.max(3, Math.round(length / 10));
  const span = length / spans;

  const lower = new THREE.Shape();
  lower.moveTo(0, base);
  lower.lineTo(length, base);
  lower.lineTo(length, lowTop);
  lower.lineTo(0, lowTop);
  lower.lineTo(0, base);
  for (let i = 0; i < spans; i++) {
    const w = span * 0.7;
    lower.holes.push(archPath(span * (i + 0.5), base + 1, w, lowTop - 1.6 - w / 2));
  }
  const lowGeo = new THREE.ExtrudeGeometry(lower, { depth: width, bevelEnabled: false, curveSegments: 10 });
  pieces.push({ layer: "solid", geo: paint(lowGeo, palette.stone, { from: -1, to: 9, amount: 0.25 }, { color: palette.stoneLight, from: lowTop - 6, to: lowTop }) });

  // A string course between the tiers.
  const course = paint(new THREE.BoxGeometry(length, 0.7, width + 0.6), palette.stoneLight);
  pieces.push({ layer: "solid", geo: move(course, length / 2, lowTop + 0.35, width / 2) });

  const upper = new THREE.Shape();
  const upTop = deckY - 1;
  upper.moveTo(0, lowTop + 0.7);
  upper.lineTo(length, lowTop + 0.7);
  upper.lineTo(length, upTop);
  upper.lineTo(0, upTop);
  upper.lineTo(0, lowTop + 0.7);
  const small = spans * 3;
  const smallSpan = length / small;
  for (let i = 0; i < small; i++) {
    const w = smallSpan * 0.62;
    upper.holes.push(archPath(smallSpan * (i + 0.5), lowTop + 1.3, w, upTop - 0.9 - w / 2, 6));
  }
  const upGeo = new THREE.ExtrudeGeometry(upper, { depth: width - 0.8, bevelEnabled: false, curveSegments: 6 });
  pieces.push({ layer: "solid", geo: move(paint(upGeo, palette.stone), 0, 0, 0.4) });

  const deck = paint(new THREE.BoxGeometry(length + 0.4, 1, width + 1), palette.stoneLight);
  pieces.push({ layer: "solid", geo: move(deck, length / 2, deckY - 0.5, width / 2) });
  for (const side of [-0.2, width + 0.2]) {
    const parapet = paint(new THREE.BoxGeometry(length, 0.7, 0.35), palette.stone);
    pieces.push({ layer: "solid", geo: move(parapet, length / 2, deckY + 0.35, side) });
  }
  for (const rail of [width / 2 - 0.75, width / 2 + 0.75]) {
    const steel = paint(new THREE.BoxGeometry(length + 60, 0.16, 0.14), "#5c5450");
    pieces.push({ layer: "solid", geo: move(steel, length / 2, deckY + 0.1, rail) });
  }
  // Shape x runs along the viaduct and the extrusion across it: turn it so length lies along +z.
  for (const piece of pieces) move(piece.geo, 0, 0, 0, -Math.PI / 2);
  for (const piece of pieces) move(piece.geo, width / 2, 0, z0);
  return pieces;
}

/** A stone tunnel mouth set into a hillside, facing +z (turn it to face the other way). */
export function portal(width: number, height: number): Piece[] {
  const face = new THREE.Shape();
  face.moveTo(-width, -3);
  face.lineTo(width, -3);
  face.lineTo(width, height + 3);
  face.lineTo(-width, height + 3);
  face.lineTo(-width, -3);
  face.holes.push(archPath(0, -2.5, width * 0.8, height - width * 0.4));
  const geo = paint(new THREE.ExtrudeGeometry(face, { depth: 2.4, bevelEnabled: false, curveSegments: 10 }), palette.stone, { from: -3, to: 4, amount: 0.2 });
  const dark = paint(new THREE.PlaneGeometry(width * 0.8, height + 3).translate(0, (height + 3) / 2 - 3, 0), "#2b2521");
  return [
    { layer: "solid", geo },
    { layer: "solid", geo: move(dark, 0, 0, 0.6) },
  ];
}

/* ─── The temple ───────────────────────────────────────────────────────────── */

/** A Bengali curved cornice: a slab whose edges droop, like a thatched chala roof in brick. */
function chala(w: number, d: number, thick: number, droop: number) {
  const g = new THREE.BoxGeometry(w, thick, d, 8, 1, 8);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (w / 2);
    const z = pos.getZ(i) / (d / 2);
    pos.setY(i, pos.getY(i) - droop * Math.max(x * x, z * z));
  }
  g.computeVertexNormals();
  return g;
}

/** A small octagonal tower with a ribbed spire and finial, a ratna. */
function ratna(size: number): Piece[] {
  const body = paint(new THREE.CylinderGeometry(size * 0.5, size * 0.55, size * 1.1, 8).translate(0, size * 0.55, 0), palette.temple, { from: 0, to: size, amount: 0.2 });
  const cap = paint(chala(size * 1.3, size * 1.3, size * 0.18, size * 0.14), palette.templeDark);
  const spire = paint(new THREE.CylinderGeometry(0.04 * size, size * 0.5, size * 1.6, 8).translate(0, size * 0.8, 0), palette.temple, undefined, { color: "#d47c52", from: 0, to: size * 1.6 });
  const finial = paint(new THREE.SphereGeometry(size * 0.12, 6, 5), palette.marigold);
  return [
    { layer: "solid", geo: body },
    { layer: "solid", geo: move(cap, 0, size * 1.15, 0) },
    { layer: "solid", geo: move(spire, 0, size * 1.2, 0) },
    { layer: "solid", geo: move(finial, 0, size * 2.85, 0) },
  ];
}

/** Arched doorways on all four faces of a w-wide tier. */
function arcades(w: number, count: number, archW: number, archH: number, y: number): Piece[] {
  const pieces: Piece[] = [];
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < count; i++) {
      const x = -w / 2 + (w / count) * (i + 0.5);
      const shape = new THREE.Shape(archPath(0, 0, archW, archH - archW / 2, 8).getPoints());
      const arch = paint(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }), "#4a261a");
      move(arch, x, y, w / 2 - 0.2);
      move(arch, 0, 0, 0, (side * Math.PI) / 2);
      pieces.push({ layer: "solid", geo: arch });
    }
  }
  return pieces;
}

/** Terracotta bands that give the temple walls their carved panels. */
function banded(geo: THREE.BufferGeometry, every: number) {
  return paintFaces(geo, (_, c) => (Math.floor(c.y / every) % 2 === 0 ? palette.temple : "#c2643e"));
}

/**
 * A nine-spired terracotta temple on a stepped plinth, after the navaratna temples of northern
 * Bangladesh: three tiers, a ratna on every corner, one tall spire in the middle.
 */
export function temple(): Piece[] {
  const pieces: Piece[] = [];
  const plinthW = [24, 21.5, 19];
  plinthW.forEach((w, i) => {
    pieces.push({ layer: "solid", geo: move(paint(block(w, 0.6, w), i === 2 ? palette.stoneLight : palette.stone), 0, i * 0.6, 0) });
  });
  let y = 1.8;
  const tiers = [
    { w: 15, h: 7.2, arches: 3, archW: 2.2, ratna: 2.4 },
    { w: 9.5, h: 5, arches: 1, archW: 2, ratna: 1.8 },
  ];
  for (const tier of tiers) {
    const wall = banded(new THREE.BoxGeometry(tier.w, tier.h, tier.w, 1, 6, 1).translate(0, tier.h / 2, 0), tier.h / 6);
    pieces.push({ layer: "solid", geo: move(wall, 0, y, 0) });
    pieces.push(...arcades(tier.w, tier.arches, tier.archW, tier.h * 0.62, y));
    y += tier.h;
    const cornice = paint(chala(tier.w + 1.6, tier.w + 1.6, 0.6, 0.7), palette.templeDark);
    pieces.push({ layer: "solid", geo: move(cornice, 0, y + 0.3, 0) });
    y += 0.6;
    const c = tier.w / 2 - tier.ratna * 0.55;
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      for (const piece of ratna(tier.ratna)) pieces.push({ layer: piece.layer, geo: move(piece.geo, sx * c, y, sz * c) });
    }
  }
  const crown = banded(new THREE.BoxGeometry(5.4, 4.2, 5.4, 1, 4, 1).translate(0, 2.1, 0), 1.05);
  pieces.push({ layer: "solid", geo: move(crown, 0, y, 0) });
  pieces.push(...arcades(5.4, 1, 1.5, 2.6, y));
  for (const piece of ratna(4.2)) pieces.push({ layer: piece.layer, geo: move(piece.geo, 0, y + 4.2, 0) });
  // Lamps on the corners of the plinth glow at dusk.
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    pieces.push({ layer: "glow", geo: move(prep(new THREE.SphereGeometry(0.35, 8, 6)), sx * 10.6, 2.6, sz * 10.6) });
    pieces.push({ layer: "solid", geo: move(paint(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 6), palette.stone), sx * 10.6, 2.2, sz * 10.6) });
  }
  return pieces;
}

/* ─── Square, streets, ghat, stalls ────────────────────────────────────────── */

/** Stone paving in two tones, tile by tile. */
export function paving(w: number, d: number, tile: number): Piece[] {
  const g = new THREE.PlaneGeometry(w, d, Math.round(w / tile), Math.round(d / tile)).rotateX(-Math.PI / 2);
  const geo = paintFaces(g, (face, c) => {
    const ix = Math.floor((c.x + w / 2) / tile);
    const iz = Math.floor((c.z + d / 2) / tile);
    const v = Math.sin(ix * 12.9898 + iz * 78.233) * 43758.5453;
    const n = v - Math.floor(v);
    return n < 0.5 ? "#efe4cd" : n < 0.85 ? "#e8dcc2" : "#e2d3b6";
  });
  return [{ layer: "solid", geo }];
}

/** A lamp post with a bulb that glows at dusk. */
export function lamp(): Piece[] {
  return [
    { layer: "solid", geo: paint(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 5).translate(0, 1.7, 0), palette.ink) },
    { layer: "glow", geo: move(prep(new THREE.SphereGeometry(0.24, 8, 6)), 0, 3.5, 0) },
  ];
}

/** A market stall: a wooden counter under a striped awning (awning on the leaf layer: two sided). */
export function stall(r: () => number, stripe: string): Piece[] {
  const pieces: Piece[] = [];
  const w = 3.4;
  const d = 2.4;
  pieces.push({ layer: "solid", geo: paint(block(w, 1, d * 0.6), palette.wood, { from: 0, to: 0.6, amount: 0.25 }) });
  for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) {
    pieces.push({ layer: "solid", geo: move(paint(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 4).translate(0, 1.4, 0), palette.darkWood), x, 0, z) });
  }
  const awning = new THREE.PlaneGeometry(w + 0.6, d + 0.8, 8, 1).rotateX(-Math.PI / 2 + 0.28);
  pieces.push({
    layer: "leaf",
    geo: move(paintFaces(awning, (_, c) => (Math.floor((c.x + w) / ((w + 0.6) / 8)) % 2 === 0 ? stripe : "#f6efe0")), 0, 2.85, 0),
  });
  // Goods on the counter.
  const goods = ["#f29a3b", "#e8c547", "#7aa33a", "#d9583b", "#f2d27a"];
  for (let i = 0; i < 7; i++) {
    const g = paint(new THREE.SphereGeometry(0.22 + r() * 0.1, 6, 5), goods[Math.floor(r() * goods.length)]);
    pieces.push({ layer: "solid", geo: move(g, -1.3 + i * 0.43, 1.12, (r() - 0.5) * 0.5) });
  }
  return pieces;
}

/** A low table with stools, for the tea house. */
export function teaTable(): Piece[] {
  const pieces: Piece[] = [{ layer: "solid", geo: paint(block(1.6, 0.75, 0.9), palette.wood, { from: 0, to: 0.5, amount: 0.3 }) }];
  for (const x of [-1.1, 1.1]) pieces.push({ layer: "solid", geo: move(paint(block(0.5, 0.45, 0.5), palette.darkWood), x, 0, 0) });
  for (let i = 0; i < 4; i++) {
    pieces.push({ layer: "solid", geo: move(paint(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 6), "#f6efe0"), -0.5 + i * 0.33, 0.82, 0) });
  }
  return pieces;
}

/**
 * Stone steps down to the river with low side walls, running down towards -x. `length` along x,
 * `width` along z; the top step is at y = 0.
 */
export function ghatSteps(length: number, width: number, steps: number, drop: number): Piece[] {
  const pieces: Piece[] = [];
  const run = length / steps;
  const rise = drop / steps;
  for (let i = 0; i < steps; i++) {
    const top = -rise * i;
    const tone = i % 2 === 0 ? palette.stoneLight : palette.stone;
    const step = paint(new THREE.BoxGeometry(run, top + 6, width), tone, { from: -6, to: top - 1, amount: 0.3 });
    pieces.push({ layer: "solid", geo: move(step, -run * (i + 0.5), top - (top + 6) / 2, 0) });
  }
  for (const z of [-width / 2 - 0.5, width / 2 + 0.5]) {
    const wall = paint(new THREE.BoxGeometry(length + 1, 7.2, 1.2), palette.stone, { from: -6, to: 0, amount: 0.25 });
    pieces.push({ layer: "solid", geo: move(wall, -length / 2, -2.8, z, 0, [1, 1, 1], 0, Math.atan2(drop, length) * 0.9) });
  }
  return pieces;
}

/** An open pavilion: four columns and a curved roof, at the top of the ghat. */
export function pavilion(w: number): Piece[] {
  const pieces: Piece[] = [];
  const h = 4;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    pieces.push({ layer: "solid", geo: move(paint(new THREE.CylinderGeometry(0.28, 0.32, h, 8).translate(0, h / 2, 0), palette.stoneLight), (sx * w) / 2 - sx * 0.4, 0, (sz * w) / 2 - sz * 0.4) });
  }
  pieces.push({ layer: "solid", geo: move(paint(block(w + 0.6, 0.3, w + 0.6), palette.stone), 0, -0.1, 0) });
  pieces.push({ layer: "solid", geo: move(paint(chala(w + 1.8, w + 1.8, 0.7, 0.9), palette.temple), 0, h + 0.35, 0) });
  const dome = paint(new THREE.SphereGeometry(w * 0.32, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), palette.temple, undefined, { color: "#d47c52", from: 0, to: w * 0.3 });
  pieces.push({ layer: "solid", geo: move(dome, 0, h + 0.6, 0) });
  pieces.push({ layer: "solid", geo: move(paint(new THREE.SphereGeometry(0.2, 6, 5), palette.marigold), 0, h + 0.7 + w * 0.32, 0) });
  return pieces;
}
