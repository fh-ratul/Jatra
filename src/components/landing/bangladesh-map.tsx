/*
 * Bangladesh with the landing's example trip drawn on it. The outline is Natural Earth's 1:110m country polygon
 * (public domain), smoothed with Catmull-Rom curves. Everything is computed once at build time; the page ships
 * plain SVG, animated by CSS (route-landing.css) and one SMIL <animateMotion> for the travelling marker.
 */

type Point = readonly [number, number];
type Cubic = readonly [Point, Point, Point, Point];

const OUTLINE: Point[] = [
  [92.6727, 22.0412], [92.6523, 21.324], [92.3032, 21.4755], [92.3686, 20.6709], [92.0829, 21.1922], [92.0252, 21.7016],
  [91.8349, 22.1829], [91.4171, 22.765], [90.496, 22.805], [90.587, 22.3928], [90.273, 21.8364], [89.8475, 22.0391],
  [89.702, 21.8571], [89.4189, 21.9662], [89.032, 22.0557], [88.8763, 22.8791], [88.5298, 23.6311], [88.6999, 24.2337],
  [88.0844, 24.5017], [88.3064, 24.8661], [88.9316, 25.2387], [88.2098, 25.7681], [88.563, 26.4465], [89.3551, 26.0144],
  [89.8325, 25.9651], [89.9207, 25.2698], [90.8722, 25.1326], [91.7996, 25.1474], [92.3762, 24.9767], [91.9151, 24.1304],
  [91.4677, 24.0726], [91.159, 23.5035], [91.7065, 22.9853], [91.8699, 23.6243], [92.146, 23.6275],
];

const RIVERS: Point[][] = [
  [[89.86, 25.95], [89.72, 25.3], [89.69, 24.6], [89.74, 23.88]],
  [[88.15, 24.55], [88.6, 24.32], [89.2, 24.02], [89.74, 23.85], [90.3, 23.55], [90.6, 23.22]],
  [[91.05, 24.55], [90.98, 24.05], [90.72, 23.55], [90.6, 23.22], [90.66, 22.7], [90.78, 22.2]],
  [[89.9, 25.2], [90.4, 24.78], [90.98, 24.05]],
];

/** The trip: stops, plus unnamed waypoints that keep the line on land (round Tripura, not through it). */
const ROUTE: { at: Point; stop?: string; coords?: string }[] = [
  { at: [90.41, 23.81], stop: "Dhaka", coords: "23.81°N 90.41°E" },
  { at: [91.2, 24.72] },
  { at: [92.1, 24.98], stop: "Jaintapur", coords: "25.13°N 92.12°E" },
  { at: [91.73, 24.31], stop: "Srimangal", coords: "24.31°N 91.73°E" },
  { at: [91.05, 23.45] },
  { at: [91.78, 22.88] },
  { at: [92.1, 23.33], stop: "Sajek", coords: "23.38°N 92.29°E" },
  { at: [92.02, 22.4] },
  { at: [91.98, 21.45], stop: "Cox’s Bazar", coords: "21.43°N 92.01°E" },
];

const project = ([lon, lat]: Point): Point => [(lon - 88) * 110 * 0.914 + 20, (26.7 - lat) * 110 + 10];

function catmullRom(points: Point[], closed: boolean): Cubic[] {
  const n = points.length;
  const at = (i: number) => points[closed ? (i + n) % n : Math.min(Math.max(i, 0), n - 1)];
  const count = closed ? n : n - 1;
  return Array.from({ length: count }, (_, i) => {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return [p1, c1, c2, p2] as const;
  });
}

const n1 = (v: number) => v.toFixed(1);
const toPath = (curves: Cubic[]) =>
  `M${n1(curves[0][0][0])} ${n1(curves[0][0][1])}` +
  curves.map(([, c1, c2, p]) => `C${n1(c1[0])} ${n1(c1[1])} ${n1(c2[0])} ${n1(c2[1])} ${n1(p[0])} ${n1(p[1])}`).join("");

function length([p0, c1, c2, p3]: Cubic): number {
  let total = 0;
  let prev = p0;
  for (let k = 1; k <= 200; k++) {
    const t = k / 200;
    const u = 1 - t;
    const point: Point = [
      u ** 3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * p3[0],
      u ** 3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * p3[1],
    ];
    total += Math.hypot(point[0] - prev[0], point[1] - prev[1]);
    prev = point;
  }
  return total;
}

const country = `${toPath(catmullRom(OUTLINE.map(project), true))}Z`;
const rivers = RIVERS.map((river) => toPath(catmullRom(river.map(project), false)));
const routeCurves = catmullRom(ROUTE.map((p) => project(p.at)), false);
const route = toPath(routeCurves);
const lengths = routeCurves.map(length);
const totalLength = lengths.reduce((a, b) => a + b, 0);
const stopIndexes = ROUTE.flatMap((p, i) => (p.stop ? [i] : []));

/** Where each stop sits along the route, 0 to 1. */
export const stopFractions = stopIndexes.map((i) => lengths.slice(0, i).reduce((a, b) => a + b, 0) / totalLength);
const legs = stopIndexes.slice(0, -1).map((from, i) => toPath(routeCurves.slice(from, stopIndexes[i + 1])));
const stops = stopIndexes.map((i) => {
  const [x, y] = project(ROUTE[i].at);
  return { name: ROUTE[i].stop ?? "", coords: ROUTE[i].coords ?? "", x, y };
});

/*
 * The hero loop is 10 s: the marker reaches stop i at 20% * i, waits until 20% * i + 12%, then travels on.
 * The pins, the hero's stop list and its cards use the same 10 s cycle, offset by 2 s per stop.
 */
const keyTimes = "0;0.12;0.2;0.32;0.4;0.52;0.6;0.72;0.8;1";
const keyPoints = [0, 0, stopFractions[1], stopFractions[1], stopFractions[2], stopFractions[2], stopFractions[3], stopFractions[3], 1, 1]
  .map((v) => v.toFixed(4))
  .join(";");

/** CSS for the orange line that follows the marker (stroke-dashoffset on a pathLength="1" path). */
export const routeProgressKeyframes =
  `@keyframes rl-progress{0%,12%{stroke-dashoffset:1}` +
  [1, 2, 3].map((s) => `${20 * s}%,${20 * s + 12}%{stroke-dashoffset:${(1 - stopFractions[s]).toFixed(4)}}`).join("") +
  `80%,100%{stroke-dashoffset:0}}`;

type Props = {
  /** "live" moves a marker along the route on a loop; "legs" draws each leg as the matching stop card scrolls in. */
  mode: "live" | "legs";
  id: string;
  className?: string;
};

export function BangladeshMap({ mode, id, className }: Props) {
  return (
    <svg
      viewBox="0 0 520 690"
      className={className}
      role="img"
      aria-label="Map of Bangladesh with the example trip: Dhaka, Jaintapur, Srimangal, Sajek and Cox’s Bazar"
    >
      <defs>
        <pattern id={`${id}-dots`} width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.25" fill="#0f2621" fillOpacity=".2" />
        </pattern>
      </defs>
      <path d={country} fill="#e2e7da" />
      <path d={country} fill={`url(#${id}-dots)`} />
      <path d={country} fill="none" stroke="#0f2621" strokeOpacity=".45" strokeWidth="1.4" strokeLinejoin="round" />
      <g fill="none" stroke="#7fb0c4" strokeWidth="1.8" strokeLinecap="round">
        {rivers.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <text x="250" y="664" className="rl-map-sea">
        Bay of Bengal
      </text>
      <path d={route} fill="none" stroke="#0f2621" strokeOpacity=".3" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
      {mode === "live" ? (
        <path id={`${id}-route`} className="rl-progress" pathLength={1} d={route} fill="none" stroke="#ff8a1f" strokeWidth="4.5" strokeLinecap="round" />
      ) : (
        legs.map((d, i) => (
          <path key={d} className={`rl-leg rl-leg-${i + 1}`} pathLength={1} d={d} fill="none" stroke="#ff8a1f" strokeWidth="4.5" strokeLinecap="round" />
        ))
      )}
      {stops.map((stop, i) => (
        <g key={stop.name}>
          {mode === "live" && (
            <>
              <circle className="rl-ring" cx={stop.x} cy={stop.y} r="7" fill="none" stroke="#ff8a1f" strokeWidth="2" style={{ animationDelay: `${i * 0.5}s` }} />
              <circle className="rl-pin rl-pin-live" cx={stop.x} cy={stop.y} r="7" stroke="#0f2621" strokeWidth="2.5" style={{ animationDelay: `${i * 2}s` }} />
            </>
          )}
          {mode === "legs" && <circle cx={stop.x} cy={stop.y} r="7" fill="#fbfcf8" stroke="#0f2621" strokeWidth="2.5" />}
          <text x={stop.x - 16} y={stop.y + 5} textAnchor="end" className="rl-map-name">
            {stop.name}
          </text>
          <text x={stop.x - 16} y={stop.y + 21} textAnchor="end" className="rl-map-coords">
            {stop.coords}
          </text>
        </g>
      ))}
      {mode === "live" && (
        <g className="rl-marker">
          <circle r="15" fill="#ff8a1f" fillOpacity=".28" />
          <circle r="8" fill="#0f2621" />
          <circle r="3.2" fill="#ff8a1f" />
          <animateMotion dur="10s" repeatCount="indefinite" calcMode="linear" keyPoints={keyPoints} keyTimes={keyTimes}>
            <mpath href={`#${id}-route`} />
          </animateMotion>
        </g>
      )}
    </svg>
  );
}
