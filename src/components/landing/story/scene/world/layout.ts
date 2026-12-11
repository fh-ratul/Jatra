import * as THREE from "three";

/*
 * The storybook river country the story travels through. Units are roughly metres; +x is east,
 * -z is north (where the camera mostly looks), +y is up.
 */

/* ─── Small maths ──────────────────────────────────────────────────────────── */

/** Deterministic random numbers (mulberry32), so the world is identical on every load. */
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

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Smooth value noise in about -1..1. */
export function noise(x: number, z: number) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return (lerp(lerp(a, b, ux), lerp(c, d, ux), uz) - 0.5) * 2;
}

/* ─── Water ────────────────────────────────────────────────────────────────── */

export const WATER_Y = -0.3;

type Path = {
  curve: THREE.CatmullRomCurve3;
  points: THREE.Vector3[];
  /** Arc length from the start at each sampled point. */
  lengths: number[];
  halfWidth: (u: number) => number;
};

function makePath(points: [number, number][], halfWidth: (u: number) => number, samples: number): Path {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const pts = curve.getSpacedPoints(samples);
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { curve, points: pts, lengths, halfWidth };
}

/** The river: in from the south past the boat, north past the ghat and the town, out to the west. */
export const river = makePath(
  [
    [-34, 300], [-14, 180], [3, 100], [9, 42], [6, -10], [-8, -60], [-30, -102], [-64, -138],
    [-112, -166], [-175, -188], [-280, -200],
  ],
  (u) => 10.5 + 4.5 * smoothstep(0.45, 0.62, u),
  520,
);

/** A creek from the western hills into the river, under the viaduct. */
export const creek = makePath(
  [[-260, 12], [-170, 26], [-110, 14], [-64, 22], [-24, 30], [6, 32]],
  () => 2.6,
  200,
);

/** Distance to a path's centre line, and how far along it (0..1) the nearest point is. */
export function nearest(path: Path, x: number, z: number) {
  const { points } = path;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < points.length; i += 8) {
    const d = (points[i].x - x) ** 2 + (points[i].z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const lo = Math.max(0, best - 8);
  const hi = Math.min(points.length - 1, best + 8);
  for (let i = lo; i <= hi; i++) {
    const d = (points[i].x - x) ** 2 + (points[i].z - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return { d: Math.sqrt(bestD), u: best / (points.length - 1) };
}

/** Point on the river's centre line at `u`, on the water. */
export function riverAt(u: number) {
  const p = river.curve.getPointAt(u);
  return new THREE.Vector3(p.x, WATER_Y, p.z);
}

/* ─── Land ─────────────────────────────────────────────────────────────────── */

type Hill = readonly [x: number, z: number, radius: number, height: number];

/** Hand-placed hills. The first two flank the creek and carry the tea gardens and the viaduct. */
const HILLS: readonly Hill[] = [
  [-92, -46, 60, 31],
  [-88, 92, 58, 29],
  [-176, -70, 74, 42],
  [-186, 96, 72, 38],
  [-150, 210, 84, 30],
  [-40, 200, 50, 10],
  [182, -26, 84, 36],
  [196, 112, 84, 30],
  [168, -178, 86, 44],
  [96, 214, 66, 16],
  [-70, -214, 70, 30],
  [40, -236, 70, 26],
];

/** Blue mountains on the northern horizon. */
const MOUNTAINS: readonly Hill[] = (() => {
  const r = rng(91);
  return Array.from({ length: 16 }, (_, i) => {
    const x = -420 + i * 56 + (r() - 0.5) * 30;
    return [x, -330 - r() * 60, 64 + r() * 30, 58 + r() * 56] as const;
  });
})();

function bump([cx, cz, radius, height]: Hill, x: number, z: number) {
  const d2 = ((x - cx) ** 2 + (z - cz) ** 2) / (radius * radius);
  return d2 >= 1 ? 0 : height * (1 - d2) ** 2;
}

/** The town sits on a level terrace east of the river. */
export const TOWN = { minX: 30, maxX: 142, minZ: -168, maxZ: -44, y: 1.8 } as const;

export function townMask(x: number, z: number, margin = 10) {
  const dx = Math.max(TOWN.minX - x, x - TOWN.maxX, 0);
  const dz = Math.max(TOWN.minZ - z, z - TOWN.maxZ, 0);
  return 1 - smoothstep(0, margin, Math.hypot(dx, dz));
}

export const TERRAIN = { minX: -300, maxX: 300, minZ: -420, maxZ: 300 } as const;

/** The stone viaduct carrying the hill railway over the creek (chapter 2). */
export const VIADUCT = { x: -76, deckY: 19.5, width: 6 } as const;

/** Height before the water, town and railway are cut in: just the rolling land and the hills. */
function landHeight(x: number, z: number) {
  const h = 1.15 + noise(x * 0.03, z * 0.03) * 0.5 + noise(x * 0.09, z * 0.09) * 0.2;
  let hill = 0;
  for (const hillDef of HILLS) hill += bump(hillDef, x, z);
  let mountain = 0;
  for (const m of MOUNTAINS) mountain = Math.max(mountain, bump(m, x, z));
  return { h: h + hill + mountain, hill, mountain };
}

/**
 * The railway along x = VIADUCT.x: the viaduct spans the creek valley until the hills reach the
 * deck, then the line runs in a cutting until the hills are high enough for a tunnel.
 */
export const RAIL = (() => {
  const reach = (from: number, step: number, level: number) => {
    let z = from;
    while (Math.abs(z - from) < 170 && landHeight(VIADUCT.x, z).h < level) z += step;
    return z;
  };
  return {
    viaduct: [reach(20, -0.5, VIADUCT.deckY - 0.6) - 2, reach(20, 0.5, VIADUCT.deckY - 0.6) + 2] as const,
    portals: [reach(20, -0.5, VIADUCT.deckY + 9), reach(20, 0.5, VIADUCT.deckY + 9)] as const,
  };
})();

export type Ground = {
  height: number;
  /** Tea rows on the western hills (0..1). */
  tea: number;
  /** Paddy and mustard fields on the flat floodplain (0..1). */
  field: number;
  /** Sand and mud along the water (0..1). */
  bank: number;
  /** 0 near the action, rising to 1 on the far mountains (for colour). */
  far: number;
};

export function ground(x: number, z: number): Ground {
  const land = landHeight(x, z);
  let h = land.h;
  const { hill, mountain } = land;

  const town = townMask(x, z);
  h = lerp(h, TOWN.y, town);

  // The railway cutting between the viaduct and the tunnel mouths.
  if (z > RAIL.portals[0] - 1 && z < RAIL.portals[1] + 1) {
    const cut = 1 - smoothstep(3.6, 11, Math.abs(x - VIADUCT.x));
    if (cut > 0) h = lerp(h, Math.min(h, VIADUCT.deckY - 0.4), cut);
  }

  const r = nearest(river, x, z);
  const hw = river.halfWidth(r.u);
  // Hills keep back from the river; the floodplain beside it is low and level.
  h = lerp(Math.min(h, 1.3 + town * 0.5), h, smoothstep(hw + 4, hw + 34, r.d));
  const riverBank = smoothstep(hw - 3, hw + 4, r.d);
  h = lerp(-2.6, h, riverBank);

  const c = nearest(creek, x, z);
  const creekBank = smoothstep(creek.halfWidth(c.u) - 1, creek.halfWidth(c.u) + 3.5, c.d);
  h = lerp(-1.4, h, creekBank);

  const bank = Math.max(1 - smoothstep(hw + 1, hw + 5, r.d), 1 - smoothstep(3, 5.5, c.d)) * (h < 2.2 ? 1 : 0);
  const tea = x < -30 && hill > 5 ? smoothstep(5, 9, hill) * (1 - smoothstep(30, 34, hill)) : 0;
  const field =
    (1 - town) *
    smoothstep(hw + 9, hw + 16, r.d) *
    smoothstep(6, 10, c.d) *
    (1 - smoothstep(1.6, 3.2, hill)) *
    (1 - smoothstep(0, 2, mountain));
  const far = smoothstep(20, 70, mountain);
  return { height: h, tea, field, bank, far };
}

export const groundHeight = (x: number, z: number) => ground(x, z).height;

/* ─── Places ───────────────────────────────────────────────────────────────── */

/** The hero boat with the patched sail (chapter 1), moored mid-river south of the creek. */
export const HERO_BOAT = { x: 3.2, z: 64, heading: Math.PI * 0.02 } as const;

/** Stone steps down to the river on the east bank (chapter 3). */
export const GHAT = { x: 13, z: -22, length: 14, width: 18 } as const;

/** The temple in the middle of the town square (chapter 4). */
export const TEMPLE = { x: 82, z: -100 } as const;
export const SQUARE = { x: 82, z: -100, half: 25 } as const;

/** The bazaar street from the square down to the river, with the tea house at its end (chapter 5). */
export const BAZAAR = { z: -100, fromX: 34, toX: 57 } as const;
export const TEAHOUSE = { x: 38, z: -88 } as const;

/** Boats crowding a wide bend of the river (chapter 6). */
export const MARKET = { x: -46, z: -120, spread: 16 } as const;

/* ─── Camera ───────────────────────────────────────────────────────────────── */

/**
 * One stop per chapter plus waypoints for the longer flights. `chapterPoint[i]` is the index of
 * chapter i's stop. Each stop frames one subject, large, like a postcard.
 */
export const cameraPath = {
  positions: [
    [17, 3.6, 100],
    [-150, 22, 50],
    [-3, 7, 2],
    [54, 24, -56],
    [22, 44, -64],
    [-20, 11, -97],
    [-10, 60, 0],
    [36, 82, 210],
  ],
  targets: [
    [2, 14.5, 54],
    [-72, 13, 18],
    [23, 3.2, -23],
    [86, 9, -102],
    [48, 0, -110],
    [-48, 0.5, -124],
    [-30, 0, -100],
    [-6, 6, -40],
  ],
  chapterPoint: [0, 1, 2, 3, 4, 5, 7],
} as const;

/** Places trees must keep clear of: each camera stop and its line of sight. */
export function inSightLine(x: number, z: number, room = 1) {
  const { positions, targets, chapterPoint } = cameraPath;
  for (const i of chapterPoint.slice(0, 6)) {
    const [ax, , az] = positions[i];
    const [bx, , bz] = targets[i];
    const dx = bx - ax;
    const dz = bz - az;
    const s = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 0.85);
    if (Math.hypot(x - (ax + s * dx), z - (az + s * dz)) < (5 + s * 6) * room) return true;
    if (Math.hypot(x - ax, z - az) < 12 * room) return true;
  }
  return false;
}

/* ─── Light and weather ────────────────────────────────────────────────────── */

/** Direction towards the key light: from the south-west, fairly low, so the stops are front lit with long shadows. */
export const KEY_LIGHT = new THREE.Vector3(-0.5, 0.72, 0.62).normalize();

/** Shadows are sharp around what each chapter frames: centre (x, z) and half-size. */
export const shadowFrames: readonly (readonly [number, number, number])[] = [
  [2, 50, 46],
  [-74, 16, 62],
  [18, -20, 40],
  [80, -96, 52],
  [52, -106, 60],
  [-44, -118, 46],
  [0, -40, 210],
];

export type Mood = {
  skyTop: string;
  skyHorizon: string;
  sun: string;
  /** Where the sun sits in the sky (the light itself stays at KEY_LIGHT). */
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
  water: string;
  rain: number;
  /** 0 by day, 1 at golden hour: windows and lamps glow. */
  dusk: number;
};

/** Sunrise, morning, rain, midday, warm afternoon, late afternoon, golden hour. */
export const moods: Mood[] = [
  {
    skyTop: "#6fb5b6", skyHorizon: "#f6dfaa", sun: "#fff4d6", sunDir: [-0.3, 0.46, -1], sunSize: 0.028, rays: 1,
    fog: "#eedfb9", fogNear: 120, fogFar: 520, hemiSky: "#fff0d2", hemiGround: "#7d9a5c", hemi: 1.25,
    light: "#ffe2b0", lightIntensity: 2.35, cloud: "#fff6e2", water: "#4cb3aa", rain: 0, dusk: 0,
  },
  {
    skyTop: "#7cc0c4", skyHorizon: "#eef0d4", sun: "#fffbe8", sunDir: [0.5, 0.5, -1], sunSize: 0.022, rays: 0.35,
    fog: "#e4ebd6", fogNear: 170, fogFar: 640, hemiSky: "#f8f6e6", hemiGround: "#7d9a5c", hemi: 1.3,
    light: "#fff2d8", lightIntensity: 2.45, cloud: "#ffffff", water: "#4fb7ae", rain: 0, dusk: 0,
  },
  {
    skyTop: "#6d7f86", skyHorizon: "#b4bfbb", sun: "#d9dfdc", sunDir: [0.3, 0.5, -1], sunSize: 0, rays: 0,
    fog: "#a3afad", fogNear: 40, fogFar: 300, hemiSky: "#c9d2d0", hemiGround: "#5b6e55", hemi: 1.45,
    light: "#d6dddc", lightIntensity: 0.9, cloud: "#8b989b", water: "#5f9a94", rain: 1, dusk: 0,
  },
  {
    skyTop: "#86c8cc", skyHorizon: "#eef3e2", sun: "#fffdf0", sunDir: [-0.4, 0.62, -1], sunSize: 0.02, rays: 0.25,
    fog: "#e2ebe0", fogNear: 170, fogFar: 640, hemiSky: "#f6f8ee", hemiGround: "#7d9a5c", hemi: 1.3,
    light: "#fff8ea", lightIntensity: 2.5, cloud: "#ffffff", water: "#4cb6ae", rain: 0, dusk: 0,
  },
  {
    skyTop: "#8fcbc6", skyHorizon: "#f3e8c8", sun: "#fff6dc", sunDir: [-0.6, 0.55, -0.8], sunSize: 0.02, rays: 0.25,
    fog: "#ebe6d0", fogNear: 170, fogFar: 640, hemiSky: "#fbf4e2", hemiGround: "#7d9a5c", hemi: 1.3,
    light: "#fff0d2", lightIntensity: 2.5, cloud: "#fffbf0", water: "#4ab3ab", rain: 0, dusk: 0,
  },
  {
    skyTop: "#93c9c2", skyHorizon: "#f5d9a2", sun: "#ffe8b4", sunDir: [-0.8, 0.3, -0.6], sunSize: 0.026, rays: 0.5,
    fog: "#efdcb6", fogNear: 170, fogFar: 640, hemiSky: "#ffecca", hemiGround: "#748f55", hemi: 1.25,
    light: "#ffdca6", lightIntensity: 2.4, cloud: "#fff1d8", water: "#45aea6", rain: 0, dusk: 0.15,
  },
  {
    skyTop: "#5d8fa0", skyHorizon: "#f3b878", sun: "#ffd89a", sunDir: [-0.2, 0.14, -1], sunSize: 0.034, rays: 0.9,
    fog: "#e9bf8e", fogNear: 200, fogFar: 820, hemiSky: "#ffd9b0", hemiGround: "#5f7448", hemi: 1.1,
    light: "#ffbf7a", lightIntensity: 2.2, cloud: "#ffe0bb", water: "#4f9fa0", rain: 0, dusk: 1,
  },
];

/* ─── Palette ──────────────────────────────────────────────────────────────── */

export const palette = {
  tea: "#2f6b4f",
  marigold: "#f0c873",
  terracotta: "#c8643b",
  roof: "#cf6a3f",
  roofDark: "#b3542f",
  stone: "#e8d5b0",
  stoneLight: "#f2e5c8",
  temple: "#cf7148",
  templeDark: "#a65232",
  wood: "#7a5536",
  darkWood: "#4e3523",
  straw: "#d4a660",
  ink: "#2a2420",
  window: "#4a3b33",
  trunk: "#6e5440",
} as const;
