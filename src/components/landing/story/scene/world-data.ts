import * as THREE from "three";

/*
 * The valley's layout, shared by every part of the scene. Units are roughly metres; the camera starts
 * at +z and travels towards -z, where the sun rises. Everything here is plain data and pure functions,
 * computed once when the module loads.
 */

/** Seeded random numbers, so the valley looks the same on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/* ─── The trip's route ─────────────────────────────────────────────────────── */

/** Points of the trip through the valley, start to end (x, z). Indices are used below. */
const ROUTE_XZ: [number, number][] = [
  [0, 96], // 0 trailhead, the group sets off
  [7, 72], // 1 09:00 Osmani Airport
  [-9, 54], // 2 11:00 Shah Jalal Dargah
  [5, 36], // 3 15:00 Malnichhara tea walk
  [-6, 19], // 4 20:00 Dinner at Panshi
  [3, 2],
  [-5, -16],
  [0, -30], // 7 the ghat: Zero Point boat
  [14, -52], // 8 across the Piyain
  [30, -60], // 9 lunch by the river
  [14, -80],
  [-20, -94], // 11 Lalakhal
  [-12, -114],
  [16, -126], // 13 Ratargul
  [54, -160],
  [80, -200], // the road home, off into the distance
];

export const STOP_INDICES = { signposts: [1, 2, 3, 4], ghat: 7, stall: 9, lalakhal: 11, ratargul: 13 } as const;

export const routePoint = (i: number) => new THREE.Vector3(ROUTE_XZ[i][0], 0, ROUTE_XZ[i][1]);

export const routeCurve = new THREE.CatmullRomCurve3(
  ROUTE_XZ.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  false,
  "centripetal",
);

/** Arc-length share of the route (0..1) where each listed point sits. */
export function routeShareAt(index: number) {
  const samples = 400;
  const target = routePoint(index);
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const d = routeCurve.getPointAt(u).distanceToSquared(target);
    if (d < bestD) {
      bestD = d;
      best = u;
    }
  }
  return best;
}

/** The route sampled densely in xz, for distance queries. */
const ROUTE_SAMPLES = routeCurve.getSpacedPoints(260).map((p) => [p.x, p.z] as const);

function distanceToPolyline(x: number, z: number, points: readonly (readonly [number, number])[]) {
  let best = Infinity;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const len = dx * dx + dz * dz;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len));
    const px = ax + dx * t - x;
    const pz = az + dz * t - z;
    const d = px * px + pz * pz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export const distanceToRoute = (x: number, z: number) => distanceToPolyline(x, z, ROUTE_SAMPLES);

/* ─── Water ────────────────────────────────────────────────────────────────── */

export const WATER_LEVEL = -0.35;

/** The Piyain runs across the valley (along x) just past the ghat. */
export const riverZ = (x: number) => -41 + 3.5 * Math.sin(x * 0.045) + 2 * Math.sin(x * 0.11 + 1);
export const RIVER_HALF_WIDTH = 6.5;

export const LALAKHAL = { x: -46, z: -104, r: 16 } as const;
export const RATARGUL = { x: 44, z: -132, r: 19 } as const;

/** The little channel that runs past the riverside stall into the Piyain. */
export const channelCurve = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(52, 0, -78),
    new THREE.Vector3(42, 0, -66),
    new THREE.Vector3(34, 0, -54),
    new THREE.Vector3(30, 0, riverZ(30) - 2),
  ],
  false,
  "centripetal",
);
const CHANNEL_SAMPLES = channelCurve.getSpacedPoints(40).map((p) => [p.x, p.z] as const);
export const CHANNEL_HALF_WIDTH = 1.6;

/** How far a point is inside open water (positive = water). Used to carve the terrain and skip trees. */
export function waterDepth(x: number, z: number) {
  const river = RIVER_HALF_WIDTH - Math.abs(z - riverZ(x));
  const lake = LALAKHAL.r - Math.hypot(x - LALAKHAL.x, z - LALAKHAL.z);
  const swamp = RATARGUL.r - Math.hypot(x - RATARGUL.x, z - RATARGUL.z);
  const channel = CHANNEL_HALF_WIDTH - distanceToPolyline(x, z, CHANNEL_SAMPLES);
  return Math.max(river, lake, swamp, channel);
}

/* ─── Terrain ──────────────────────────────────────────────────────────────── */

/** Raw hill shape before the route and water flatten it. */
function hills(x: number, z: number) {
  const n =
    0.55 * Math.sin(x * 0.05 + 0.4) * Math.sin(z * 0.045 + 1.1) +
    0.35 * Math.sin(x * 0.09 + z * 0.04) +
    0.25 * Math.cos(x * 0.023 - z * 0.07) +
    0.42;
  const rise = 0.09 * Math.max(0, Math.abs(x) - 45);
  return 15 * Math.pow(Math.max(0, n), 1.25) + rise;
}

/** Ground height: low and flat along the route, hills either side, carved where there is water. */
export function terrainHeight(x: number, z: number) {
  const base = 0.45 * Math.sin(x * 0.07) * Math.cos(z * 0.06) + 0.35;
  const away = smoothstep(8, 36, distanceToRoute(x, z));
  let h = base + hills(x, z) * away;
  const water = waterDepth(x, z);
  if (water > -3.5) h = THREE.MathUtils.lerp(h, -1.8, smoothstep(-3.5, 1.5, water));
  return h;
}

export const TERRAIN = { minX: -190, maxX: 190, minZ: -300, maxZ: 190 } as const;

/* ─── Camera stops ─────────────────────────────────────────────────────────── */

/**
 * Camera path: one point per chapter plus two waypoints for the final pull-back (rise over Ratargul,
 * then back out to the opening view). `chapterPoint[i]` is the path index of chapter i.
 */
export const cameraPath = {
  positions: [
    [0, 26, 152],
    [13, 6.5, 100],
    [11, 7, 0],
    [-26, 13, -6],
    [56, 11, -38],
    [4, 13, -72],
    [30, 30, -112],
    [10, 46, 40],
    [0, 30, 160],
  ],
  targets: [
    [0, 6, 20],
    [-2, 2.5, 50],
    [-5, 2, -26],
    [8, 0, -42],
    [32, 1.5, -64],
    [-24, 1, -104],
    [40, 0, -150],
    [0, 4, -20],
    [0, 5, 10],
  ],
  chapterPoint: [0, 1, 2, 3, 4, 5, 8],
} as const;

/** Ground kept clear of trees and houses for the set pieces (x, z, radius). */
export const SET_PIECES = {
  start: { x: 0, z: 100, r: 7 },
  suggested: { x: -13, z: -23, r: 5 },
  ghatBoards: { x: -5, z: -28, r: 6 },
  stall: { x: 44, z: -58, r: 9 },
  settleBoard: { x: 33, z: -67, r: 4 },
  lalakhalStalls: { x: -29, z: -96, r: 9 },
  fairPriceBoard: { x: -22, z: -110, r: 4 },
} as const;

/** Distance from (x, z) to the segment a→b on the ground plane. */
const distanceToSegment = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax;
  const dz = bz - az;
  const s = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (ax + s * dx), z - (az + s * dz));
};

/** Close-up chapters (1–5) look low across the ground, so keep their line of sight clear too. */
const SIGHT_LINES = [1, 2, 3, 4, 5].map((i) => {
  const [ax, , az] = cameraPath.positions[i];
  const [bx, , bz] = cameraPath.targets[i];
  return [ax, az, bx, bz] as const;
});

/** Set pieces, plus room around every camera stop and along close-up sight lines. */
export const isClearing = (x: number, z: number, room = 1) =>
  Object.values(SET_PIECES).some((c) => Math.hypot(x - c.x, z - c.z) < c.r * room) ||
  cameraPath.positions.some(([cx, , cz]) => Math.hypot(x - cx, z - cz) < 14 * room) ||
  SIGHT_LINES.some(([ax, az, bx, bz]) => distanceToSegment(x, z, ax, az, bx, bz) < 4 * room);

/* ─── Light and weather per chapter ────────────────────────────────────────── */

export type Mood = {
  skyTop: string;
  skyHorizon: string;
  sun: string;
  /** Direction towards the sun. */
  sunDir: [number, number, number];
  sunSize: number;
  rays: number;
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  light: string;
  lightIntensity: number;
  cloud: string;
  rain: number;
  mist: number;
  /** 0 by day, 1 at dusk: lanterns, headlights, the lit route. */
  dusk: number;
};

/** Sunrise, morning, rain, clearing, midday, golden hour, dusk: one per chapter. */
export const moods: Mood[] = [
  {
    skyTop: "#86c3bd", skyHorizon: "#f7dfae", sun: "#fff6dc", sunDir: [0, 0.12, -1], sunSize: 0.03, rays: 1,
    fog: "#efdfbf", fogNear: 90, fogFar: 430, hemiSky: "#fff3dc", hemiGround: "#6f8f60", hemi: 1.5,
    light: "#ffe0ad", lightIntensity: 2.2, cloud: "#fff8ea", rain: 0, mist: 1, dusk: 0,
  },
  {
    skyTop: "#97cdcb", skyHorizon: "#eef0d6", sun: "#fffbe8", sunDir: [0.3, 0.42, -1], sunSize: 0.025, rays: 0.45,
    fog: "#e6ebd8", fogNear: 80, fogFar: 380, hemiSky: "#f8f6e6", hemiGround: "#6f8f60", hemi: 1.6,
    light: "#fff4dd", lightIntensity: 2.4, cloud: "#ffffff", rain: 0, mist: 0.15, dusk: 0,
  },
  {
    skyTop: "#76878d", skyHorizon: "#b6c0bc", sun: "#d9dfdc", sunDir: [0.3, 0.5, -1], sunSize: 0, rays: 0,
    fog: "#a7b2b0", fogNear: 30, fogFar: 240, hemiSky: "#c9d2d0", hemiGround: "#55684f", hemi: 1.5,
    light: "#d4dcdc", lightIntensity: 0.7, cloud: "#7a888c", rain: 1, mist: 0.6, dusk: 0,
  },
  {
    skyTop: "#9bd2d6", skyHorizon: "#eef3e4", sun: "#fffdf0", sunDir: [-0.4, 0.62, -1], sunSize: 0.022, rays: 0.3,
    fog: "#e2ebe2", fogNear: 70, fogFar: 380, hemiSky: "#f6f8ee", hemiGround: "#6f8f60", hemi: 1.6,
    light: "#fffaf0", lightIntensity: 2.4, cloud: "#ffffff", rain: 0, mist: 0.2, dusk: 0,
  },
  {
    skyTop: "#a6d5d0", skyHorizon: "#f3e9cd", sun: "#fff7e0", sunDir: [-0.6, 0.55, -0.8], sunSize: 0.022, rays: 0.3,
    fog: "#ebe8d6", fogNear: 70, fogFar: 380, hemiSky: "#fbf5e4", hemiGround: "#6f8f60", hemi: 1.6,
    light: "#fff1d6", lightIntensity: 2.4, cloud: "#fffbf0", rain: 0, mist: 0, dusk: 0,
  },
  {
    skyTop: "#a9cfca", skyHorizon: "#f6d69c", sun: "#ffe7b0", sunDir: [-0.85, 0.22, -0.5], sunSize: 0.03, rays: 0.6,
    fog: "#f0dcb4", fogNear: 70, fogFar: 380, hemiSky: "#ffeccc", hemiGround: "#6a8656", hemi: 1.45,
    light: "#ffd59a", lightIntensity: 2.3, cloud: "#fff1d8", rain: 0, mist: 0.15, dusk: 0,
  },
  {
    skyTop: "#2d3a55", skyHorizon: "#e29a63", sun: "#f8bb6e", sunDir: [0.12, 0.035, -1], sunSize: 0.035, rays: 0.55,
    fog: "#8a7c84", fogNear: 80, fogFar: 400, hemiSky: "#b7a3b4", hemiGround: "#384838", hemi: 1.0,
    light: "#ffad6e", lightIntensity: 1.2, cloud: "#e4b49c", rain: 0, mist: 0.45, dusk: 1,
  },
];

/** Where along the route (0..1) the lit part of the dotted line reaches in each chapter. */
export const routeLitByChapter = [0.02, 0.24, 0.36, 0.44, 0.52, 0.66, 1] as const;

/* ─── Palette for the things in the valley ─────────────────────────────────── */

export const colors = {
  tea: "#2f6b4f",
  softTea: "#7fb89a",
  marigold: "#f0c873",
  ink: "#1f1b16",
  paper: "#f7f4ee",
  road: "#e2cf9f",
  terracotta: "#c86a45",
  tin: "#aebbbf",
  wood: "#7a5d3e",
  darkWood: "#5a4430",
  cng: "#3d8a57",
  river: "#4fb0a3",
  lalakhal: "#33b3c0",
  swamp: "#4e8e86",
} as const;
