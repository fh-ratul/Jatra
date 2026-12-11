/* Jatra — the engine (after uberdesigner's "Liberty"; the night salon has fireflies where it had snow).

   The salon is a real 3D scene (js/hall.js): red walls, a long skylight, a parquet floor. At its far end, in a heavy
   gilded frame, hangs Delacroix's Liberty Leading the People. Scrolling glides the camera down the room and on into the
   painting, which comes alive as a film; the film runs back through history, from the barricade in Paris in 1830 to the
   Alps in 1800, and ends on David's Napoleon Crossing the Alps. The camera comes back out of it into the same salon in
   winter, Napoleon now in the gilded frame and snow drifting under the skylight; scrolling on brings the warm day and
   Liberty back: a circle.

   three.js r186, WebGLRenderer. No build step. */
import * as THREE from './vendor/three.module.min.js';
import { buildContent } from './content3d.js?v=3';
import { buildHall } from './hall.js?v=3';

/* ---------- The view, in the pixels of a 2688 x 1520 picture taken from where the visitor stands ---------- */
const PLATE = { w: 2688, h: 1520 };
const EYE = { px: 1344, py: 1140, f: 2400 };       // the principal point and the focal length of that picture
const FLOOR_V = 1265;                               // where the end wall meets the floor
const AP = { l: 864, t: 600, r: 1824, b: 1140 };    // the canvas (the film's frame, 16:9) on the end wall, hung low enough that the skylight shows above it
const WINDOW_DEPTH = 450;                           // inside the film the picture stands this far behind the wall
const HUNG = 1.004;                                 // the painting on the wall is drawn this much larger than its opening

/* World units are those pixels at the depth of the end wall (about 8 mm). The eye is the origin, looking down -z. */
const F = EYE.f;
const X = (u) => u - EYE.px;
const Y = (v) => EYE.py - v;
const FLOOR_Y = Y(FLOOR_V);
const ap = { l: X(AP.l), r: X(AP.r), t: Y(AP.t), b: Y(AP.b) };
ap.w = ap.r - ap.l; ap.h = ap.t - ap.b; ap.cx = (ap.l + ap.r) / 2; ap.cy = (ap.t + ap.b) / 2;
/* The salon (js/hall.js): its half-width, the top of the marble skirting, the underside of the cornice, the flat of the
   ceiling (the cove rises to it), the skylight's half-width and the height of its glass, the gilded frame's width. */
const ROOM = { half: 780, skirt: -85, cornice: 610, ceiling: 730, sky: 470, glass: 810, frame: 46 };

const $ = (s) => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const sstep = (a, b, v) => smooth(clamp((v - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;
const hermite = (a, m0, m1) => (a * a * a - 2 * a * a + a) * m0 + (-2 * a * a * a + 3 * a * a) + (a * a * a - a * a) * m1;   // 0 → 1 with given end slopes

/* ---------- Timeline, in seconds of scroll ---------- */
const FILM_AT_PORTAL = 36;   // the frame of chapter I on which the dive ends and the film is entered
const FILM_ORIGIN = 0;       // the frame the texts and the sound of chapter I count their seconds from
const CH1_END = 242, CH2_END = 259;   // the last frame of each chapter (chapter II starts on the last frame of chapter I)
const LENS = 0.45;           // on the way out (and inside the film): how much wider the lens is at the painting than across the room. The way in keeps one lens: a lens that widens as the camera closes in reads as a zoom out
/* The way out keeps to the axis of the room. The camera sinks to just above the floor, runs along it, then climbs
   over the rope and up to the painting. Shares are of the way to the wall (0 the start, 1 the wall). */
const FLIGHT = { low: 40, lowBy: 0.2, climbFrom: 0.44, climbTo: 0.95, tilt: 0.85, rise: 18 * Math.PI / 180 };
const flightDrop = (e, line) => lerp(lerp(0, FLOOR_Y + FLIGHT.low, sstep(0, FLIGHT.lowBy, e)), line, sstep(FLIGHT.climbFrom, FLIGHT.climbTo, e)) - line;   // how far below its old line (a steady climb) the camera is
/* ===== THE WAY IN (self-contained: DIVE, GLIDE, glideShare, wakeFrame, RATE.ch1, divePose, the 'in' branches of
   update(), and FILM_SPILL in the shaders) =====
   A steady drone glide down the axis of the room, one lens all the way: the camera's distance to the wall falls
   evenly (after a soft start, `ease`), so the painting only ever grows on screen, gently faster as it nears. It dips low
   over the floor, rises evenly to the height of the painting's middle and keeps its eye on that middle the whole way. No
   roll, no swing to the side. Once the painting fills the screen the camera follows the film's own camera
   (FILM_IN_PAINTING) so that on the last moment it frames exactly the film's frame FILM_AT_PORTAL.
   From share `wake` of the part the painting has already come alive on the wall: the film's first frames play on it,
   each laid exactly where it belongs, and the film opens out of the middle in spreading blots that go on past the
   gilded frame and the red wall (FILM_SPILL), so the moving picture outgrows its frame and
   has taken over the wall before the camera arrives. */
const DIVE = {
  by: 1.2321,                // how many times larger than the screen the painting is when the film takes over (the zoom of FILM_AT_PORTAL)
  focus: [0.5166, 0.8504],   // the point of the painting the film pushes in on (0…1 from the left, 0…1 from the bottom): where the dive is shown by enlarging the picture instead (reduced motion)
  push: 0.0109,              // how fast the film is moving in on FILM_AT_PORTAL (the logarithm of its growth, per frame)
  wake: 0.6,                 // share of the way in at which the film starts to play on the wall
  reveal: [0.62, 0.76],      // shares of the way in over which the blots open over the film's own frame…
  spill: 1.9, spillBy: 0.9,  // …and how far they then spread past it, onto the wall (1: just the frame), by this share (before the painting fills the screen)
  wakePace: 0.6,             // how fast the film sets off on the wall, against its average pace there
};
const GLIDE = { ease: 0.25, low: -30, lowAt: 0.22 };   // the soft start (share of the way in), how far below eye height it skims and where it is lowest (share of the way to the wall)
const glideShare = (u) => (u < GLIDE.ease ? u * u / (2 * GLIDE.ease) : u - GLIDE.ease / 2) / (1 - GLIDE.ease / 2);   // share of the distance covered: speeding up softly, then steady
/* How fast the film must arrive on the wall so that at the end it grows exactly as fast as the camera closes in
   (worked out for a painting that fills the screen 873 units from the wall, as it does on any screen within a percent:
   view.fill / 1.003 at 1440 x 900 for this room's `ap`). */
DIVE.handPace = (() => {
  const end = 873 * 1.004 / DIVE.by, rate = (EYE.f - end) / end / (1 - GLIDE.ease / 2);   // the camera's ln-zoom per share of the part, at the end
  return rate / (DIVE.push * FILM_AT_PORTAL / (1 - DIVE.wake));
})();
/* The film's frame on the wall at share u of the way in (before `wake` it is frame 0, the painting as it is). */
const wakeFrame = (u) => FILM_AT_PORTAL * hermite(clamp((u - DIVE.wake) / (1 - DIVE.wake)), DIVE.wakePace, DIVE.handPace);
const SWAP_OUT = [0.42, 0.86];   // on the way out the film's last frame is exchanged for the painting while it is small on screen
const PULL_OUT = 0;              // how fast the film is still pulling back on its last frame, per second. Measured: it is still pushing in, slowly (0.02 a second); RATE.ch2 slows its last second to a near stop, so the camera sets off from rest
const FILM = { w: 854, h: 480 }; // the unit REG_OUT is measured in
/* painting = s × film + t (in film pixels): how the film's last frame sits on the last painting. The painting is that
   frame, so it is exact. */
const REG_OUT = { s: 1, tx: 0, ty: 0 };
/* Frames per frame of scroll, by film frame, where a stretch of the film needs it. Chapter I takes over from the dive
   at the pace the dive arrived at, and eases to the film's own pace over a second and a half. */
const RATE = {
  ch2: (f) => 1 / (1 + 1.4 * sstep(CH2_END - 30, CH2_END, f)),   // the last second and a quarter of Napoleon is drawn out, so the film comes to rest before the camera draws back
  ch1: (f) => 1 + (FILM_AT_PORTAL * DIVE.handPace / ((1 - DIVE.wake) * SEGS[1].dur * 24) - 1) * (1 - sstep(FILM_AT_PORTAL, FILM_AT_PORTAL + 36, f)),
};
/* On an upright screen only the middle of the film is in view. Where the subject of a scene stands to one side,
   the picture is slid across to it: [film frame, the point of the frame's width that is brought to the centre]. */
const FOCUS = {
  ch1: [[40, 0.5], [70, 0.53], [100, 0.55], [112, 0.5], [150, 0.42], [200, 0.5], [242, 0.5]],   // Liberty and her flag, then the quay and the bridge on the left
  ch2: [[0, 0.5], [60, 0.5], [130, 0.46], [200, 0.45], [235, 0.5]],                             // the soldiers in the snow; Napoleon in the middle before the way out
};
const SEGS = [
  { id: 'hero', dur: 0.4 },                                                            // the room at rest: a touch of scroll and the camera is on its way
  { id: 'in', dur: 10 },                                                               // the flight across the room, and on into the painting
  { id: 'ch1', dur: (CH1_END - FILM_AT_PORTAL) / 24, film: 0, from: FILM_AT_PORTAL, to: CH1_END, origin: FILM_ORIGIN },
  { id: 'ch2', dur: CH2_END / 24, film: 1, from: 0, to: CH2_END },
  { id: 'out', dur: 5.5 },                                                             // back out of the painting, into the salon in winter
  { id: 'finale', dur: 6.4 },                                                          // the salon in winter, at rest
  { id: 'return', dur: 5.5 },                                                          // the warm day and Liberty come back; ends exactly as 'hero' begins
];
/* Where each of the film's first frames sits in the painting (tools/film_in_painting.py): [frame, how many times the
   film's camera has moved in, then the part of the painting the frame shows: left, top, width, height, as shares of it].
   Frame 0 is the painting itself. (A smooth curve through the measurements, which scatter a little from frame to frame.) */
const FILM_IN_PAINTING = [[0, 1.0000, 0.0000, 0.0000, 1.0000, 1.0000], [4, 1.0082, 0.0036, 0.0015, 0.9918, 0.9918], [8, 1.0196, 0.0089, 0.0032, 0.9808, 0.9808], [12, 1.0345, 0.0160, 0.0053, 0.9666, 0.9666], [16, 1.0536, 0.0248, 0.0079, 0.9492, 0.9492], [20, 1.0772, 0.0356, 0.0110, 0.9284, 0.9284], [24, 1.1060, 0.0482, 0.0146, 0.9042, 0.9042], [28, 1.1408, 0.0628, 0.0187, 0.8765, 0.8765], [32, 1.1825, 0.0792, 0.0232, 0.8456, 0.8456], [36, 1.2321, 0.0973, 0.0282, 0.8116, 0.8116]];
function filmInPainting(p) {   // …for any moment between them
  const T = FILM_IN_PAINTING; let i = 1;
  while (i < T.length - 1 && T[i][0] < p) i++;
  const a = T[i - 1], b = T[i], k = clamp((p - a[0]) / (b[0] - a[0]));
  return [lerp(a[2], b[2], k), lerp(a[3], b[3], k), lerp(a[4], b[4], k), lerp(a[5], b[5], k)];
}
function frameMovedIn(zoom) {   // the frame on which the film's camera has moved in this far
  const T = FILM_IN_PAINTING; let i = 1;
  while (i < T.length - 1 && T[i][1] < zoom) i++;
  const a = T[i - 1], b = T[i];
  return lerp(a[0], b[0], clamp((zoom - a[1]) / (b[1] - a[1])));
}
/* A film part keeps a clock: the moment (in film frames of scroll) at which each of its frames is on screen. */
for (const g of SEGS) {
  if (g.film == null) continue;
  const rate = RATE[g.id] || (() => 1);
  g.clock = new Float32Array(g.to - g.from + 1);
  for (let i = 1; i < g.clock.length; i++) g.clock[i] = g.clock[i - 1] + 1 / rate(g.from + i - 0.5);
  g.dur = g.clock[g.clock.length - 1] / 24;
}
/* The film frame on screen `sec` seconds into a film part, and the other way round. */
function frameAt(g, sec) {
  const c = g.clock, x = sec * 24;
  let lo = 0, hi = c.length - 1;
  if (x >= c[hi]) return g.to;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (c[mid] <= x) lo = mid; else hi = mid; }
  return g.from + lo + (x - c[lo]) / (c[hi] - c[lo]);
}
function secondsAt(g, frames) {   // `frames` film frames into the part → seconds of scroll
  const c = g.clock, n = c.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(frames)));
  return (c[i] + (c[i + 1] - c[i]) * (frames - i)) / 24;
}
let T_TOTAL = 0;
for (const g of SEGS) { g.start = T_TOTAL; T_TOTAL += g.dur; }
/* A moment on the timeline, in seconds: `sec` seconds into the part `id`. Inside a film `sec` counts seconds of
   film (24 frames each) from its origin, so a text set to 5.9 comes up on that frame. */
const moment = (id, sec = 0) => { const g = SEGS.find((x) => x.id === id); return g.start + (g.clock ? secondsAt(g, Math.max(0, sec * 24 - (g.from - (g.origin ?? g.from)))) : sec); };
const run = (a, m0, m1) => { const a3 = a * a * a, a4 = a3 * a, a5 = a4 * a;   // 0 → 1 with given end slopes, starting and stopping without a jerk
  return (a - 6 * a3 + 8 * a4 - 3 * a5) * m0 + (10 * a3 - 15 * a4 + 6 * a5) + (-4 * a3 + 7 * a4 - 3 * a5) * m1; };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const phone = matchMedia('(max-width: 767px), (orientation: landscape) and (max-height: 560px)');   // the phone layout (css/hero3d-responsive.css)
const smallScreen = !finePointer && Math.min(screen.width, screen.height) < 600;   // a phone: it gets the films at 720p and a lighter room

/* ---------- Renderer ---------- */
const canvas = $('#gl');
let renderer;
try {
  // The canvas itself is not smoothed: the room is drawn into its own picture and smoothed there, and the film is one
  // flat picture. (A smoothed canvas holds four times the memory and is resolved on every frame.)
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('#noGl').classList.add('is-on');
  throw e;
}
renderer.setClearColor(0x0f0b08, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera();   // its projection is set by hand every frame (an off-axis, "shift lens" frustum)
camera.matrixAutoUpdate = true;
camera.rotation.order = 'YXZ';   // turn, then look up or down, then roll: as a drone does

/* ---------- Shaders ---------- */
const NOISE = /* glsl */`
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;
const WORLD_VERT = /* glsl */`
  varying vec3 vWorld; varying vec2 vUv;
  void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const OUT = /* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const f1 = (v) => Number(v).toFixed(4);

/* The end wall, as it is painted. Everything on it is worked out in the same coordinates as the painting (shares of
   its width from the left and of its height from the bottom; beyond 0…1 off its edges), by the painting's own shader
   and by the wall's, so the two meet without a seam, and the film can spread from the canvas over the frame and the
   wall on the way in. The canvas hangs in a heavy carved gilded frame (its relief and its gold are worked out here,
   lit from the skylight: a deep sight edge, a hollow, a big leaf-carved torus, an ogee and an outer bead, with
   cartouches at the corners and in the middle of each side), on a deep red wall. Liberty by day, Napoleon in winter,
   exchanged behind a ragged front (uPaint); the wall and the frame are lit as the salon is: warm daylight, or the cold
   blue-grey of a winter skylight (uNight). */
const END_WALL = /* glsl */`
  uniform sampler2D tPlaster; uniform float uPaint, uNight, uPicDim;
  const vec2 QUAD = vec2(${f1(ap.w * HUNG)}, ${f1(ap.h * HUNG)});
  const float FW = ${f1(ROOM.frame)};                          // the frame's width
  const vec3 RED = vec3(0.30, 0.035, 0.03);                    // the wall's colour (linear)
  const vec3 GOLD = vec3(0.78, 0.53, 0.2);
  const float CORNER_AO = 0.15, CORNER_R = 60.0;   // the darkening into the corners: how much, over how far
  vec2 wallWorld(vec2 q) { return vec2(${f1(ap.cx)} + (q.x - 0.5) * QUAD.x, ${f1(ap.cy)} + (q.y - 0.5) * QUAD.y); }
  vec3 skyTone() { return mix(vec3(1.0), vec3(0.58, 0.66, 0.8), uNight); }   // the colour of the light from the skylight
  vec3 wallLight(vec2 w) {   // lit as the 3D side walls are (matched at the corners on a dense grid): a little darker down by the
                             // skirting, darkening softly into the two corners, and only very slightly just under the cornice
    float k = 0.84 + 0.12 * smoothstep(100.0, 480.0, w.y) - 0.1 * (1.0 - smoothstep(${f1(ROOM.skirt)}, ${f1(ROOM.skirt + 160)}, w.y));
    float corner = ${f1(ROOM.half)} - abs(w.x);
    k *= (1.0 - CORNER_AO * exp(-corner / CORNER_R)) * (1.0 - 0.1 * exp(-(${f1(ROOM.cornice)} - w.y) / 30.0));
    return skyTone() * k * mix(1.0, 0.37, uNight);
  }
  vec3 picLight(vec2 w) {   // the paintings: by day as they are; in winter cooler and dimmer
    return mix(vec3(1.0), vec3(0.6, 0.66, 0.78) * (0.92 + 0.1 * smoothstep(0.0, 540.0, w.y)), uPicDim);
  }
  float nightFront(vec2 q) {   // 0 where the day's painting is, 1 where the winter's is
    float rr = length((q - 0.5) * vec2(1.0, 0.6)) * 2.0 + (fbm(q * 5.0) - 0.5) * 0.6;
    float front = mix(2.7, -0.6, uPaint);
    return smoothstep(front - 0.15, front + 0.15, rr);
  }
  float bump(float t, float c, float r) { float x = (t - c) / r; return x * x < 1.0 ? (1.0 - x * x) * (1.0 - x * x) : 0.0; }
  float frameHeight(float t, float s, vec2 corner) {   // the relief across the frame (t 0 at the canvas, 1 at the wall) and along it (s, units)
    float h = 0.55 * (1.0 - t) + 0.22 * bump(t, 0.035, 0.035) - 0.18 * bump(t, 0.17, 0.11) + 0.62 * bump(t, 0.45, 0.2) + 0.28 * bump(t, 0.76, 0.1) + 0.16 * bump(t, 0.93, 0.05);
    float leaf = sin((s / 15.0 + t * 2.2) * 6.2832) * 0.5 + 0.5;   // the carved torus: leaves wound round it
    h += 0.11 * bump(t, 0.45, 0.17) * (leaf * leaf - 0.4);
    h += 0.04 * bump(t, 0.76, 0.08) * sin(s / 5.0 * 6.2832);        // a row of beads on the ogee
    float cart = exp(-dot(corner, corner) / 1500.0);              // cartouches at the corners and the middles
    h += cart * (0.55 + 0.25 * sin(length(corner) * 0.35) - 0.2 * t);
    return h;
  }
  float canvasShade(vec2 q) {   // the frame's shadow on the canvas: deeper under its top edge, the light being above
    vec2 inside = min(q, 1.0 - q) * QUAD;
    return 1.0 - 0.34 * exp(-inside.y / 9.0) * step(0.5, q.y) - 0.12 * exp(-min(inside.x, inside.y) / 5.0);
  }
  vec4 endWall(vec2 q, float night) {   // the colour of the wall at q, lit, and how much of the painting it covers there
    vec2 w = wallWorld(q);
    vec3 wall = RED * (0.78 + 0.44 * texture2D(tPlaster, w / 700.0).r);
    vec2 o = max(-q, q - 1.0) * QUAD; float out1 = max(o.x, o.y), ab = max(fwidth(out1), 1e-4);
    // the frame's shadow on the wall, thrown down and a little to the sides by the light from above
    vec2 os = max(-(q - vec2(0.0, 14.0 / QUAD.y)), (q - vec2(0.0, 14.0 / QUAD.y)) - 1.0) * QUAD;
    float sh = max(os.x, os.y);
    wall *= 1.0 - 0.55 * exp(-max(sh - FW, 0.0) / 16.0) * step(FW - 2.0, out1);
    vec3 c = wall * wallLight(w);
    if (out1 > -1.0 && out1 < FW + 1.0) {
      float t = clamp(out1 / FW, 0.0, 1.0);
      bool sides = o.x > o.y;
      vec2 nOut = sides ? vec2(sign(q.x - 0.5), 0.0) : vec2(0.0, sign(q.y - 0.5));
      float s = sides ? w.y : w.x;
      vec2 cq = (q - 0.5) * QUAD;   // from the canvas's middle
      vec2 corner = vec2(abs(cq.x) - QUAD.x * 0.5 - FW * 0.45, abs(cq.y) - QUAD.y * 0.5 - FW * 0.45);
      vec2 mid = sides ? vec2(abs(cq.x) - QUAD.x * 0.5 - FW * 0.45, cq.y) : vec2(cq.x, abs(cq.y) - QUAD.y * 0.5 - FW * 0.45);
      vec2 cn = dot(corner, corner) < dot(mid, mid) ? corner : mid * vec2(1.0, 1.0);
      float e = 0.02, h = frameHeight(t, s, cn);
      float dt = (frameHeight(t + e, s, cn) - frameHeight(t - e, s, cn)) / (2.0 * e);
      float ds = (frameHeight(t, s + 1.0, cn) - frameHeight(t, s - 1.0, cn)) * 0.5 * FW;
      vec2 along = vec2(-nOut.y, nOut.x);
      vec3 n = normalize(vec3(-(nOut * dt + along * ds) * 0.75, 1.0));
      float noise = fbm(w / 9.0);
      vec3 L = normalize(vec3(0.0, 0.62, 0.78)), H = normalize(L + vec3(0.0, 0.0, 1.0));
      float dif = max(dot(n, L), 0.0), spec = pow(max(dot(n, H), 0.0), 38.0), env = 0.5 + 0.5 * n.y;
      float cavity = mix(0.45, 1.0, smoothstep(0.05, 0.6, h + 0.1 * noise));
      vec3 gold = GOLD * (0.35 + 0.65 * noise);
      vec3 frame = gold * (0.22 + 0.55 * dif + 0.45 * env) * cavity + mix(vec3(1.0, 0.86, 0.6), vec3(0.85, 0.92, 1.0), uNight) * spec * 1.1 * cavity;
      frame *= skyTone() * mix(1.0, 0.6, uNight);
      frame *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.05, t));   // the sight edge goes dark where it meets the canvas
      c = mix(c, frame, (1.0 - smoothstep(FW - ab, FW + ab, out1)));
    }
    return vec4(c, smoothstep(-ab, ab, out1));
  }
`;
const paintUniforms = { tPainting: { value: null }, tPainting2: { value: null }, tPlaster: { value: null }, uPaint: { value: 0 }, uNight: { value: 0 }, uPicDim: { value: 0 }, uAlpha: { value: 1 }, tNoise: { value: null } };

/* The film on the way in, shared by the picture and the wall round it (FILM_SPILL): where a point of the painting lies in
   the film frame on screen; the film past its own edges, folded back on itself and softened the further out it is, so
   it has no edge; and the spreading blots (uLive 0 → 1 opens the film's own frame, on to DIVE.spill onto the wall),
   with a thin warm line of light along their edge. */
const filmUniforms = { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uTurn: { value: 0 }, uLive: { value: 0 }, uDevelop: { value: 0 },
  uRect: { value: new THREE.Vector4() }, uHole: { value: new THREE.Vector4(0.4994, 0.5175, 1.0536, 1.0536) } };   // uHole: where the blots start (the middle of the film's frame 16, from the left, from the bottom) and their scale
const FILM_SPILL = /* glsl */`
  uniform sampler2D tA, tB; uniform float uMix, uTurn, uLive, uDevelop; uniform vec4 uRect, uHole;
  vec3 frameAt(vec2 p) { p.y = mix(p.y, 1.0 - p.y, uTurn); return mix(texture2D(tA, p).rgb, texture2D(tB, p).rgb, uMix); }
  vec2 filmUv(vec2 q) { vec2 f = (vec2(q.x, 1.0 - q.y) - uRect.xy) / uRect.zw; f.y = 1.0 - f.y; return f; }
  vec3 filmBeyond(vec2 f) {
    float d = max(max(-f.x, f.x - 1.0), max(-f.y, f.y - 1.0));
    vec2 m = clamp(1.0 - abs(1.0 - abs(clamp(f, -0.99, 1.99))), 0.0, 1.0);   // folded back at the frame's edge
    float r = 0.003 + d * 0.4;   // softer the further out: the fold is never seen as a mirror
    vec3 c = frameAt(m) * 0.2 + (frameAt(m + vec2(r, r * 0.6)) + frameAt(m - vec2(r, r * 0.6)) + frameAt(m + vec2(-r * 0.6, r * 1.78)) + frameAt(m - vec2(-r * 0.6, r * 1.78))) * 0.2;
    return mix(c, vec3(dot(c, vec3(0.3, 0.45, 0.25))) * vec3(1.0, 0.94, 0.86), smoothstep(0.04, 0.5, d) * 0.55);   // and it fades towards the grey of powder smoke, like paint thinning out
  }
  float spillAt(vec2 q, out vec3 rim) {
    vec2 m = (q - uHole.xy) * uHole.zw * vec2(1.7778, 1.0);
    float cloud = texture2D(tNoise, m * 0.5 + 0.37).r * 0.72 + texture2D(tNoise, m * 2.1 + 0.11).r * 0.28;
    float edge = length(m) / 2.0398 * 1.26 + cloud * 0.62 - mix(0.13, 1.13, uLive);   // above 0: not yet the film
    float live = 1.0 - smoothstep(0.0, 0.006, edge);
    float on = smoothstep(0.0, 0.12, uLive) * (1.0 - smoothstep(${f1(DIVE.spill - 0.3)}, ${f1(DIVE.spill)}, uLive));
    rim = vec3(1.0, 0.66, 0.34) * on * 0.6 * ((0.6 * exp(-max(edge, 0.0) / 0.007) + 0.26 * exp(-max(edge, 0.0) / 0.05)) * (1.0 - live) + 0.16 * exp(min(edge, 0.0) / 0.03) * live);
    return live;
  }
`;

/* The picture: Liberty in her frame, then the film coming alive in its place; at the end the last painting. */
const pictureMaterial = new THREE.ShaderMaterial({
  uniforms: {
    ...paintUniforms, ...filmUniforms, uHung: { value: 1 },
    uCrop: { value: 1 }, uShift: { value: new THREE.Vector2() }, uReg: { value: 0 }, uRegS: { value: REG_OUT.s }, uRegT: { value: new THREE.Vector2(REG_OUT.tx, REG_OUT.ty) },
    uTexel: { value: new THREE.Vector2(1 / 1920, 1 / 1080) }, uSharp: { value: 0.55 },
    uInto: { value: 1 }, uFocus: { value: new THREE.Vector2(DIVE.focus[0], DIVE.focus[1]) },
  },
  vertexShader: WORLD_VERT,
  fragmentShader: /* glsl */`
    uniform sampler2D tPainting, tPainting2, tNoise; uniform float uCrop, uReg, uRegS, uSharp, uAlpha, uInto, uHung; uniform vec2 uRegT, uTexel, uShift, uFocus; varying vec2 vUv;
    ${NOISE}
    ${END_WALL}
    ${FILM_SPILL}
    void main() {
      vec2 uv = (vUv - 0.5) / uCrop + 0.5 + uShift;   // uCrop > 1 shows a tighter part of the picture; uShift slides it
      // Where the camera cannot make the dive itself (reduced motion) the painting is enlarged uInto times about uFocus.
      vec2 at = uFocus + (uv - uFocus) / uInto;
      // Two paintings hang here in turn: Liberty by day and Napoleon in winter, exchanged behind a ragged front.
      float night = nightFront(at);
      vec3 still = mix(texture2D(tPainting, at).rgb, texture2D(tPainting2, at).rgb, night);
      // where this point of the painting is in the film frame; uReg 1 → in register with the last painting, 0 → the whole frame
      vec2 top = vec2(uv.x, 1.0 - uv.y);
      vec2 size = vec2(${f1(FILM.w)}, ${f1(FILM.h)});
      vec2 fuv = mix(top, (top * size - uRegT) / uRegS / size, uReg); fuv.y = 1.0 - fuv.y;
      // …or, on the way in (uRect: the part of the painting this frame of the film shows), laid over the painting exactly where it belongs
      if (uRect.z > 0.0) fuv = filmUv(at);
      vec3 film;
      if (uRect.z > 0.0 && (min(fuv.x, fuv.y) < 0.0 || max(fuv.x, fuv.y) > 1.0)) film = filmBeyond(fuv);   // round the film's frame, on the way in
      else {
        // The film is shown larger than it was rendered, so it is sharpened a little as it is drawn: each point is
        // pushed away from the average of its four neighbours, but never beyond the range they span (no halos).
        film = frameAt(fuv);
        vec3 n = frameAt(fuv + vec2(0.0, uTexel.y)), s = frameAt(fuv - vec2(0.0, uTexel.y)), e = frameAt(fuv + vec2(uTexel.x, 0.0)), w = frameAt(fuv - vec2(uTexel.x, 0.0));
        vec3 lo = min(film, min(min(n, s), min(e, w))), hi = max(film, max(max(n, s), max(e, w)));
        film = clamp(film + (film - (n + s + e + w) * 0.25) * uSharp, lo - (hi - lo) * 0.25, hi + (hi - lo) * 0.25);
      }
      // How the film takes the painting's place. On the way out: evenly (the two are the same picture there). On the
      // way in (uDevelop) the painting opens onto the film from the middle outwards, in spreading blots behind a ragged
      // edge with a thin warm line of light along it, and the blots go on past the gilded frame and onto the red wall.
      float live = uLive; vec3 rim = vec3(0.0);
      if (uDevelop > 0.5 && uLive > 0.001) {
        live = spillAt(at, rim);
        still = mix(still, (still * 0.84 + 0.02) * vec3(1.0, 0.94, 0.8), 0.75 * smoothstep(0.0, 0.3, uLive));   // the painting round the opening goes a little dull, as under old varnish
      }
      vec3 light = picLight(wallWorld(at));
      vec3 c = still * light * (uHung > 0.5 ? canvasShade(at) : 1.0);   // the frame's shadow lies on the canvas, not on the film
      // The gilded frame lies outside the canvas (wall.a is 0 on the canvas itself but for the smoothing of its edge).
      // The film, where it has opened, covers it too.
      if (uHung > 0.5) { vec4 wall = endWall(at, night); c = mix(c, wall.rgb, wall.a); }
      c = mix(c, film * light, live) + rim;
      gl_FragColor = vec4(c, uAlpha);   // uAlpha is 1, except while the room is drawn for its lens (below): there 0 marks the painting, to be left as it is
      ${OUT}
    }`,
});

/* The rest of the end wall, round the picture, painted by the same rules: a flat plane just behind it. On the way in
   the film's blots spread onto it too. */
const wallMaterial = new THREE.ShaderMaterial({
  uniforms: { ...paintUniforms, ...filmUniforms },
  vertexShader: WORLD_VERT,
  fragmentShader: /* glsl */`
    uniform sampler2D tNoise; uniform float uAlpha; varying vec3 vWorld;
    ${NOISE}
    ${END_WALL}
    ${FILM_SPILL}
    void main() {
      vec2 q = (vWorld.xy - vec2(${f1(ap.cx)}, ${f1(ap.cy)})) / QUAD + 0.5;
      vec4 wall = endWall(q, nightFront(q));
      vec3 c = wall.rgb;
      if (uDevelop > 0.5 && uRect.z > 0.0 && uLive > 0.001) { vec3 rim; float live = spillAt(q, rim); c = mix(c, filmBeyond(filmUv(q)) * picLight(wallWorld(q)), live) + rim; }
      gl_FragColor = vec4(c, uAlpha);
      ${OUT}
    }`,
});

/* Dust in the light. Each mote is a small quad drawn from where it was on screen a moment ago to where it is now:
   at rest a soft dot, a streak when the camera flies past it. */
const dustMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uAmount: { value: 1 }, uPrev: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(1, 1) }, uShutter: { value: 1 }, uSnow: { value: 0 } },
  vertexShader: /* glsl */`
    attribute vec3 offset; attribute vec4 seed;
    uniform float uTime, uScale, uShutter, uSnow; uniform mat4 uPrev; uniform vec2 uRes;
    varying vec2 vL; varying float vA, vR, vH;
    void main() {
      vec3 p = offset;
      p.x += sin(uTime * 0.11 + seed.x * 6.28) * 26.0; p.y += sin(uTime * 0.07 + seed.y * 6.28) * 18.0 + uTime * 1.6 * (seed.z - 0.3); p.z += cos(uTime * 0.09 + seed.z * 6.28) * 30.0;
      p += uSnow * vec3(sin(uTime * 0.23 + seed.w * 6.28) * 70.0, sin(uTime * 0.31 + seed.x * 6.28) * 36.0 - 0.45 * (offset.y - 140.0), cos(uTime * 0.19 + seed.y * 6.28) * 70.0);   // fireflies wander, low in the room
      p.y = mod(p.y - ${f1(FLOOR_Y)}, ${f1(ROOM.glass - FLOOR_Y)}) + ${f1(FLOOR_Y)};
      vec4 cur = projectionMatrix * viewMatrix * vec4(p, 1.0);
      vec4 was = uPrev * vec4(p, 1.0);
      float depth = cur.w;
      float r = min(uScale * (1.2 + seed.w * 2.2) * (1.0 + 0.35 * uSnow) * 500.0 / max(60.0, depth), uScale * (4.0 + 1.5 * uSnow));   // radius, in pixels (a firefly is a little larger than a mote)
      vec2 c = cur.xy / max(cur.w, 0.001);
      vec2 d = (c - was.xy / max(was.w, 0.001)) * 0.5 * uRes * uShutter;     // how far it moved on screen during the exposure
      if (was.w < 20.0 || cur.w < 20.0) d = vec2(0.0);
      float len = min(length(d), 0.2 * uRes.y);
      vec2 dir = len > 0.01 ? d / length(d) : vec2(1.0, 0.0);
      float h = len * 0.5;
      vec2 at = c - dir * h / (0.5 * uRes) + (dir * position.x * (h + r) + vec2(-dir.y, dir.x) * position.y * r) / (0.5 * uRes);
      gl_Position = cur.w > 20.0 ? vec4(at * cur.w, cur.z, cur.w) : vec4(2.0, 2.0, 2.0, 1.0);
      vL = vec2(position.x * (h + r), position.y * r); vH = h; vR = r;
      // close to the lens a mote is a large, faint, out-of-focus disc; a streak spreads the same light over its length
      vA = (0.25 + 0.75 * seed.x) * smoothstep(40.0, 240.0, depth) * min(1.0, pow(5.0 / r, 1.5)) * (r / (r + 0.22 * h));
      float blink = 0.5 + 0.5 * sin(uTime * (1.1 + seed.z * 1.6) + seed.w * 40.0);
      vA *= mix(1.0, 1.8 * blink * blink * blink, uSnow);   // a firefly glows and goes out
    }`,
  fragmentShader: /* glsl */`
    uniform float uAmount, uSnow; varying vec2 vL; varying float vA, vR, vH;
    void main() {
      float dist = length(vec2(max(abs(vL.x) - vH, 0.0), vL.y)) / vR;
      gl_FragColor = vec4(mix(vec3(1.0, 0.9, 0.72) * 0.3, vec3(1.0, 0.86, 0.42) * 1.1, uSnow) * smoothstep(1.0, mix(0.0, 0.2, uSnow), dist) * vA * uAmount, 1.0);
      ${OUT}
    }`,
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // added to what is behind; the alpha (the picture's mark) is left alone
});

/* Haze hanging in the air of the room, in sheets one behind another. Standing still they are barely there; flying
   through them is what tells the eye the camera is travelling and not zooming. */
const hazeMaterial = new THREE.ShaderMaterial({
  uniforms: { tNoise: { value: null }, uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uAmount: { value: 1 }, uTint: { value: new THREE.Color(1.0, 0.86, 0.66) } },
  vertexShader: /* glsl */`
    attribute float layer; varying vec3 vWorld; varying float vLayer;
    uniform vec3 uCam; uniform float uAmount;
    void main() {
      vLayer = layer; vWorld = position;
      float ahead = uCam.z - position.z;   // a sheet far ahead or already passed shows nothing (see "near" below): it is not drawn at all
      gl_Position = uAmount > 0.001 && ahead > 60.0 && ahead < 1000.0 ? projectionMatrix * viewMatrix * vec4(position, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tNoise; uniform vec3 uCam, uTint; uniform float uTime, uAmount;
    varying vec3 vWorld; varying float vLayer;
    void main() {
      float ahead = uCam.z - vWorld.z;                                   // how far in front of the camera this sheet hangs
      float near = smoothstep(60.0, 330.0, ahead) * (1.0 - smoothstep(420.0, 1000.0, ahead));   // seen only as the camera comes up to it, gone as it passes: the far wall stays clear
      float sheet = floor(vLayer + 0.5);
      float side = mod(sheet, 2.0) * 2.0 - 1.0;
      vec2 q = vWorld.xy / 1100.0 + sheet * vec2(0.37, 0.61) + vec2(uTime * 0.0035 * side, uTime * 0.0012);
      vec4 n1 = texture2D(tNoise, q), n2 = texture2D(tNoise, q * 2.6 + 0.31);
      float cloud = smoothstep(0.34, 0.78, n1.r * 0.68 + n2.r * 0.32);
      float a = cloud * (0.12 + 0.88 * n2.g * n2.g);   // thin lit filaments, not a veil
      float height = vWorld.y - ${f1(FLOOR_Y)};
      a *= 0.16 + 0.84 * exp(-height / 430.0);                           // it lies low and thins upwards
      a *= smoothstep(0.0, 26.0, height);
      // seen against the end wall: keep the painting clear
      vec3 dir = vWorld - uCam;
      vec3 w = uCam + dir * ((${f1(-F)} - uCam.z) / min(dir.z, -0.001));
      vec2 b = abs(w.xy - vec2(${f1(ap.cx)}, ${f1(ap.cy)})) / vec2(${f1(ap.w * 0.5)}, ${f1(ap.h * 0.5)});
      a *= 1.0 - 0.9 * (1.0 - smoothstep(0.9, 1.25, max(b.x, b.y)));
      vec2 l = (w.xy - vec2(${f1(ap.cx)}, ${f1(ap.b - 60)})) / vec2(1500.0, 620.0);
      float lit = 0.22 + 0.78 * exp(-dot(l, l));
      gl_FragColor = vec4(uTint * lit * a * near * uAmount * 0.3, 1.0);
      ${OUT}
    }`,
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide,
});

/* ---------- Geometry ---------- */
const picture = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pictureMaterial);
picture.frustumCulled = false;
const wallPaint = new THREE.Mesh(new THREE.PlaneGeometry(2 * ROOM.half, ROOM.cornice + 4 - ROOM.skirt), wallMaterial);   // from the skirting up to the cornice (both are geometry, in js/hall.js)
wallPaint.position.set(0, (ROOM.cornice + 4 + ROOM.skirt) / 2, -F - 7);
wallPaint.frustumCulled = false;

/* Dust: some of it all through the room, most of it along the way the camera flies, so there is always some close by. */
const DUST_HALL = 380, DUST_WAY = 460, DUST = DUST_HALL + DUST_WAY;
const dustGeo = new THREE.InstancedBufferGeometry();
{
  const p = new Float32Array(DUST * 3), s = new Float32Array(DUST * 4);
  let seedv = 7;
  const rnd = () => { seedv = (seedv * 16807) % 2147483647; return seedv / 2147483647; };
  for (let i = 0; i < DUST; i++) {
    if (i < DUST_HALL) {
      p[i * 3] = lerp(-ROOM.half + 40, ROOM.half - 40, rnd()); p[i * 3 + 1] = lerp(FLOOR_Y, ROOM.glass, rnd()); p[i * 3 + 2] = lerp(-F + 40, -500, rnd());
    } else {   // around the line from where the visitor stands to the middle of the painting
      const along = lerp(-0.08, 1.25, rnd()), ang = rnd() * 6.2832, rad = 60 + 400 * Math.sqrt(rnd()), a = clamp(along);
      const rise = ap.cy * (1 - (1 - smooth(a)) * (1 - 0.52 * a));
      p[i * 3] = ap.cx * a + Math.cos(ang) * rad * 1.5; p[i * 3 + 1] = Math.max(FLOOR_Y + 6, rise + flightDrop(a, rise) + Math.sin(ang) * rad); p[i * 3 + 2] = -F * 0.68 * along;
    }
    s[i * 4] = rnd(); s[i * 4 + 1] = rnd(); s[i * 4 + 2] = rnd(); s[i * 4 + 3] = rnd();
  }
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  dustGeo.setIndex([0, 1, 2, 0, 2, 3]);
  dustGeo.setAttribute('offset', new THREE.InstancedBufferAttribute(p, 3));
  dustGeo.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4));
  dustGeo.instanceCount = DUST;
}
const dust = new THREE.Mesh(dustGeo, dustMaterial);
dust.frustumCulled = false; dust.renderOrder = 6;
/* Fireflies in the salon at night: the same motes, warm yellow, wandering and blinking. */
const snowMaterial = dustMaterial.clone();
snowMaterial.uniforms.uSnow.value = 1; snowMaterial.uniforms.uAmount.value = 0;
const snow = new THREE.Mesh(dustGeo, snowMaterial);
snow.frustumCulled = false; snow.renderOrder = 6;

const HAZE_AT = [-1700, -1490, -1280, -1070, -860, -650, -450, -260];   // far to near, so they are drawn in the right order
const hazeGeo = new THREE.BufferGeometry();
{
  const pos = [], layer = [], idx = [];
  HAZE_AT.forEach((z, i) => {
    const x = ROOM.half, y0 = FLOOR_Y, y1 = FLOOR_Y + 1300, o = i * 4;
    pos.push(-x, y0, z, x, y0, z, x, y1, z, -x, y1, z); layer.push(i, i, i, i); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  hazeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hazeGeo.setAttribute('layer', new THREE.Float32BufferAttribute(layer, 1));
  hazeGeo.setIndex(idx);
}
const haze = new THREE.Mesh(hazeGeo, hazeMaterial);
haze.frustumCulled = false; haze.renderOrder = 5;

/* A tiling noise picture: soft cloud in red, thin filaments in green. Made once, at start. */
function noiseTexture(size) {
  let seedv = 20261;
  const rnd = () => { seedv = (seedv * 16807) % 2147483647; return seedv / 2147483647; };
  const layerOf = (period) => { const g = new Float32Array(period * period); for (let i = 0; i < g.length; i++) g[i] = rnd(); return { g, period }; };
  const sample = ({ g, period }, x, y) => {
    const fx = x * period, fy = y * period, ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const x0 = ix % period, x1 = (ix + 1) % period, y0 = (iy % period) * period, y1 = ((iy + 1) % period) * period;
    return lerp(lerp(g[y0 + x0], g[y0 + x1], tx), lerp(g[y1 + x0], g[y1 + x1], tx), ty);
  };
  const octaves = (first) => [first, first * 2, first * 4, first * 8, first * 16].map(layerOf);
  const soft = octaves(3), fine = octaves(4);
  const fbm = (set, x, y) => { let a = 0.5, v = 0; for (const o of set) { v += a * sample(o, x, y); a *= 0.5; } return v / 0.96875; };
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i / size, y = j / size, k = (j * size + i) * 4;
    data[k] = 255 * fbm(soft, x, y);
    data[k + 1] = 255 * Math.pow(1 - Math.abs(2 * fbm(fine, x, y) - 1), 2.4);
    data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
hazeMaterial.uniforms.tNoise.value = paintUniforms.tNoise.value = noiseTexture(512);

/* The room itself is real geometry (js/hall.js). */
const FLOAT_TYPE = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;   // a picture with more range than a screen has, where the GPU can draw into one
const hall3d = buildHall(THREE, { F, FLOOR_Y, ap, floatType: FLOAT_TYPE, ...ROOM });
renderer.shadowMap.enabled = true;
/* No haze in the salon: its sheets light up as the camera comes up to them, and on the red walls and the cove they read
   as a light or a shadow sliding across the room (Sean, 2026-11-17). The material is kept for other rooms. */
scene.add(hall3d.group, wallPaint, picture, dust, snow);
const hallParts = [hall3d.group, wallPaint, dust, snow];

/* ---------- How much is drawn: fitted to the machine ----------
   The room is the heavy part of the site: a lit room drawn twice a frame (once for the mirror in the floor), then put
   through a lens. What that costs depends on the number of points drawn, so the room is drawn into a picture of its
   own, of a size the machine can keep up with, and enlarged onto the screen; the painting is then put back at the
   screen's full sharpness (see the lens, below), and the film never goes through any of this.
   Each level, from the finest:
     canvas  the most the screen itself holds, in millions of points (never more than 2 per CSS pixel)
     hall    the most the room's own picture holds, in millions of points
     samples how finely its edges are smoothed
     mirror  the floor's mirror, as a share of the room's picture along each side (0: no mirror, plain stone)
     every   the mirror is redrawn on every n-th frame (it changes slowly, and is shown blurred)
     shade   the soft shade in corners and under ledges (off at every level in the salon: worked out on the screen, it
             slid over the long walls and the cove as the camera moved; the painted end wall has its own fixed corner shade);
     bloom   the glow around what is bright
   Where it starts: a computer on the first, a tablet on the fourth, a phone on the fifth. Behind the preloader the
   machine is timed drawing the room and moved down until a frame fits (calibrate, below); while the site runs it is
   moved down again if frames start to be missed (frame, below), and never back up, so it does not hunt.
   Add ?q=0 … ?q=6 to the address to fix the level (0 for a recording at full quality, whatever the machine). */
const QUALITY = [
  { canvas: 8.3, hall: 3.4, samples: 4, mirror: 0.5, every: 2, shade: false, bloom: true },
  { canvas: 8.3, hall: 2.7, samples: 4, mirror: 0.5, every: 2, shade: false, bloom: true },
  { canvas: 6.2, hall: 2.1, samples: 4, mirror: 0.55, every: 2, shade: false, bloom: true },
  { canvas: 4.2, hall: 1.5, samples: 4, mirror: 0.55, every: 2, shade: false, bloom: true },
  { canvas: 3.2, hall: 1.0, samples: 4, mirror: 0.55, every: 2, shade: false, bloom: true },
  { canvas: 2.4, hall: 0.62, samples: 2, mirror: 0.45, every: 3, shade: false, bloom: true },
  { canvas: 1.8, hall: 0.4, samples: 2, mirror: 0, every: 1, shade: false, bloom: false },
];
const askedLevel = new URLSearchParams(location.search).get('q');
const fixedLevel = askedLevel !== null && askedLevel !== '' && !!QUALITY[+askedLevel];
let level = fixedLevel ? +askedLevel : smallScreen ? 4 : finePointer ? 0 : 3;
const FRAME_MS = 13.5;   // a frame of the room has to be drawn within this for 60 a second, with a little room left for the browser

/* ---------- What a lens, film and soft light add.
   The room is drawn into a picture first, with more range than a screen has (the sun on the floor is brighter than
   white) and with its depth kept. From the depth: the soft shade that gathers in corners and under ledges. From the
   picture: its brightest parts and a little of all of it, blurred wide and laid back over, as a lens blooms and softens.
   Then the colours are eased: highlights rolled off, shadows lifted a touch, a little less saturation. Last, it is
   enlarged onto the screen, the corners darkened and a fine grain added at the screen's own sharpness.
   The end wall (the painting and the painted wall round it) is marked (alpha 0) and left exactly as it is; where the
   room's picture is smaller than the screen, the fine detail it lost is put back from the end wall drawn once more on
   its own at full size. All of this is let go of as the painting fills the screen, so the film takes over from the
   very same picture. ---------- */
const post = (() => {
  const LEVELS = 5;
  const sceneRT = new THREE.WebGLRenderTarget(4, 4, { type: FLOAT_TYPE, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
  const plain = { type: FLOAT_TYPE, depthBuffer: false };
  const onScreen = { depthBuffer: false, colorSpace: THREE.SRGBColorSpace };   // kept as a screen keeps it (finer steps in the dark, a quarter of the memory); read back as light
  const whole = new THREE.WebGLRenderTarget(4, 4, onScreen), alone = new THREE.WebGLRenderTarget(4, 4, onScreen);   // the room through the lens; the end wall on its own
  const down = [], up = [], shade = [new THREE.WebGLRenderTarget(4, 4, plain), new THREE.WebGLRenderTarget(4, 4, plain)];
  for (let i = 0; i < LEVELS; i++) { down.push(new THREE.WebGLRenderTarget(4, 4, plain)); if (i < LEVELS - 1) up.push(new THREE.WebGLRenderTarget(4, 4, plain)); }
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const stage = new THREE.Scene(); stage.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const pass = (uniforms, body) => new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, ...uniforms }, vertexShader: VERT, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      vec4 four(vec2 d) { return (texture2D(t, vUv + px * d * vec2(-1.0, -1.0)) + texture2D(t, vUv + px * d * vec2(1.0, -1.0)) + texture2D(t, vUv + px * d * vec2(-1.0, 1.0)) + texture2D(t, vUv + px * d)) * 0.25; }
      ${body}` });
  // the shade of corners: for each point, how much of what is around it stands in front of its own surface
  const corners = pass({ uInv: { value: camera.projectionMatrixInverse }, uProj: { value: camera.projectionMatrix } }, `
    uniform mat4 uInv, uProj;
    vec3 at(vec2 uv) { vec4 p = uInv * vec4(uv * 2.0 - 1.0, texture2D(t, uv).r * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
    void main() {
      vec3 P = at(vUv);
      vec3 a = at(vUv + vec2(px.x, 0.0)) - P, b = P - at(vUv - vec2(px.x, 0.0)), c = at(vUv + vec2(0.0, px.y)) - P, d = P - at(vUv - vec2(0.0, px.y));
      vec3 N = cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d);
      N = dot(N, N) > 1e-12 ? normalize(N) : vec3(0.0, 0.0, 1.0);
      float depth = -P.z;
      const float R = 64.0;
      vec2 rad = min(0.5 * R * vec2(uProj[0][0], uProj[1][1]) / depth, vec2(0.09));
      float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832, sum = 0.0;
      for (int i = 0; i < 14; i++) {
        float f = (float(i) + 0.5) / 14.0, th = float(i) * 2.39996 + turn;
        vec3 v = at(vUv + vec2(cos(th), sin(th)) * rad * sqrt(f)) - P;
        sum += max(0.0, dot(v, N) - 2.0 - 0.006 * depth) / (dot(v, v) + 50.0);   // (the bias grows with distance: a wall seen at a glance must not shade itself in stripes)
      }
      gl_FragColor = vec4(clamp(1.0 - sum * R * 0.2, 0.0, 1.0), depth, 0.0, 1.0);
    }`);
  const smooth2 = pass({ dir: { value: new THREE.Vector2() } }, `
    uniform vec2 dir;
    void main() {
      vec2 c = texture2D(t, vUv).rg; float sum = c.r * 0.22, w = 0.22;
      for (int i = 1; i <= 3; i++) {
        float k = i == 1 ? 0.18 : i == 2 ? 0.13 : 0.08;
        for (int s = -1; s <= 1; s += 2) { vec2 q = texture2D(t, vUv + dir * px * float(i * s) * 1.4).rg; float m = k * max(0.0, 1.0 - abs(q.g - c.g) / (0.02 * c.g + 3.0)); sum += q.r * m; w += m; }
      }
      gl_FragColor = vec4(sum / w, c.g, 0.0, 1.0);
    }`);
  const bright = pass({}, `void main() { vec4 c = four(vec2(0.5)); if (isnan(c.r + c.g + c.b + c.a)) c = vec4(0.0); c = max(c, 0.0); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(min(c.rgb * c.a * (smoothstep(0.82, 1.6, l) + 0.075), vec3(16.0)), 1.0); }`);   // one bad point must not be spread into a blot
  const smaller = pass({}, `void main() { gl_FragColor = vec4(four(vec2(1.0)).rgb, 1.0); }`);
  const larger = pass({ tAdd: { value: null } }, `uniform sampler2D tAdd; void main() { gl_FragColor = vec4((four(vec2(1.0)) * 0.5 + four(vec2(2.0, 0.0)) * 0.25 + four(vec2(0.0, 2.0)) * 0.25).rgb + texture2D(tAdd, vUv).rgb, 1.0); }`);
  // the room through the lens, at the size of the room's own picture
  const lens = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, tBloom: { value: null }, tShade: { value: null }, uFx: { value: 1 }, uShow: { value: 0 }, uShade: { value: 1 }, uBloom: { value: 1 } }, vertexShader: VERT, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t, tBloom, tShade; uniform float uFx, uShow, uShade, uBloom; varying vec2 vUv;
      void main() {
        vec4 s = texture2D(t, vUv); if (isnan(s.r + s.g + s.b + s.a)) s = vec4(0.0, 0.0, 0.0, 1.0); s = clamp(s, 0.0, 64.0); vec3 c = s.rgb;
        float hall = s.a * uFx;                                         // 1 on the room, 0 on the end wall
        float shade = uShade > 0.5 ? texture2D(tShade, vUv).r : 1.0;
        c *= mix(1.0, 0.45 + 0.55 * shade, s.a);   // (gently: the painted end wall has its own, matching shade)
        vec3 glow = uBloom > 0.5 ? texture2D(tBloom, vUv).rgb * 0.15 : vec3(0.0);
        c += glow * uFx;
        vec3 g = c * 1.22 / (1.0 + 0.22 * c);                           // highlights rolled off, the dark lifted a little
        g = mix(g, g * g * (3.0 - 2.0 * g), 0.24 * step(g, vec3(1.0)));   // a little more contrast
        g = mix(vec3(dot(g, vec3(0.2126, 0.7152, 0.0722))), g, 0.95);   // a little less saturation
        c = mix(c, g, hall);
        if (uShow > 0.5 && uShow < 1.5) c = vec3(shade); else if (uShow > 1.5 && uShow < 2.5) c = glow; else if (uShow > 2.5) c = s.rgb;   // for looking at the parts on their own
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0 - s.a);             // alpha: how much of this point is the end wall (see below)
      }` });
  // the streaks of the rush (see the screen pass): each point gathers what lies between it and the middle of the picture
  const PULL = '0.09';   // how far back towards the middle a streak reaches at the edge of the screen, as a share of the way there
  const smear = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, uRush: { value: 0 }, uAspect: { value: 1 }, uZoom: { value: 1 } }, vertexShader: VERT, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t; uniform float uRush, uAspect, uZoom; varying vec2 vUv;
      void main() {
        vec2 d = vUv - 0.5, m = d * vec2(uAspect, 1.0) * uZoom;
        float pull = uRush * ${PULL} * smoothstep(0.42, 1.1, dot(m, m));
        vec3 sum = vec3(0.0), wsum = vec3(0.0);
        for (int i = 0; i < 8; i++) {
          float f = (float(i) + 0.5) / 8.0;
          vec3 w = vec3(0.4 + 0.9 * f, 0.85, 1.3 - 0.9 * f);   // red from further in along the streak, blue from nearer: the colours part
          sum += texture2D(t, vUv - d * pull * f).rgb * w; wsum += w;
        }
        gl_FragColor = vec4(sum / wsum, 1.0);
      }` });
  const streak = new THREE.WebGLRenderTarget(4, 4, onScreen);
  const streaks = (source) => {
    const u = smear.uniforms; u.uRush.value = rush; u.uAspect.value = screen.uniforms.uAspect.value; u.uZoom.value = lerp(dive.zoom, 1, dive.through);
    run2(smear, source, streak); screen.uniforms.tStreak.value = streak.texture;
  };
  // …and onto the screen
  const screen = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, tAlone: { value: null }, tNoise: { value: null }, uLow: { value: new THREE.Vector2() }, uDetail: { value: 0 }, uFx: { value: 1 }, uTime: { value: 0 },
      uRush: { value: 0 }, uFunnel: { value: 1 }, uOpen: { value: 1 }, uAspect: { value: 1 }, uInk: { value: new THREE.Color(0x0f0b08) }, uZoom: { value: 1 }, uWarp: { value: 0 }, uVeil: { value: 0 }, uThrough: { value: 0 }, uClock: { value: 0 }, tStreak: { value: null }, uCrisp: { value: 0 } }, vertexShader: VERT, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D t, tAlone, tNoise, tStreak; uniform vec2 uLow; uniform float uDetail, uFx, uTime, uRush, uFunnel, uOpen, uAspect, uZoom, uWarp, uVeil, uThrough, uClock, uCrisp; uniform vec3 uInk; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main() {
        vec2 flow = vec2(0.0);
        if (uWarp > 0.001) {
          vec2 w = (vUv - 0.5) * vec2(uAspect, 1.0);
          flow = vec2(texture2D(tNoise, w * 0.42 + vec2(uClock * 0.011, 0.13)).r, texture2D(tNoise, w * 0.42 + vec2(0.61, uClock * 0.009)).r) - 0.5;
          flow += (vec2(texture2D(tNoise, w * 1.3 + vec2(0.27, uClock * 0.017)).r, texture2D(tNoise, w * 1.3 + vec2(uClock * 0.015, 0.83)).r) - 0.5) * 0.4;
          flow *= vec2(1.0 / uAspect, 1.0) * 0.11 * uWarp;
        }
        if (uRush > 0.002 && uFunnel > 0.5) {   // being drawn out: towards the edges the picture is pulled together, as into a funnel (and the streaks, below, run down it). Not on the way in: the funnel enlarges the middle while it lasts, and as it dies away the picture would seem to draw back
          vec2 m = (vUv - 0.5) * vec2(uAspect, 1.0);
          float k = 0.07 * uRush * uRush, corner = 0.25 * (uAspect * uAspect + 1.0);
          flow += (vUv - 0.5) * k * (dot(m, m) - corner) / (1.0 + k * corner);   // the corners stay the corners: nothing is drawn in from beyond the picture
        }
        vec2 uvIn = (vUv - 0.5 + flow) / uZoom + 0.5, uvOut = vUv + flow * 0.5;
        uvIn = 1.0 - abs(1.0 - abs(uvIn));   // what is drawn in from beyond the edge is the picture turned back on itself, not its last line pulled out into stripes
        vec2 uv = mix(uvIn, uvOut, uThrough);
        vec4 s = texture2D(t, uvIn);
        if (uThrough > 0.001) s = mix(s, texture2D(t, uvOut), uThrough);
        vec3 c = s.rgb;
        /* The room was drawn smaller than the screen and has just been enlarged, which softens it. Its edges are
           drawn firm again (uCrisp), but never beyond the range of their neighbours, so nothing rings. */
        if (uCrisp > 0.0 && s.a < 0.996) {
          vec2 T = uLow * 2.0;
          vec3 n = texture2D(t, uv + vec2(0.0, T.y)).rgb, so = texture2D(t, uv - vec2(0.0, T.y)).rgb, ea = texture2D(t, uv + vec2(T.x, 0.0)).rgb, we = texture2D(t, uv - vec2(T.x, 0.0)).rgb;
          vec3 lo = min(c, min(min(n, so), min(ea, we))), hi = max(c, max(max(n, so), max(ea, we)));
          c = mix(c, clamp(c + (c - (n + so + ea + we) * 0.25) * uCrisp, lo, hi), 1.0 - s.a);
        }
        /* The end wall, where it shows (s.a), was drawn at the room's size and has just been enlarged: soft. The same
           wall drawn alone at the screen's size has all its detail; the difference is added back. */
        if (uDetail > 0.0 && s.a > 0.004) {
          vec4 p = texture2D(tAlone, uv);
          vec4 a = texture2D(tAlone, uv - uLow), b = texture2D(tAlone, uv + vec2(uLow.x, -uLow.y)), d = texture2D(tAlone, uv + vec2(-uLow.x, uLow.y)), e = texture2D(tAlone, uv + uLow);
          float inside = min(p.a, min(min(a.a, b.a), min(d.a, e.a)));
          c += (p.rgb - (a.rgb + b.rgb + d.rgb + e.rgb) * 0.25) * s.a * inside * uDetail;
        }
        /* The rush into the painting (uRush, 0…1): everything streaks away from the middle of the screen, the more the
           further out, as it does to a camera that is suddenly moving fast; the middle stays sharp. Along each streak
           the colours come apart a little, as they do at the edge of a lens. */
        if (uRush > 0.002) {
          vec2 d = uv - 0.5, m = (vUv - 0.5) * vec2(uAspect, 1.0);
          float pull = uRush * ${PULL} * smoothstep(0.42, 1.1, dot(m, m));
          vec3 sum = vec3(0.0);
          float part = uRush * 0.01 * smoothstep(0.3, 1.0, dot(m, m));
          for (int i = 0; i < 4; i++) {
            vec2 at = uv - d * pull * (float(i) + 0.5) / 32.0;
            sum += vec3(texture2D(tStreak, at - d * part).r, texture2D(tStreak, at).g, texture2D(tStreak, at + d * part).b);
          }
          c = mix(c, sum * 0.25, clamp(pull * 70.0, 0.0, 1.0));
        }
        if (uVeil > 0.001) {   // a breath of light as the painting opens: the picture brightens from within, a warm haze drifts over it
          vec2 w = (vUv - 0.5) * vec2(uAspect, 1.0);
          float bank = texture2D(tNoise, w * 0.55 + vec2(uClock * 0.02, -uClock * 0.013)).r;
          float light = 0.55 + 0.45 * exp(-dot(w - vec2(0.0, 0.12), w - vec2(0.0, 0.12)) * 1.6);
          c = c * (1.0 + 0.3 * uVeil) + vec3(1.0, 0.92, 0.78) * uVeil * light * (0.13 + 0.3 * bank);
        }
        vec2 q = (vUv - 0.5) * vec2(1.0, 0.86);
        c *= 1.0 - 0.4 * uFx * smoothstep(0.3, 0.82, length(q));
        c += (hash(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5) * 0.018 * uFx * (0.35 + 0.65 * smoothstep(0.0, 0.25, max(c.r, c.g)));
        /* Enter (uOpen, 0 → 1): the dark of the preloader is not faded, it is eaten away from the middle of the screen
           in spreading blots, with a thin warm line of light along their edge. */
        if (uOpen < 0.999) {
          vec2 m = (vUv - 0.5) * vec2(uAspect, 1.0);
          float cloud = texture2D(tNoise, m * 0.5 + 0.37).r * 0.72 + texture2D(tNoise, m * 2.1 + 0.11).r * 0.28;
          float e = length(m) / length(vec2(uAspect, 1.0)) * 1.26 + cloud * 0.62 - mix(0.13, 1.13, uOpen);   // above 0: still dark
          c *= mix(0.5, 1.0, uOpen * uOpen);
          vec3 edge = vec3(1.0, 0.74, 0.46) * 0.42 * exp(-max(e, 0.0) / 0.011) * smoothstep(0.0, 0.25, uOpen) * (1.0 - smoothstep(0.75, 1.0, uOpen));
          c = mix(c, uInk + edge, smoothstep(0.0, 0.005, e));
        }
        gl_FragColor = vec4(max(c, 0.0), 1.0);
        ${OUT}
      }` });
  const size = new THREE.Vector2();
  const run2 = (mat, source, target) => { const w = source.isTexture ? sceneRT.width : source.width, h = source.isTexture ? sceneRT.height : source.height; mat.uniforms.t.value = source.isTexture ? source : source.texture; if (mat.uniforms.px) mat.uniforms.px.value.set(1 / w, 1 / h); quad.material = mat; renderer.setRenderTarget(target); renderer.render(stage, flat); };
  const endWall = [picture, wallPaint];
  let q = QUALITY[level], sharpen = false;
  return {
    width: 4, height: 4,
    show(v) { lens.uniforms.uShow.value = v; },   // for looking at the shade on its own
    resize(to) {
      q = to;
      renderer.getDrawingBufferSize(size);
      const k = Math.min(1, Math.sqrt(q.hall * 1e6 / (size.x * size.y)));   // the room's own picture against the screen, along each side
      const w = this.width = Math.max(2, Math.round(size.x * k)), h = this.height = Math.max(2, Math.round(size.y * k));
      sharpen = k < 0.97;
      screen.uniforms.uCrisp.value = sharpen ? Math.min(0.8, 1 / k - 1) : 0;
      if (sceneRT.samples !== q.samples) { sceneRT.samples = q.samples; sceneRT.dispose(); }
      sceneRT.setSize(w, h); whole.setSize(w, h);
      alone.setSize(size.x, size.y); streak.setSize(Math.max(2, size.x >> 1), Math.max(2, size.y >> 1));
      screen.uniforms.uAspect.value = size.x / size.y;
      screen.uniforms.uLow.value.set(0.5 / w, 0.5 / h);
      for (const rt of shade) rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1));
      for (let i = 0; i < LEVELS; i++) { const bw = Math.max(2, w >> (i + 1)), bh = Math.max(2, h >> (i + 1)); down[i].setSize(bw, bh); if (up[i]) up[i].setSize(bw, bh); }
    },
    render(fxNow, time) {
      paintUniforms.uAlpha.value = 0;   // the end wall is marked only in this drawing
      renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
      paintUniforms.uAlpha.value = 1;
      if (q.shade) {
        run2(corners, sceneRT.depthTexture, shade[0]);
        smooth2.uniforms.dir.value.set(1, 0); run2(smooth2, shade[0], shade[1]);
        smooth2.uniforms.dir.value.set(0, 1); run2(smooth2, shade[1], shade[0]);
      }
      let acc = down[LEVELS - 1];
      if (q.bloom) {
        run2(bright, sceneRT, down[0]);
        for (let i = 1; i < LEVELS; i++) run2(smaller, down[i - 1], down[i]);
        for (let i = LEVELS - 2; i >= 0; i--) { larger.uniforms.tAdd.value = down[i].texture; run2(larger, acc, up[i]); acc = up[i]; }
      }
      const lu = lens.uniforms;
      lu.tBloom.value = acc.texture; lu.tShade.value = shade[0].texture; lu.uShade.value = q.shade ? 1 : 0; lu.uBloom.value = q.bloom ? 1 : 0; lu.uFx.value = fxNow;
      run2(lens, sceneRT, whole);
      if (sharpen) {   // the end wall on its own, at the size of the screen
        const was = scene.children.map((o) => o.visible);
        for (const o of scene.children) o.visible = endWall.includes(o);
        renderer.setRenderTarget(alone); renderer.setClearAlpha(0); renderer.clear(); renderer.render(scene, camera); renderer.setClearAlpha(1);
        scene.children.forEach((o, i) => { o.visible = was[i]; });
      }
      const su = screen.uniforms;
      su.tAlone.value = alone.texture; su.tNoise.value = paintUniforms.tNoise.value; su.uDetail.value = sharpen ? 1 : 0; su.uFx.value = fxNow; su.uTime.value = time; su.uRush.value = rush; su.uFunnel.value = funnel; su.uOpen.value = opened;
      su.uZoom.value = dive.zoom; su.uWarp.value = dive.warp; su.uVeil.value = dive.veil; su.uThrough.value = dive.through; su.uClock.value = time;
      if (rush > 0) streaks(whole);
      run2(screen, whole, null);
    },
    /* Inside the film, for the moments just after the painting is entered (and just before the painting is left on the
       way out): the film's picture, with the rush still dying away over it. */
    film(time) {
      renderer.setRenderTarget(alone); renderer.setClearAlpha(0); renderer.clear(); renderer.render(scene, camera); renderer.setClearAlpha(1);
      const su = screen.uniforms;
      su.tNoise.value = paintUniforms.tNoise.value; su.uDetail.value = 0; su.uFx.value = 0; su.uTime.value = time; su.uRush.value = rush; su.uFunnel.value = funnel; su.uOpen.value = 1; const crisp = su.uCrisp.value; su.uCrisp.value = 0;
      su.uZoom.value = dive.zoom; su.uWarp.value = dive.warp; su.uVeil.value = dive.veil; su.uThrough.value = dive.through; su.uClock.value = time;
      if (rush > 0) streaks(alone);
      run2(screen, alone, null);
      su.uCrisp.value = crisp;
    },
  };
})();
let fx = 1;        // how much of the lens is on: all of it in the room, none by the time the painting fills the screen
let rush = 0;      // the rush into the painting, 0…1 (see the screen pass)
let funnel = 1;    // the rush's funnel: on the way out only
let opened = 1;    // Enter: 0 the dark of the preloader, 1 the room (see the screen pass)
const dive = { zoom: 1, warp: 0, veil: 0, through: 0, on: false };   // falling into the painting (see the screen pass)

/* ---------- Film: a packed frame sequence (tools/pack_frames.py), frames become textures on demand ---------- */
const decodedFrames = [];
let decodedBytes = 0;
/* A frame is asked for exactly as the GPU wants it (flipped, straight alpha, no colour conversion), so its upload is
   a plain copy. Not every browser does all of that, so it is tried once on a two-pixel picture: whatever comes back,
   the film is decoded the way that works and drawn the right way up. */
let bitmapOptions = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
async function probeBitmaps() {
  let flipped = false;
  try {
    const c = document.createElement('canvas'); c.width = 2; c.height = 2;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 1); x.fillStyle = '#000'; x.fillRect(0, 1, 2, 1);   // white above, black below
    const blob = await new Promise((done) => c.toBlob(done, 'image/png'));
    let bitmap;
    try { bitmap = await createImageBitmap(blob, bitmapOptions); }
    catch (e) { bitmapOptions = null; bitmap = await createImageBitmap(blob); }
    x.clearRect(0, 0, 2, 2); x.drawImage(bitmap, 0, 0);
    flipped = x.getImageData(0, 0, 1, 1).data[0] < 128;   // black on top now: the flip was done
    if (bitmap.close) bitmap.close();
  } catch (e) { bitmapOptions = null; }
  pictureMaterial.uniforms.uTurn.value = flipped ? 0 : 1;
}
const DECODED_MAX = smallScreen ? 90e6 : finePointer ? 340e6 : 200e6;   // memory for decoded frames, across all films
class Film {
  constructor(buffer) {
    const view = new DataView(buffer);
    this.count = view.getUint32(0, true);
    this.offsets = new Uint32Array(buffer, 4, this.count + 1);
    this.bytes = new Uint8Array(buffer);
    this.textures = new Map();
    this.pending = new Set();
  }
  get(i) { return this.textures.get(i) || null; }
  behind(i, dir = 1) { for (let d = 1; d < 40; d++) { const a = this.textures.get(i - d * dir); if (a) return a; } return null; }   // the nearest frame already passed
  nearest(i, dir = 1) { for (let d = 1; d < 40; d++) { const a = this.textures.get(i - d * dir) || this.textures.get(i + d * dir); if (a) return a; } return null; }
  want(i, dir = 1, step = 1) {
    // The frames ahead, nearest first; when the scroll runs faster than the film, only every `step`-th of them.
    this.at = i; this.step = step;
    for (const k of [0, 1, 2, 3, 4, 5, 6, 7, 8, -1]) {
      const n = i + k * dir * step;
      if (n < 0 || n >= this.count || this.textures.has(n) || this.pending.has(n)) continue;
      if (this.pending.size >= 5) break;
      this.pending.add(n);
      const blob = new Blob([this.bytes.subarray(this.offsets[n], this.offsets[n + 1])], { type: 'image/webp' });
      (bitmapOptions ? createImageBitmap(blob, bitmapOptions) : createImageBitmap(blob)).then((bitmap) => {
        if (Math.abs(n - this.at) > 12 * this.step + 6) { bitmap.close(); return; }   // the scroll has moved on: not worth keeping
        const t = new THREE.Texture(bitmap);
        t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.premultiplyAlpha = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
        t.userData.bytes = bitmap.width * bitmap.height * 4; t.userData.frame = n;
        this.textures.set(n, t); decodedFrames.push([this, n]); decodedBytes += t.userData.bytes;
        while (decodedBytes > DECODED_MAX && decodedFrames.length > 12) {   // the oldest go first, never the ones on screen
          const [f, old] = decodedFrames.shift(); const tx = f.textures.get(old);
          if (tx && (tx === pictureMaterial.uniforms.tA.value || tx === pictureMaterial.uniforms.tB.value)) { decodedFrames.push([f, old]); break; }
          if (tx) { decodedBytes -= tx.userData.bytes; tx.dispose(); if (tx.image && tx.image.close) tx.image.close(); f.textures.delete(old); }
        }
        dirty = true;
      }).catch(() => {}).finally(() => this.pending.delete(n));
    }
  }
}

/* ---------- Loading ---------- */
const loader = new THREE.TextureLoader();
function loadTexture(src) {
  return loader.loadAsync(src).then((t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  });
}
const films = [];
let dirty = true;

/* ---------- Camera ---------- */
const view = { W: 1, H: 1, F: 1, u0: 0, v0: 0, fill: 1 };
const OVERSCAN = 1.035;   // the picture is drawn a little larger than the screen, so its edges never show while the camera drifts
let sizedFor = '';
function resize() {
  const W = canvas.clientWidth || window.innerWidth, H = canvas.clientHeight || window.innerHeight;   // the stage: the window, or on a phone the screen with the browser's bars away
  const q = QUALITY[level];
  const ratio = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(q.canvas * 1e6 / (W * H))));
  const key = `${W}x${H}@${ratio.toFixed(3)}/${level}`;
  if (key === sizedFor) return;   // nothing has changed (a phone sends "resize" every time its bars slide away)
  sizedFor = key;
  renderer.setPixelRatio(ratio);
  renderer.setSize(W, H, false);
  const s = Math.max(W / PLATE.w, H / PLATE.h) * OVERSCAN;   // the view covers the screen, like background-size: cover
  view.W = W; view.H = H; view.F = F * s;
  view.u0 = W / 2 + (EYE.px - PLATE.w / 2) * s;
  view.v0 = H / 2 + (EYE.py - PLATE.h / 2) * s;
  view.fill = Math.min(ap.w * view.F / W, ap.h * view.F / H) * 0.992;   // distance to the wall at which the canvas fills the screen
  post.resize(q); hall3d.setMirror({ share: q.mirror, samples: q.samples }); hall3d.resize(post.width, post.height);
  const dw = post.width, dh = post.height;   // the dust is sized in points of the picture it is drawn into
  for (const m of [dustMaterial, snowMaterial]) { m.uniforms.uScale.value = dh / 900; m.uniforms.uRes.value.set(dw, dh); }
  mirrorDue = true; dirty = true;
}
function project(cx, cy, cz, u0, v0, Fs) {
  const { W, H } = view, n = 4, fa = 12000;
  camera.position.set(cx, cy, cz);
  camera.projectionMatrix.set(
    2 * Fs / W, 0, 1 - 2 * u0 / W, 0,
    0, 2 * Fs / H, 2 * v0 / H - 1, 0,
    0, 0, -(fa + n) / (fa - n), -2 * fa * n / (fa - n),
    0, 0, -1, 0);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
/* (The dive.) Where the camera is once it has passed the point where the painting fills the screen: `nearer` times
   nearer than that, looking at the middle of the part of the painting the film's frame shows at that zoom, from just the
   distance at which that part fills the screen as the film does inside the film. Before that point the camera comes
   along a curve from where the visitor stands that meets this path at the same pace and in the same direction. */
const fillFar = () => view.fill / 1.003;   // from the camera to the wall when the painting just fills the screen (the way in keeps one lens)
function divePose(nearer, done) {
  const r = filmInPainting(frameMovedIn(nearer));
  return [ap.cx + (r[0] + r[2] / 2 - 0.5) * ap.w * HUNG, ap.cy + (0.5 - r[1] - r[3] / 2) * ap.h * HUNG, fillFar() / nearer * (1 + 0.004 * smooth(done))];   // 1.004 / 1.003 at the end: the film is shown 0.3% over the screen's edges, the painting 0.4% over its opening
}

/* ---------- Pointer ---------- */
const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: -100, py: -100, seen: false, onUI: false };
const cursor = $('#cursor');
if (finePointer) {
  document.documentElement.classList.add('has-cursor');
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    pointer.px = e.clientX; pointer.py = e.clientY;
    if (!pointer.seen) { pointer.seen = true; cursor.classList.add('is-on'); }
    cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    pointer.onUI = !!(e.target.closest && e.target.closest('button, a'));
    cursor.classList.toggle('is-hover', pointer.onUI);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.seen = false; cursor.classList.remove('is-on'); });
}
// [element, horizontal travel in px, vertical travel in px]: these drift a little with the pointer
const domLayers = [[$('#titles'), 9, 5], [$('#bodies'), 13, 7], [$('#centers'), 9, 5], [$('#card'), 13, 8], [$('.overlay__figure'), -18, -12], [$('.overlay__left'), 9, 5], [$('.overlay__right'), 9, 5]];

/* ---------- Interface: the texts, the card, the rail, the original paintings ---------- */
const el = (id) => document.getElementById(id);
const pos = (id, sec = 0) => moment(id, sec) / T_TOTAL;   // a moment as a scroll position, 0…1
const filmsFrom = pos('ch1'), filmsTo = pos('out'), lastFrom = pos('out', 3.2), lastTo = pos('return', 0.3);   // where the scroll is given more weight (see update)
const { CHAPTERS, CARD_RANGES, RAIL_RANGE, SCENES, AGAIN_RANGE, AGAIN_MS, HINT_AGAIN_RANGE, TOUCH_RANGES } = buildContent(pos, 1);
const inRange = (p, [a, b]) => p >= a && p < b;
const stage = el('stage'), card = el('card'), cardImg = el('cardImg'), cardCap = el('cardCap'), againBtn = el('againBtn'), hintWord = el('hintWord'), overlay = el('overlay');
const railItems = [...document.querySelectorAll('.rail__item')];
const unit = (n) => `calc(var(--u) * ${n})`;
for (const scene of SCENES) {
  if (scene.type === 'center') {
    scene.el = Object.assign(document.createElement('p'), { className: 'center', textContent: scene.text });
    if (scene.phoneWidth) scene.el.style.setProperty('--wm', `${scene.phoneWidth}px`);
    if (scene.scrim) scene.el.style.setProperty('--scrim', scene.scrim);
    el('centers').append(scene.el);
    continue;
  }
  scene.el = Object.assign(document.createElement('div'), { className: 'title' + (scene.id === 'hero' || scene.id === 'finale' ? ' title--dim' : '') });
  scene.el.innerHTML = `<p class="title__label">${scene.label}</p><p class="title__text display">${scene.title}</p>`;
  scene.bodyEl = Object.assign(document.createElement('p'), { className: 'body', innerHTML: scene.body });
  scene.bodyEl.style.width = unit(scene.width);
  if (scene.phoneWidth) scene.bodyEl.style.setProperty('--wm', `${scene.phoneWidth}px`);
  if (scene.scrim) for (const node of [scene.el, scene.bodyEl]) node.style.setProperty('--scrim', scene.scrim);   // a darker scrim where the film is bright under the text
  el('titles').append(scene.el); el('bodies').append(scene.bodyEl);
}
let chapterIndex = -1, lastUI = -1;
function updateUI(p) {
  for (const scene of SCENES) {
    const on = (scene.ranges || [scene.range]).some((r) => inRange(p, r));
    scene.el.classList.toggle('is-on', on);
    if (scene.bodyEl) scene.bodyEl.classList.toggle('is-on', scene.bodyRange ? inRange(p, scene.bodyRange) : on);
  }
  stage.classList.toggle('has-rail', inRange(p, RAIL_RANGE));
  const cardOn = CARD_RANGES.some((r) => inRange(p, r));   // a painting is on screen (not the way between the two)
  card.classList.toggle('is-on', cardOn); stage.classList.toggle('has-card', cardOn);
  let ci = 0;
  for (let i = CHAPTERS.length - 1; i >= 0; i--) if (p >= CHAPTERS[i].start) { ci = i; break; }
  if (ci !== chapterIndex) {
    chapterIndex = ci;
    cardImg.src = CHAPTERS[ci].thumb; cardCap.textContent = CHAPTERS[ci].cardCaption;
    railItems.forEach((item, i) => item.classList.toggle('is-current', i === ci));
  }
  railItems.forEach((item, i) => item.style.setProperty('--p', clamp((p - CHAPTERS[i].start) / (CHAPTERS[i].end - CHAPTERS[i].start)).toFixed(4)));
  againBtn.classList.toggle('is-on', inRange(p, AGAIN_RANGE));
  const word = inRange(p, HINT_AGAIN_RANGE) ? 'watch again' : 'step inside';
  if (word !== hintWord.textContent) hintWord.textContent = word;
}

// Navigation
let leap = false;   // the page has been sent somewhere (a chapter in the rail, the logo): the picture goes there at once
function scrollToProgress(p) {
  leap = true;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo({ top: p * max, behavior: reducedMotion ? 'auto' : 'smooth' });
}
// On a phone there is no card: the chapter you are in shows "Click to view" on its thumbnail and opens the original.
railItems.forEach((item, i) => item.addEventListener('click', () => {
  if (phone.matches && i === chapterIndex && stage.classList.contains('has-card')) openOverlay(CHAPTERS[i].overlay); else scrollToProgress(CHAPTERS[i].start + 0.021);
}));
el('logo').addEventListener('click', (e) => { e.preventDefault(); scrollToProgress(0); });
// "Watch again" does not jump: it plays the return to the first room at its own pace. Any input takes the scroll back.
let glide = null;
function glideToEnd(ms) {
  if (reducedMotion) return window.scrollTo(0, 0);
  // The salon in winter stands still until the return begins, so the wait is skipped: the page is put at the first
  // moment of the return (nothing on screen changes) and sets off from there at once.
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const from = Math.max(window.scrollY, pos('return') * max);
  if (from > window.scrollY) { window.scrollTo(0, from); current = target = from / max; }
  glide = { from, to: max, start: performance.now(), ms };
}
function stepGlide(now) {
  if (!glide) return;
  const u = clamp((now - glide.start) / glide.ms);
  window.scrollTo(0, glide.from + (glide.to - glide.from) * (u + 0.6 * u * (1 - u)));
  if (u >= 1) glide = null;
}
['wheel', 'touchstart', 'keydown'].forEach((type) => window.addEventListener(type, () => { glide = null; leap = false; }, { passive: true }));
againBtn.addEventListener('click', () => glideToEnd(AGAIN_MS));

// The original paintings
let entered = false;   // the preloader is gone and the room is on screen
let lastFocus = null;
function openOverlay(data) {
  el('ovYear').textContent = data.year; el('ovTitle').textContent = data.title; el('ovLabel').innerHTML = data.label.join('<br>');
  Object.assign(el('ovImg'), { src: data.image, alt: data.alt || '' });
  el('ovText').innerHTML = data.text.map((t) => `<p>${t}</p>`).join('');
  lastFocus = document.activeElement;
  overlay.hidden = false;
  document.body.classList.add('is-locked');
  stage.classList.add('is-veiled');   // the interface steps aside: only the picture stays behind the overlay
  requestAnimationFrame(() => overlay.classList.add('is-on'));
  el('ovClose').focus({ preventScroll: true });
}
function closeOverlay() {
  if (overlay.hidden) return;
  overlay.classList.remove('is-on');
  document.body.classList.remove('is-locked');
  stage.classList.remove('is-veiled');
  setTimeout(() => { overlay.hidden = true; }, 500);
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}
card.addEventListener('click', () => openOverlay(CHAPTERS[Math.max(0, chapterIndex)].overlay));
el('ovClose').addEventListener('click', closeOverlay);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeOverlay(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeOverlay();
  if (e.key === 'Tab' && !overlay.hidden) {   // keep focus inside the dialog
    const items = [...overlay.querySelectorAll('button')], first = items[0], lastEl = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- Frame ---------- */
let target = 0, current = 0, lastTime = 0, elapsed = 0, lastT = -1, lastDrawn = -1;
let hold = null;                       // { t, time, dt }: a fixed moment to draw, for making recordings frame by frame
let shownAt = { part: 'hero', frame: 0 };   // the part of the timeline and the film frame on screen (for checking the run in the console)
const seen = new THREE.Matrix4();      // the camera of the frame drawn last, for the streaks of the dust
let seenValid = false;
let lastFilm = null, lastP = 0, onFilm = false, heldOf = null;   // onFilm: the picture's two frames are frames of a film (not the painting)
const shift = new THREE.Matrix4();

function update(dt) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  target = max > 0 ? clamp(window.scrollY / max) : 0;
  if (reducedMotion) current = target;
  else {
    // The picture follows the scroll with a little weight. Inside the film more of it, and no faster than a film can be
    // watched: the scroll is a hand on the reel, not a switch. In the winter salon slower still, so that each of its
    // two screens (the closing words; "Watch again") is come to and seen, and not run past on the momentum of a flick.
    const was = current, ahead = (target - current) * T_TOTAL;
    const inFilms = current >= filmsFrom && current < filmsTo, inLast = current >= lastFrom && current < lastTo;
    current += (target - current) * (1 - Math.exp(-dt * (inFilms ? 2.3 : inLast ? 2.6 : 4)));
    if (leap && Math.abs(ahead) < 0.05) leap = false;
    const most = glide || leap || Math.abs(ahead) > 14 ? Infinity : inLast && ahead > 0 ? 1.6 : inFilms ? 3.4 : Infinity;   // seconds of the timeline per second
    if (Math.abs(current - was) * T_TOTAL > most * dt) current = was + Math.sign(current - was) * most * dt / T_TOTAL;
  }
  if (Math.abs(target - current) < 0.00002) current = target;
  // The film is a circle: its end is the room it began in. Reaching the end puts the page back at the top, unseen.
  if (current >= 0.9995 && target >= 0.9995) { glide = null; window.scrollTo(0, 0); current = target = 0; }
  if (hold) current = target = clamp(hold.t / T_TOTAL);

  const k2 = 1 - Math.exp(-dt * 3.2);
  pointer.sx += (pointer.x - pointer.sx) * k2; pointer.sy += (pointer.y - pointer.sy) * k2;

  const t = current * T_TOTAL;
  let g = SEGS[SEGS.length - 1];
  for (const x of SEGS) if (t < x.start + x.dur) { g = x; break; }
  const u = clamp((t - g.start) / g.dur);
  const jumped = Math.abs(t - lastT) > 1.2;   // the page was moved in one go (back to the top, a jump): not a movement of the camera
  const before = lastT;

  // What this moment looks like. The defaults are the room by day, at rest.
  let e = 0;          // camera: how much of the way from where the visitor stands to the wall it has travelled
  let live = 0;       // the picture: 0 the painting, 1 the film
  let paint = 0;      // which painting hangs here: 0 the painting, 1 Napoleon
  let restore = 1;    // the salon: 1 by day, 0 in winter
  let picDim = 0;     // the paintings: 0 as they are, 1 in the cold winter light
  let dustAmount = 1, hazeAmount = 0.4, glow = 0, reg = 0;
  let film = null, p = 0, inFilm = false;
  let into = 1, nearer = 1, dove = 0, develop = 0, rect = null;   // the dive into the painting (see DIVE)
  let glideD = 0;     // on the way in: the camera's distance to the wall

  switch (g.id) {
    case 'in': {
      // The camera's distance to the wall falls evenly (see GLIDE); past the point where the painting fills the screen it
      // goes on into it, the film's frames growing with it, until the film takes over at the same pace.
      const fillD = fillFar(), endD = fillD * 1.004 / DIVE.by;
      const D = glideD = lerp(F, endD, glideShare(u));
      e = clamp((F - D) / (F - fillD));                                   // share of the way to where the painting fills the screen
      dove = clamp((fillD - D) / (fillD - endD));                         // share of the way on into it
      nearer = Math.max(1, fillD / D * (1 + 0.004 * dove));               // how many times nearer than where the painting fills the screen
      film = films[0]; p = wakeFrame(u);
      develop = 1; rect = filmInPainting(p);
      live = sstep(DIVE.reveal[0], DIVE.reveal[1], u) + (DIVE.spill - 1) * sstep(DIVE.reveal[1] - 0.02, DIVE.spillBy, u);   // the blots' reach: 1 the film's own frame, more onto the wall
      dustAmount = 1 - sstep(0.86, 1, e); hazeAmount = lerp(0.4, 1.6, sstep(0, 0.3, e)) * dustAmount;
      glow = sstep(0.6, 1, e) * 0.5;
      break;
    }
    case 'ch1': case 'ch2':
      e = 1; live = 1; inFilm = true; paint = g.id === 'ch1' ? 0 : 1;
      film = films[g.film]; p = frameAt(g, t - g.start);
      // the next film is made ready before it is needed, and the one before on the way back: a chapter never begins on an empty picture
      if (p > g.to - 36 && films[g.film + 1]) films[g.film + 1].want(SEGS.find((x) => x.film === g.film + 1).from, 1);
      if (p < g.from + 36 && g.film > 0) films[g.film - 1].want(SEGS.find((x) => x.film === g.film - 1).to - 1, -1);
      break;
    case 'out':
      // the film has all but stopped; the camera sets off from rest and rolls back to a stop in the room
      e = 1 - run(u, PULL_OUT * g.dur * (view.fill + WINDOW_DEPTH) / (F - view.fill), 0);
      film = films[1]; p = CH2_END; reg = 1;   // the last frame lies exactly on the painting
      live = 1 - sstep(SWAP_OUT[0], SWAP_OUT[1], u);
      paint = 1; restore = 0; picDim = sstep(0.3, 0.9, u); dustAmount = 0.6 * sstep(0.04, 0.3, u); hazeAmount = 0.5 * sstep(0.04, 0.3, u);
      break;
    case 'finale':
      paint = 1; restore = 0; picDim = 1; dustAmount = 0.6; hazeAmount = 0.5;
      break;
    case 'return':
      // first the painting comes back over the painting from the middle out, then the daylight
      paint = 1 - sstep(0, 0.5, u); restore = sstep(0.14, 0.86, u); picDim = 1 - restore;
      dustAmount = lerp(0.6, 1, u); hazeAmount = lerp(0.5, 0.4, u); glow = Math.sin(Math.PI * clamp(u / 0.75)) * 0.3;
      break;
  }

  // A camera, not a zoom. On the way out its lens closes as it draws back, so the room gathers round the painting;
  // the way in keeps one lens (a lens opening as the camera closes in would read as a pull back).
  const lens = g.id === 'in' ? 1 : 1 + LENS * sstep(0.05, 0.95, e);
  // In the room the painting is on the wall and the camera comes right up to it. Inside the film nothing of the room is
  // seen, and the picture stands as it always did. (On the way out the camera stops where the painting fills the
  // screen exactly as the film did: 1.004 / 1.003.)
  const hung = !inFilm;
  const dist = g.id === 'in' && !reducedMotion ? glideD : hung ? lerp(F, view.fill * (g.id === 'out' ? HUNG : 1) / 1.003, e) / lens : (lerp(F, view.fill, e) + WINDOW_DEPTH) / lens - WINDOW_DEPTH;   // distance to the wall
  const Fv = view.F / lens;                                                    // the focal length on screen at this moment

  // Where the centre of the canvas sits on screen: from its place at rest to the centre of the screen.
  const uA0 = view.u0 + view.F * ap.cx / F, vA0 = view.v0 - view.F * ap.cy / F;
  const along = smooth(e);
  const uT = lerp(uA0, view.W / 2, along), vT = lerp(vA0, view.H / 2, along);

  // Pointer and a slow drift move the camera sideways; the lens shifts back most of the way, so the wall stays nearly
  // put while the pilasters and the rope slide against it. On the run the camera holds its line.
  const free = finePointer && !reducedMotion ? Math.pow(1 - e, 3) : 0;
  const ox = (pointer.sx * 120 + Math.sin(elapsed * 0.21) * 14) * free;
  const oy = (-pointer.sy * 52 + Math.sin(elapsed * 0.17 + 1.3) * 8) * free;
  const KEEP = 0.86;
  let cx, cy, cz, pv = view.v0;
  let shiftU = null, shiftV = null;   // where the projection's centre is put on screen, when it is not the lens shift of the room at rest
  if (g.id === 'in' && reducedMotion) into = nearer;   // where the camera does not make the dive itself, the painting is enlarged instead
  if (g.id === 'in' && !reducedMotion) {
    if (nearer > 1) {
      // In through the frame: the camera frames exactly the part of the painting the film's camera sees at this zoom.
      [cx, cy] = divePose(nearer, dove); cz = -F + dist;   // (dist: the even glide; divePose's own distance agrees with it within 0.4%)
      camera.rotation.set(0, 0, 0); shiftU = view.W / 2; shiftV = view.H / 2;
    } else {
      // Across the room on its axis, like a drone: a little below eye height at first, then an even rise that arrives
      // where the dive begins, in the dive's own direction. The camera keeps its eye on the middle of the painting (turned
      // to it from the framing of the room at rest over the first part), so the glide heads into the middle.
      const f = e, fillD = fillFar();
      const [ex, ey] = divePose(1, 0), [, ny, nf] = divePose(1.01, 0);
      const climbSlope = (ny - ey) / (fillD - nf) * (F - fillD) * (1 - GLIDE.lowAt) / (ey - GLIDE.low);   // the dive's rise per share of the climb, against the climb's height
      const y = f < GLIDE.lowAt ? GLIDE.low * hermite(f / GLIDE.lowAt, 0, 0) : GLIDE.low + (ey - GLIDE.low) * hermite((f - GLIDE.lowAt) / (1 - GLIDE.lowAt), 0, climbSlope);
      cx = ex * smooth(f) + ox; cy = y + oy; cz = -F + dist;
      const look = sstep(0, 0.3, f), toWall = Math.max(1, dist);
      camera.rotation.set(look * Math.atan2(ap.cy - cy, toWall), look * Math.atan2(cx - ap.cx, toWall), 0);
      shiftU = lerp(view.u0 + KEEP * ox * Fv / toWall, view.W / 2, look); shiftV = lerp(view.v0 - KEEP * oy * Fv / toWall, view.H / 2, look);
    }
  } else {
    // …and it flies: straight down the room, low over the floor at first, then up over the rope. From below it looks
    // up at the painting, and levels as it climbs. (The way out, and the way in where movement is reduced.)
    const line = ap.cy - (view.v0 - vT) * dist / Fv;   // the old line: a steady climb from eye level to the middle of the canvas
    const drop = !reducedMotion ? flightDrop(e, line) : 0;
    cx = ap.cx - (uT - view.u0) * dist / Fv + ox;
    cy = line + oy + drop;
    cz = -(F - dist);
    camera.rotation.set(-FLIGHT.tilt * Math.atan(drop / dist), 0, 0);
  }
  project(cx, cy, cz, shiftU ?? view.u0 + KEEP * ox * Fv / Math.max(1, F + cz), shiftV ?? pv - KEEP * oy * Fv / Math.max(1, F + cz), Fv);
  hazeMaterial.uniforms.uCam.value.set(cx, cy, cz);

  // In the room the painting is the size of its opening, fixed on the wall. Inside the film it is a window: what it shows
  // stands still a fixed way behind the wall, just large enough to fill the screen.
  const full = (view.fill + WINDOW_DEPTH) / view.fill * 1.003;
  let slide = 0;
  if (inFilm && view.H > view.W && FOCUS[g.id]) {
    const keys = FOCUS[g.id];
    let focus = keys[keys.length - 1][1];
    if (p <= keys[0][0]) focus = keys[0][1];
    else for (let i = 1; i < keys.length; i++) if (p < keys[i][0]) { focus = lerp(keys[i - 1][1], keys[i][1], sstep(keys[i - 1][0], keys[i][0], p)); break; }
    const spare = Math.max(0, (ap.w * full - view.W * (dist + WINDOW_DEPTH) / Fv) / 2);   // how much of the film is out of view on each side
    slide = clamp((0.5 - focus) * ap.w * full, -spare, spare);
  }
  const pu = pictureMaterial.uniforms;
  if (hung) {
    picture.position.set(ap.cx, ap.cy, -F - 6);
    picture.scale.set(ap.w * HUNG, ap.h * HUNG, 1);
  } else {
    picture.position.set(ap.cx + (ap.cx - (cx - ox)) * WINDOW_DEPTH / dist + slide, ap.cy + (ap.cy - (cy - oy)) * WINDOW_DEPTH / dist, -F - WINDOW_DEPTH);
    picture.scale.set(ap.w * full, ap.h * full, 1);
  }
  pu.uCrop.value = 1; pu.uShift.value.set(0, 0); pu.uHung.value = hung ? 1 : 0;
  paintUniforms.uPaint.value = paint; paintUniforms.uNight.value = 1 - restore; paintUniforms.uPicDim.value = hung ? picDim : 0;
  if (film) {
    p = clamp(p, 0, film.count - 1.001);
    const i = Math.floor(p);
    const dir = t >= lastT ? 1 : -1;
    const pace = film === lastFilm ? Math.abs(p - lastP) : 0;   // film frames per drawn frame
    lastFilm = film; lastP = p;
    film.want(i, dir, pace > 1.5 ? Math.min(4, Math.round(pace)) : 1);
    // The frame for this moment; while it is not ready yet, the nearest one already passed, or simply the one on
    // screen. Never one from further on: when the right frame arrived the film would step back.
    const exact = film.get(i);
    let A = exact || film.behind(i, dir);
    if (!A && onFilm && heldOf === film) A = pu.tA.value;
    if (!A) A = film.nearest(i, dir);
    const B = exact && pace <= 0.75 ? film.get(i + 1) || A : A;
    if (A) {
      pu.tA.value = A; pu.tB.value = B; pu.uMix.value = B === A ? 0 : p - i; pu.uTexel.value.set(1 / A.image.width, 1 / A.image.height); onFilm = true; heldOf = film;
      if (rect) rect = filmInPainting((A.userData.frame ?? i) + pu.uMix.value);   // …and it is laid on the painting where that frame belongs, not where the wanted one would
    }
    // No frame of this film is ready yet (a chapter reached in one jump): the frame that was on screen stays until
    // one is. The painting is never put there instead: it would flash.
    pu.uLive.value = A || onFilm ? live : 0;
    pu.uReg.value = reg; pu.uRegS.value = REG_OUT.s; pu.uRegT.value.set(REG_OUT.tx, REG_OUT.ty);
  } else {
    pu.uLive.value = 0; onFilm = false;
  }
  pu.uInto.value = into; pu.uDevelop.value = develop;
  if (rect) pu.uRect.value.set(rect[0], rect[1], rect[2], rect[3]); else pu.uRect.value.set(0, 0, 0, 0);
  lastT = t; shownAt = { part: g.id, frame: p };
  Sound.update(t);

  dustMaterial.uniforms.uTime.value = elapsed; dustMaterial.uniforms.uAmount.value = dustAmount * restore;
  snowMaterial.uniforms.uTime.value = elapsed; snowMaterial.uniforms.uAmount.value = (1 - restore) * (hung ? 1 : 0);
  // the dust is streaked by how far the camera moved since the frame before, as if the shutter stayed open 1/28 s
  if (!seenValid || jumped) { seen.multiplyMatrices(camera.projectionMatrix, shift.makeTranslation(-cx, -cy, -cz)); seenValid = true; }
  for (const m of [dustMaterial, snowMaterial]) { m.uniforms.uPrev.value.copy(seen); m.uniforms.uShutter.value = clamp((1 / 28) / Math.max(dt, 0.004), 0.5, 4); }
  hazeMaterial.uniforms.uTime.value = elapsed; hazeMaterial.uniforms.uAmount.value = hazeAmount;
  hazeMaterial.uniforms.uTint.value.setRGB(lerp(0.62, 1.0, restore), lerp(0.7, 0.86, restore), lerp(0.86, 0.66, restore));   // in winter the haze takes the cold of the skylight
  hall3d.setState(glow, restore, elapsed);
  fx = 1 - sstep(0.62, 0.96, e);
  // The rush into the painting: it gathers over the last stretch of the flight, is at its height as the painting fills the
  // screen and dies away over the film's first frames (and the same, turned round, on the way out). It is there only
  // while the camera is really moving: stop the scroll and it settles.
  let close = 0;
  if (g.id === 'in') close = sstep(0.8, 0.99, u);
  else if (g.id === 'out') close = sstep(0.6, 0.99, e);
  else if (g.id === 'ch1') close = 1 - sstep(0, 30, p - FILM_AT_PORTAL);
  else if (g.id === 'ch2') close = sstep(CH2_END - 18, CH2_END, p);
  const moving = hold ? 1 : jumped ? 0 : clamp(Math.abs(t - before) / Math.max(dt, 0.004) / 0.45);
  const rushGoal = !reducedMotion ? close * moving : 0;
  rush = hold ? rushGoal : rush + (rushGoal - rush) * (1 - Math.exp(-dt * 8));
  if (rush < 0.001) rush = 0;
  // A breath of light as the painting opens: placed on the timeline, not on the clock, so it can be scrolled through,
  // held and run backwards.
  dive.zoom = 1; dive.through = 0; dive.warp = 0; dive.veil = 0;
  if (!reducedMotion && !plainHall && (g.id === 'in' || g.id === 'ch1')) {
    const since = g.id === 'ch1' ? p - FILM_AT_PORTAL : 0;
    dive.veil = 0.12 * (g.id === 'in' ? sstep(DIVE.wake, 1, u) : 1 - sstep(0, 24, since));
  }
  dive.on = dive.veil > 0.001;
  funnel = g.id === 'in' || g.id === 'ch1' ? 0 : 1;
  for (const part of hallParts) part.visible = !inFilm;
  if (inFilm !== stage.classList.contains('is-film')) stage.classList.toggle('is-film', inFilm);   // over the film the texts get a soft dark scrim (css)

  // Interface
  if (current !== lastUI) { updateUI(current); lastUI = current; }
  // Over the painting in the room the cursor is the museum's notice. Where the canvas is on screen right now:
  const dw = Math.max(1, F + cz), sx = view.u0 + KEEP * ox * Fv / dw, sy = pv - KEEP * oy * Fv / dw, k3 = Fv / dw;
  const overPainting = entered && pointer.seen && !pointer.onUI && overlay.hidden && TOUCH_RANGES.some((r) => inRange(current, r))
    && pointer.px > sx + (ap.l - cx) * k3 && pointer.px < sx + (ap.r - cx) * k3 && pointer.py > sy - (ap.t - cy) * k3 && pointer.py < sy - (ap.b - cy) * k3;
  if (overPainting !== cursor.classList.contains('is-touch')) cursor.classList.toggle('is-touch', overPainting);
  if (finePointer && !reducedMotion) for (const [layer, ax, ay] of domLayers) layer.style.translate = `${(pointer.sx * ax).toFixed(2)}px ${(pointer.sy * ay).toFixed(2)}px`;

  return inFilm;
}

let warmed = 0, drawn = 0, mirrorDue = true;
let plainHall = false;   // the lens gave a wrong picture on this GPU (see looksRight): the room is drawn straight to the screen
const mirrorHide = [dust, snow];
function drawHall() {   // the room: its mirror in the floor first (not on every frame), then the picture through the lens
  const q = QUALITY[level];
  if (q.mirror > 0 && (mirrorDue || hold || drawn % q.every === 0)) { hall3d.reflect(renderer, scene, camera, mirrorHide); mirrorDue = false; }
  if (plainHall) { renderer.setRenderTarget(null); renderer.render(scene, camera); } else post.render(fx, elapsed);
  drawn++;
}

/* Behind the preloader the machine is timed: the room is drawn a few times and a point of the last frame read back, which
   waits until the GPU has really finished them all. If a frame takes longer than there is time for, the level goes down
   and it is timed again; so the level is settled before Enter, and nobody watches it being found. */
const tune = { done: fixedLevel, settle: 2, checked: false, ms: 0 };
const onePoint = new Uint8Array(4);
function calibrate() {
  if (tune.settle > 0) { drawHall(); tune.settle--; return; }   // after a change of size: the buffers are made and filled first
  const gl = renderer.getContext(), from = performance.now(), N = 6, last = QUALITY.length - 1;
  for (let i = 0; i < N; i++) drawHall();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, onePoint);   // six frames one after another, as the running site sends them, then wait for the last
  tune.ms = (performance.now() - from) / N;
  if (tune.ms > FRAME_MS && level < last) {
    level = tune.ms > FRAME_MS * 6 ? last : Math.min(last, level + (tune.ms > FRAME_MS * 2.2 ? 2 : 1));   // far too slow: do not try every step in between
    resize(); tune.settle = 2; return;
  }
  tune.done = true;
}
/* …and the lens is checked once against the room drawn plainly, straight to the screen: fifteen places of the picture
   are compared. A GPU on which the lens goes wrong shows black where the plain drawing shows the room; then the plain
   drawing is what is shown. */
function looksRight() {
  const gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, cell = new Uint8Array(64);
  const look = () => {
    const out = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
      gl.readPixels(Math.floor(W * (i + 0.5) / 5) - 2, Math.floor(H * (j + 0.5) / 3) - 2, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, cell);
      let sum = 0; for (let k = 0; k < 64; k += 4) sum += cell[k] + cell[k + 1] + cell[k + 2];
      out.push(sum / 48);
    }
    return out;
  };
  renderer.setRenderTarget(null); renderer.render(scene, camera); const direct = look();
  mirrorDue = true; drawHall(); const through = look();
  let lit = 0, lost = 0;
  for (let i = 0; i < 15; i++) if (direct[i] > 14) { lit++; if (through[i] < direct[i] * 0.12) lost++; }
  return lit < 3 || lost < 3;
}
/* While the site runs: if the room starts to miss frames, the level goes down one step. A frame counts as missed when
   it took clearly longer than the screen's own pace, which is measured while nothing is drawn (behind the preloader). */
const pace = { rest: [], limit: 25, n: 0, slow: 0, skip: 30 };
const OPEN_MS = 1900, OPEN_AFTER = 260;   // the opening: how long it takes, and how long after Enter it starts
let opening = 0;

function frame(now) {
  const took = now - lastTime;
  // Behind the preloader nothing is seen: once the room has been drawn twice (every shader built, every picture sent to
  // the GPU) it is timed and checked, and then rests until Enter; the loading is not slowed by it.
  if (!entered && !hold && warmed >= 2) {
    lastTime = now;
    if (!tune.done) calibrate();
    else if (!tune.checked) { tune.checked = true; if (!looksRight()) { plainHall = true; console.warn('Jatra: the lens is off on this GPU, the room is drawn plainly.'); } dirty = true; }
    else if (took > 2 && took < 60) {
      pace.rest.push(took); if (pace.rest.length > 40) pace.rest.shift();
      if (pace.rest.length >= 10) pace.limit = Math.max(25, 1.6 * [...pace.rest].sort((a, b) => a - b)[pace.rest.length >> 1]);
    }
    return;
  }
  let dt = Math.min(0.1, took / 1000 || 0);
  lastTime = now; elapsed += dt;
  if (hold) { dt = hold.dt; elapsed = hold.time; }
  stepGlide(performance.now());
  const still = update(dt);
  if (opening) {   // Enter was pressed: the dark is eaten away (1.9 s, eased in and out)
    const a = clamp((performance.now() - opening) / OPEN_MS);
    opened = a < 0.5 ? 2 * a * a : 1 - Math.pow(-2 * a + 2, 2) / 2;
    if (a >= 1) { opening = 0; opened = 1; }
  }
  if (!still && !hold && entered && !fixedLevel && !document.hidden && took < 250) {   // (a frame a quarter of a second late is a tab held back by the browser, not a slow drawing)
    if (pace.skip > 0) pace.skip--; else { pace.n++; if (took > pace.limit) pace.slow++; }
    if (pace.n >= 90) {
      if (pace.slow > 30 && level < QUALITY.length - 1) { level++; resize(); pace.skip = 30; }
      pace.n = pace.slow = 0;
    }
  }
  // In the room something always moves (dust, the flame). Inside the film the picture only changes with the scroll.
  if (!still || dirty || current !== lastDrawn || rush > 0 || dive.on) {
    if (!still) drawHall();
    else if ((rush > 0 || dive.on) && !plainHall) post.film(elapsed);
    else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
    dirty = false; lastDrawn = current; warmed++;
    seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  }
}

/* A phone may take the GPU away from a page left in the background. When it is given back, three.js sends everything
   again by itself; what was worked out once on the GPU (the room's surroundings, its shadows, its mirror) is done again here. */
canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
canvas.addEventListener('webglcontextrestored', () => {
  if (sizedFor) { hall3d.renew(renderer, scene); update(0); }
  mirrorDue = true; dirty = true;
});

/* ---------- Sound: three looped beds, cross-faded along the timeline (the salon by day, the storm of the film, the winter salon) ---------- */
const at = moment;   // a moment: `sec` seconds into a part
const SOUND_MASTER = 0.7;
const SOUND_TRACKS = [
  { src: 'assets/audio/noon.m4a', points: [[0, 0.6], [at('in', 3), 0.6], [at('in', 8.5), 0.15], [at('ch1', 3), 0], [at('return', 1.5), 0], [at('return', 5.2), 0.6], [T_TOTAL, 0.6]] },   // the salon by day
  { src: 'assets/audio/storm.m4a', points: [[0, 0], [at('in', 6), 0], [at('ch1', 2), 0.9], [at('ch2', 8), 0.9], [at('out', 2.5), 0], [T_TOTAL, 0]] },   // the barricade and the Alps
  { src: 'assets/audio/night.m4a', points: [[0, 0], [at('ch2', 8), 0], [at('out', 3), 0.85], [at('return', 1.5), 0.85], [at('return', 5.0), 0], [T_TOTAL, 0]] },   // the salon in winter
];
const Sound = (() => {
  let on = true, ctx = null, master = null;
  const tracks = SOUND_TRACKS.map((tr) => ({ ...tr, gain: null }));
  const buttons = [...document.querySelectorAll('[data-sound-toggle]')];
  const show = () => buttons.forEach((b) => { b.setAttribute('aria-pressed', String(on)); b.querySelector('[data-sound-label]').textContent = `Sound [${on ? 'on' : 'off'}]`; });
  buttons.forEach((b) => b.addEventListener('click', () => { on = !on; show(); if (master) master.gain.setTargetAtTime(on ? SOUND_MASTER : 0, ctx.currentTime, 0.25); }));
  show();
  function levelAt(points, tt) {
    if (tt <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i];
      if (tt <= x1) { const [x0, y0] = points[i - 1]; return y0 + (y1 - y0) * ((tt - x0) / (x1 - x0 || 1)); }
    }
    return points[points.length - 1][1];
  }
  async function load(track) {
    try {
      const res = await fetch(track.src);
      if (!res.ok) return;
      const source = ctx.createBufferSource();
      source.buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(master);
      source.start();
      track.gain = gain;
    } catch (e) { /* a missing or undecodable track is simply silent */ }
  }
  return {
    start() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (ctx || !AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = on ? SOUND_MASTER : 0;
      master.connect(ctx.destination);
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});   // Safari may hand over a context that is not running yet
      tracks.forEach(load);
    },
    update(tt) { if (ctx) for (const tr of tracks) if (tr.gain) tr.gain.gain.setTargetAtTime(clamp(levelAt(tr.points, tt)), ctx.currentTime, 0.2); },
  };
})();

/* ---------- Start: load everything behind the preloader, then Enter ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const pre = el('preloader'), preCount = el('preCount'), preStatus = el('preStatus');
const arrived = [];     // share of each file downloaded, 0…1
function track(promise) { const k = arrived.push(0) - 1; return promise.then((v) => { arrived[k] = 1; return v; }); }
function bin(src) {     // a film, reporting how much of it has arrived
  const k = arrived.push(0) - 1;
  return fetch(src, { cache: 'no-cache' }).then(async (res) => {
    const size = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !size) { const b = await res.arrayBuffer(); arrived[k] = 1; return b; }
    const reader = res.body.getReader(), chunks = []; let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; arrived[k] = Math.min(0.99, got / size); }
    const data = new Uint8Array(got); let o = 0;
    for (const c of chunks) { data.set(c, o); o += c.length; }
    arrived[k] = 1;
    return data.buffer;
  });
}
let sceneReady = false, shown = 0;
const PRELOAD_MIN_MS = 4200, preStart = performance.now();
function tickPreloader(now) {
  const actual = arrived.reduce((a, b) => a + b, 0) / arrived.length * 100;
  const u = clamp((now - preStart) / PRELOAD_MIN_MS);
  const goal = Math.min(actual, (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2) * 100);
  shown += (goal - shown) * 0.07;
  if (goal >= 100 && shown > 99.6) shown = 100;
  const n = Math.floor(shown);
  preCount.textContent = String(n).padStart(3, '0');
  preStatus.textContent = n < 34 ? 'Packing' : n < 90 ? 'Boarding' : 'Arriving';
  pre.style.setProperty('--load', shown.toFixed(2));
  if (shown >= 100 && sceneReady) return preloaderReady();
  requestAnimationFrame(tickPreloader);
}
function preloaderReady() {
  pre.classList.add('is-full');
  setTimeout(() => {   // the frame draws in to become the Enter button
    el('preEnter').hidden = false; el('preHint').hidden = false;
    const fr = el('preFrame'), r = el('enterBtn').getBoundingClientRect();
    fr.style.left = `${r.left + r.width / 2}px`; fr.style.top = `${r.top + r.height / 2}px`;
    fr.style.width = `${r.width}px`; fr.style.height = `${r.height}px`;
    pre.classList.add('is-morph');
    setTimeout(() => pre.classList.add('is-ready'), reducedMotion ? 0 : 1300);
  }, 1700);
}
el('enterBtn').addEventListener('click', () => {
  window.scrollTo(0, 0);
  if (!plainHall && !reducedMotion) {
    // The canvas takes the dark over from the preloader (the same colour, drawn before the preloader lets go of its
    // own), and then opens it from the middle.
    opened = 0; opening = performance.now() + OPEN_AFTER;
    update(0); drawHall();
    pre.classList.add('is-dissolve');
  }
  pre.classList.add('is-done');
  document.body.classList.remove('is-loading');
  entered = true;
  Sound.start();
});
requestAnimationFrame(tickPreloader);

Promise.all([
  track(loadTexture('assets/hall/painting.webp')),
  track(loadTexture('assets/hall/painting-night.webp')),
  ...['ch1', 'ch2'].map((name) => bin(`assets/film/${name}-${smallScreen ? '720' : 'hd'}.bin`)),
  probeBitmaps(),
  // the salon: the pictures for its materials and the two paintings on its side walls
  ...['floor', 'marble', 'plaster', 'side-left', 'side-right'].map((name) => track(loadTexture(`assets/hall/${name}.webp`))),
]).then(async ([painting, painting2, ch1, ch2, , floor, marble, plaster, sideLeft, sideRight]) => {
  paintUniforms.tPainting.value = painting; paintUniforms.tPainting2.value = painting2; paintUniforms.tPlaster.value = plaster;
  const pu = pictureMaterial.uniforms;
  pu.tA.value = painting; pu.tB.value = painting;
  for (const buffer of [ch1, ch2]) films.push(new Film(buffer));
  films[0].want(0, 1);
  resize();
  window.addEventListener('resize', resize);
  hall3d.setAssets({ floor, marble, plaster, sideLeft, sideRight });
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
  update(0);
  hall3d.bakeEnv(renderer, scene);
  await renderer.compileAsync(scene, camera);   // build every shader before the first frame, so nothing stalls later
  renderer.setAnimationLoop(frame);
  sceneReady = true;
  window.__hero3d = { renderer, scene, camera, post, view, T_TOTAL, SEGS, pose(tt, time, dt = 1 / 30) { hold = tt == null ? null : { t: tt, time, dt }; dirty = true; },
    // for looking into how it runs: the level in use, how long the room took to draw when it was timed, the sizes of the screen and of the room's own picture
    get quality() { return { level, fixed: fixedLevel, timed: +tune.ms.toFixed(2), settled: tune.done, plain: plainHall, missedAbove: +pace.limit.toFixed(1), screen: [renderer.domElement.width, renderer.domElement.height], hall: [post.width, post.height] }; },
    get shown() { return shownAt; },
    setLevel(n) { level = Math.max(0, Math.min(QUALITY.length - 1, n)); resize(); }, drawHall,
    open(v) { opening = 0; opened = v; } };   // the opening after Enter, held at a given point (0 dark … 1 open)
}).catch((err) => {
  console.error(err);
  preStatus.textContent = 'Could not load';
});
