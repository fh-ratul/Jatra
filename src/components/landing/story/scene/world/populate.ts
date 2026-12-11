import * as THREE from "three";
import { ghatSteps, house, lamp, paving, pavilion, portal, stall, teaTable, temple, viaduct } from "./architecture";
import { movePieces, type Piece } from "./geometry";
import {
  BAZAAR, GHAT, HERO_BOAT, MARKET, RAIL, SQUARE, TEAHOUSE, TEMPLE, TOWN, VIADUCT, WATER_Y,
  cameraPath, creek, ground, groundHeight, inSightLine, nearest, river, riverAt, rng,
} from "./layout";
import { betelPalm, bush, friendColours, haystack, palm, person, rock, roundTree, skinTones, tallTree, townColours } from "./nature";
import { countryBoat, friendsBoat, heroBoat, marketBoat } from "./vehicles";

/** A piece placed in the world. `x`/`z` pick its shadow tile; floating pieces bob on the water. */
export type Placed = Piece & { x: number; z: number };
export type Floating = { pieces: Piece[]; x: number; z: number; phase: number; amp: number };

export type World = {
  placed: Placed[];
  floating: Floating[];
  /** Where the viaduct's deck runs, for the train. */
  railway: { x: number; y: number; z0: number; z1: number };
  /** Where each chapter's product card is pinned (chapters 1–6). */
  anchors: THREE.Vector3[];
};

function put(out: Placed[], pieces: Piece[], x: number, y: number, z: number, rotY = 0, scale: number | readonly [number, number, number] = 1) {
  movePieces(pieces, x, y, z, rotY, scale);
  for (const piece of pieces) out.push({ ...piece, x, z });
}

const inSquare = (x: number, z: number, margin: number) => Math.abs(x - SQUARE.x) < SQUARE.half + margin && Math.abs(z - SQUARE.z) < SQUARE.half + margin;

/** Streets kept free of houses: the bazaar to the river and the roads out of the square. */
function onStreet(x: number, z: number) {
  if (Math.abs(z - BAZAAR.z) < 7 && x < SQUARE.x) return true;
  if (Math.abs(x - SQUARE.x) < 5.5) return true;
  if (Math.abs(z - SQUARE.z) < 5.5 && x > SQUARE.x) return true;
  return false;
}

/** Big shapes right beside the opening camera read as blobs, not as haystacks. */
const [openX, , openZ] = cameraPath.positions[0];
const awayFromOpening = (x: number, z: number) => Math.hypot(x - openX, z - openZ) > 60;

export function populate(low: boolean): World {
  const placed: Placed[] = [];
  const floating: Floating[] = [];
  const r = rng(2024);
  const viaductSpan = { z0: RAIL.viaduct[0], z1: RAIL.viaduct[1] };

  /* Viaduct and tunnels */
  put(placed, viaduct(viaductSpan.z0, viaductSpan.z1, VIADUCT.deckY, VIADUCT.width), VIADUCT.x, 0, 0);
  put(placed, portal(4.4, 6.8), VIADUCT.x, VIADUCT.deckY - 0.2, RAIL.portals[0] + 1.2);
  put(placed, portal(4.4, 6.8), VIADUCT.x, VIADUCT.deckY - 0.2, RAIL.portals[1] - 1.2, Math.PI);

  /* Town: temple, square, streets, houses */
  put(placed, temple(), TEMPLE.x, TOWN.y, TEMPLE.z);
  put(placed, paving(SQUARE.half * 2, SQUARE.half * 2, 2.5), SQUARE.x, TOWN.y + 0.03, SQUARE.z);
  put(placed, paving(SQUARE.x - SQUARE.half - BAZAAR.fromX + 8, 9, 1.8), (BAZAAR.fromX - 8 + SQUARE.x - SQUARE.half) / 2, TOWN.y + 0.02, BAZAAR.z);
  for (const [x, z] of [[SQUARE.x - 19, SQUARE.z - 19], [SQUARE.x + 19, SQUARE.z - 19], [SQUARE.x - 19, SQUARE.z + 19], [SQUARE.x + 19, SQUARE.z + 19]]) {
    put(placed, roundTree(r, 1.1), x, TOWN.y, z);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    put(placed, lamp(), SQUARE.x + Math.cos(a) * 15, TOWN.y, SQUARE.z + Math.sin(a) * 15);
  }

  const cell = 11.5;
  for (let cx = TOWN.minX + 6; cx < TOWN.maxX - 4; cx += cell) {
    for (let cz = TOWN.minZ + 6; cz < TOWN.maxZ - 4; cz += cell) {
      const x = cx + (r() - 0.5) * 2.5;
      const z = cz + (r() - 0.5) * 2.5;
      if (inSquare(x, z, 6) || onStreet(x, z)) continue;
      const rv = nearest(river, x, z);
      if (rv.d < river.halfWidth(rv.u) + 12) continue;
      if (Math.hypot(x - TEAHOUSE.x, z - TEAHOUSE.z) < 10) continue;
      if (low && r() < 0.35) continue;
      const nearSquare = inSquare(x, z, 20);
      const storeys = nearSquare || r() < 0.3 ? 2 : 1;
      put(placed, house(r, 5.2 + r() * 3, 5.2 + r() * 3, storeys), x, TOWN.y, z, Math.floor(r() * 4) * (Math.PI / 2));
    }
  }

  /* Bazaar stalls and the tea house */
  const stripes = ["#c8643b", "#2f6b4f", "#f0c873", "#3e6f9a"];
  let s = 0;
  for (let x = BAZAAR.fromX + 4; x < BAZAAR.toX - 1; x += 4.4) {
    put(placed, stall(r, stripes[s++ % stripes.length]), x, TOWN.y, BAZAAR.z - 3.4);
    put(placed, stall(r, stripes[s++ % stripes.length]), x, TOWN.y, BAZAAR.z + 3.4, Math.PI);
  }
  put(placed, pavilion(8), TEAHOUSE.x, TOWN.y, TEAHOUSE.z);
  put(placed, teaTable(), TEAHOUSE.x - 1.6, TOWN.y, TEAHOUSE.z);
  put(placed, teaTable(), TEAHOUSE.x + 1.8, TOWN.y, TEAHOUSE.z + 0.4, 0.3);
  const teaSeats = [[-1.6, -1.2, 0], [-1.6, 1.2, Math.PI], [-3, 0, Math.PI / 2], [-0.2, 0, -Math.PI / 2], [-2.7, -1.2, 0.5]] as const;
  teaSeats.forEach(([dx, dz, ry], i) => {
    put(placed, person(friendColours[i], skinTones[i % 4], true), TEAHOUSE.x + dx, TOWN.y + 0.2, TEAHOUSE.z + dz, ry);
  });
  put(placed, lamp(), TEAHOUSE.x - 5, TOWN.y, TEAHOUSE.z + 5);

  /* Townsfolk in the square and the bazaar, and the friends by the temple steps */
  for (let i = 0; i < (low ? 14 : 28); i++) {
    const inBazaar = i % 3 === 0;
    const x = inBazaar ? BAZAAR.fromX + 2 + r() * (BAZAAR.toX - BAZAAR.fromX) : SQUARE.x + (r() - 0.5) * SQUARE.half * 1.8;
    const z = inBazaar ? BAZAAR.z + (r() - 0.5) * 3 : SQUARE.z + (r() - 0.5) * SQUARE.half * 1.8;
    if (!inBazaar && Math.abs(x - TEMPLE.x) < 13 && Math.abs(z - TEMPLE.z) < 13) continue;
    put(placed, person(townColours[i % townColours.length], skinTones[i % 4]), x, TOWN.y, z, r() * 6);
  }
  const courtyard = [[-3, 0], [-1.6, 1.2], [-0.2, 0.2], [-1.4, -1.1], [1.1, -0.6]] as const;
  courtyard.forEach(([dx, dz], i) => {
    put(placed, person(friendColours[i], skinTones[i % 4]), TEMPLE.x - 6 + dx, TOWN.y, TEMPLE.z + 16 + dz, Math.PI + (r() - 0.5));
  });

  /* The ghat: steps, side walls, a pavilion and lamps; the friends shelter from the rain */
  const ghatTop = groundHeight(GHAT.x + GHAT.length + 4, GHAT.z);
  const top = GHAT.x + GHAT.length;
  put(placed, ghatSteps(GHAT.length, GHAT.width, 12, ghatTop + 1.1), top, ghatTop, GHAT.z);
  put(placed, pavilion(7.5), top + 4.5, ghatTop, GHAT.z);
  for (const dz of [-GHAT.width / 2 - 0.5, GHAT.width / 2 + 0.5]) put(placed, lamp(), top + 0.4, ghatTop, GHAT.z + dz);
  [[-1.2, -1.2], [0.4, -1.6], [1.4, -0.2], [0.2, 1.2], [-1.3, 0.9]].forEach(([dx, dz], i) => {
    put(placed, person(friendColours[i], skinTones[i % 4]), top + 4.5 + dx, ghatTop, GHAT.z + dz, -Math.PI / 2 + (r() - 0.5) * 0.8);
  });

  /* Floating things */
  floating.push({ pieces: heroBoat(), x: HERO_BOAT.x, z: HERO_BOAT.z, phase: 0, amp: 0.1 });
  movePieces(floating[0].pieces, HERO_BOAT.x, WATER_Y, HERO_BOAT.z, HERO_BOAT.heading);
  for (let i = 0; i < 3; i++) {
    const x = GHAT.x - 4.5 + (i % 2) * 1.5;
    const z = GHAT.z - 7 + i * 6.5;
    floating.push({ pieces: movePieces(countryBoat(r), x, WATER_Y, z, 0.1 + (r() - 0.5) * 0.3), x, z, phase: r() * 6, amp: 0.07 });
  }
  const marketU = nearest(river, MARKET.x, MARKET.z).u;
  const marketCentre = riverAt(marketU);
  const tangent = river.curve.getTangentAt(marketU);
  const heading = Math.atan2(-tangent.x, -tangent.z);
  const marketCount = low ? 12 : 22;
  for (let i = 0; i < marketCount; i++) {
    const along = (r() - 0.5) * MARKET.spread * 2.4;
    const across = (r() - 0.5) * MARKET.spread * 1.1;
    const x = marketCentre.x + tangent.x * along + tangent.z * across;
    const z = marketCentre.z + tangent.z * along - tangent.x * across;
    const rv = nearest(river, x, z);
    if (rv.d > river.halfWidth(rv.u) - 2.5) continue;
    if (floating.some((f) => Math.hypot(f.x - x, f.z - z) < 4.2)) continue;
    floating.push({ pieces: movePieces(marketBoat(r), x, WATER_Y, z, heading + (r() - 0.5) * 0.9), x, z, phase: r() * 6, amp: 0.06 });
  }
  const fx = marketCentre.x + tangent.z * 3;
  const fz = marketCentre.z - tangent.x * 3 + 6;
  floating.push({ pieces: movePieces(friendsBoat(), fx, WATER_Y, fz, heading + 0.25), x: fx, z: fz, phase: 1.3, amp: 0.06 });

  /* Nature */
  const clear = (x: number, z: number, room = 1) => {
    if (inSightLine(x, z, room)) return false;
    const rv = nearest(river, x, z);
    if (rv.d < river.halfWidth(rv.u) + 3.5) return false;
    if (nearest(creek, x, z).d < 4.5) return false;
    if (Math.abs(x - VIADUCT.x) < 12 && z > RAIL.portals[0] - 6 && z < RAIL.portals[1] + 6) return false;
    if (x > TOWN.minX - 6 && x < TOWN.maxX + 4 && z > TOWN.minZ - 4 && z < TOWN.maxZ + 6) return false;
    if (Math.abs(x - GHAT.x - GHAT.length) < 16 && Math.abs(z - GHAT.z) < 16) return false;
    if (Math.hypot(x - HERO_BOAT.x, z - HERO_BOAT.z) < 16) return false;
    return true;
  };

  // Homestead groves standing in the fields: trees, palms, a house or two, a haystack.
  const groves = low ? 14 : 26;
  for (let g = 0, tries = 0; g < groves && tries < 600; tries++) {
    const cx = -230 + r() * 440;
    const cz = -200 + r() * 420;
    const gr = ground(cx, cz);
    if (gr.height > 6 || gr.field < 0.5 || !clear(cx, cz, 1.4)) continue;
    g++;
    const size = 7 + r() * 7;
    const trees = (low ? 4 : 6) + Math.floor(r() * 5);
    for (let i = 0; i < trees; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * size;
      const x = cx + Math.cos(a) * d;
      const z = cz + Math.sin(a) * d;
      if (!clear(x, z)) continue;
      const kind = r();
      const pieces = kind < 0.55 ? roundTree(r, 0.9 + r() * 0.5) : kind < 0.75 ? palm(r, 0.9 + r() * 0.3) : kind < 0.9 ? betelPalm(r) : bush(r, 1.2);
      put(placed, pieces, x, groundHeight(x, z), z);
    }
    if (r() < 0.6) {
      const a = r() * Math.PI * 2;
      const x = cx + Math.cos(a) * size * 0.4;
      const z = cz + Math.sin(a) * size * 0.4;
      if (clear(x, z)) put(placed, house(r, 5 + r() * 2, 4.5 + r() * 2, 1), x, groundHeight(x, z), z, Math.floor(r() * 4) * (Math.PI / 2));
    }
    if (r() < 0.7) {
      const a = r() * Math.PI * 2;
      const x = cx + Math.cos(a) * (size + 5);
      const z = cz + Math.sin(a) * (size + 5);
      if (!clear(x, z)) continue;
      // Built either way, so the random sequence (and the rest of the world) stays the same.
      const stack = haystack(r);
      if (awayFromOpening(x, z)) put(placed, stack, x, groundHeight(x, z), z);
      else stack.forEach((p) => p.geo.dispose());
    }
  }

  // Palms along both river banks.
  const bankStep = low ? 20 : 13;
  const total = river.lengths[river.lengths.length - 1];
  for (let at = 0; at < total; at += bankStep) {
    const u = at / total;
    const p = river.curve.getPointAt(u);
    const t = river.curve.getTangentAt(u);
    for (const side of [-1, 1]) {
      const off = river.halfWidth(u) + 5 + r() * 5;
      const x = p.x + t.z * off * side + (r() - 0.5) * 3;
      const z = p.z - t.x * off * side + (r() - 0.5) * 3;
      if (!clear(x, z) || r() < 0.3) continue;
      put(placed, r() < 0.7 ? palm(r) : roundTree(r, 1), x, groundHeight(x, z), z);
    }
  }

  // Trees and rocks along the creek, and under the viaduct.
  for (let i = 0; i < creek.points.length; i += low ? 12 : 8) {
    const p = creek.points[i];
    for (const side of [-1, 1]) {
      const x = p.x + side * (6 + r() * 6);
      const z = p.z + (r() - 0.5) * 6;
      if (!clear(x, z) || r() < 0.25) continue;
      put(placed, r() < 0.7 ? roundTree(r, 0.8 + r() * 0.4) : bush(r, 1.1), x, groundHeight(x, z), z);
    }
    if (r() < 0.35) put(placed, rock(r, 0.6 + r() * 0.7), p.x + (r() - 0.5) * 7, groundHeight(p.x, p.z) - 0.2, p.z + (r() - 0.5) * 5);
  }

  // Shade trees over the tea gardens, and woods on the outer hills.
  for (let i = 0, n = 0; i < 2000 && n < (low ? 45 : 90); i++) {
    const x = -260 + r() * 520;
    const z = -260 + r() * 500;
    const gr = ground(x, z);
    if (gr.far > 0.2 || gr.field > 0.3 || !clear(x, z)) continue;
    if (gr.tea > 0.5) {
      if (r() < 0.75) continue;
      put(placed, tallTree(r, 0.7), x, gr.height, z);
    } else if (gr.height > 4) {
      put(placed, r() < 0.8 ? roundTree(r, 0.9 + r() * 0.5) : tallTree(r, 0.9), x, gr.height, z);
    } else continue;
    n++;
  }

  // Haystacks out in the open fields.
  for (let i = 0, n = 0; i < 300 && n < (low ? 6 : 14); i++) {
    const x = -200 + r() * 400;
    const z = -180 + r() * 380;
    const gr = ground(x, z);
    if (gr.field < 0.8 || !clear(x, z, 1.2)) continue;
    const stack = haystack(r);
    if (awayFromOpening(x, z)) put(placed, stack, x, gr.height, z);
    else stack.forEach((p) => p.geo.dispose());
    n++;
  }

  return {
    placed,
    floating,
    railway: { x: VIADUCT.x, y: VIADUCT.deckY, z0: RAIL.portals[0], z1: RAIL.portals[1] },
    anchors: [
      new THREE.Vector3(HERO_BOAT.x - 12, 12, HERO_BOAT.z + 2),
      new THREE.Vector3(VIADUCT.x, VIADUCT.deckY + 4, RAIL.viaduct[0] + 9),
      new THREE.Vector3(top + 4.5, ghatTop + 6.6, GHAT.z),
      new THREE.Vector3(TEMPLE.x - 7, TOWN.y + 3.2, TEMPLE.z + 16),
      new THREE.Vector3(TEAHOUSE.x - 1, TOWN.y + 6.2, TEAHOUSE.z),
      new THREE.Vector3(fx, 2.6, fz),
    ],
  };
}
