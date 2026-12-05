"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";
import { mix, usePalette, type Palette } from "./palette";

/*
 * Hero: a small floating island of Bangladesh trip country. Tea-garden hills, a river with a
 * boat, and the trip's dotted route with three stops: one flagged by rain (marigold), one moved
 * (tea green). A CNG drives the route. Intro plays once on load, then it idles; the island leans
 * toward the pointer. Rendering pauses while the hero is off screen.
 */

type Vec2Ref = React.RefObject<{ x: number; y: number }>;
type NumRef = React.RefObject<number>;

const R = 4.2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeOutBack = (t: number) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
/** Progress (0→1) of an intro step that starts at `start` seconds and lasts `duration`. */
const step = (time: number, start: number, duration: number) => clamp01((time - start) / duration);

/* ─── Geometry ─── */

function height(x: number, z: number): number {
  const bump = (cx: number, cz: number, r: number, h: number) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / r);
  const h =
    bump(-1.4, -1.6, 2.6, 1.7) + bump(-3.0, 0.7, 1.0, 0.45) + bump(0.2, -3.0, 0.9, 0.4) + 0.05 * Math.sin(x * 2.1) * Math.cos(z * 1.7);
  // Flatten towards the rim so the surface meets the island's edge.
  return h * (1 - smoothstep(R * 0.78, R * 0.97, Math.hypot(x, z)));
}

const onTop = (x: number, z: number, lift = 0) => new THREE.Vector3(x, height(x, z) + lift, z);

const ROUTE = new THREE.CatmullRomCurve3(
  [[0.4, 3.3], [0.1, 2.1], [0.7, 0.7], [0.3, -0.5], [-0.6, -1.2], [-1.3, -1.6]].map(([x, z]) => onTop(x, z)),
);
const RIVER = new THREE.CatmullRomCurve3(
  [[2.4, -3.4], [1.7, -1.6], [1.9, 0.2], [2.6, 1.6], [2.5, 3.3]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
);

const PIN_T = [0.16, 0.5, 1];
const LABELS: ({ text: string; dot: "marigold" | "accent" } | null)[] = [
  null,
  { text: "Heavy rain in Jaflong", dot: "marigold" },
  { text: "Moved to Day 3", dot: "accent" },
];

/** Pins stand just beside the road so the CNG passes them; the last one ends the route. */
function pinSpot(t: number) {
  const p = ROUTE.getPointAt(t);
  if (t >= 1) return onTop(p.x, p.z);
  const tangent = ROUTE.getTangentAt(t);
  const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize().multiplyScalar(0.3);
  return onTop(p.x + side.x, p.z + side.z);
}

function teaBushes() {
  const road = ROUTE.getSpacedPoints(80);
  const out: THREE.Vector3[] = [];
  for (let r = 0.45; r <= 2.2; r += 0.27) {
    const n = Math.round((r * Math.PI * 1.5) / 0.2);
    for (let i = 0; i <= n; i++) {
      const a = -0.25 * Math.PI + (i / n) * Math.PI * 1.5;
      const x = -1.4 + r * Math.cos(a);
      const z = -1.6 + r * Math.sin(a);
      if (Math.hypot(x, z) > R * 0.8) continue;
      if (road.some((p) => Math.hypot(p.x - x, p.z - z) < 0.32)) continue;
      out.push(onTop(x, z, 0.04));
    }
  }
  return out;
}

const TREES: [number, number, number][] = [
  [-3.1, 0.4, 1.1], [-2.8, 1.0, 0.9], [-3.4, 1.2, 0.8], [-2.6, 0.1, 0.75], [-1.2, 3.4, 0.7],
  [3.3, -0.9, 1], [3.6, 1.0, 0.85], [3.6, -1.6, 0.8], [2.1, 2.9, 0.75], [1.0, 2.8, 0.9], [-3.4, -0.6, 0.8], [0.9, -2.9, 0.9], [3.0, -2.2, 0.8],
];

/** Paddy fields on the flat land between the hills and the road. */
function paddyCells() {
  const road = ROUTE.getSpacedPoints(80);
  const cells: { p: THREE.Vector3; tone: number }[] = [];
  for (let x = -2.3; x <= -0.3; x += 0.46) {
    for (let z = 0.5; z <= 3.4; z += 0.46) {
      if (Math.hypot(x, z) > R * 0.86) continue;
      if (road.some((p) => Math.hypot(p.x - x, p.z - z) < 0.45)) continue;
      cells.push({ p: onTop(x, z, 0.015), tone: Math.abs(Math.round(x * 7 + z * 13)) % 4 });
    }
  }
  return cells;
}

function riverGeometry() {
  const n = 80;
  const positions: number[] = [];
  const index: number[] = [];
  RIVER.getSpacedPoints(n).forEach((p, i) => {
    const tangent = RIVER.getTangentAt(i / n);
    const w = 0.24 * (0.85 + 0.15 * Math.sin(i * 0.35));
    for (const s of [-1, 1]) {
      const x = p.x + tangent.z * w * s;
      const z = p.z - tangent.x * w * s;
      positions.push(x, height(x, z) + 0.03, z);
    }
    if (i < n) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function useDisposable<T extends { dispose: () => void }>(create: () => T): T {
  const [value] = useState(create);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/* ─── Island ─── */

function Ground({ palette }: { palette: Palette }) {
  const top = useDisposable(() => {
    const g = new THREE.RingGeometry(0, R, 72, 28);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  });
  const river = useDisposable(riverGeometry);
  const clay = mix(palette.raised, "#8a6a48", 0.62);
  return (
    <>
      <mesh geometry={top} receiveShadow>
        <meshStandardMaterial color={mix(palette.accent, palette.background, 0.64)} roughness={1} flatShading />
      </mesh>
      {/* Grass lip, then the clay underside */}
      <mesh position={[0, -0.07, 0]}>
        <cylinderGeometry args={[R, R * 0.985, 0.14, 72, 1, true]} />
        <meshStandardMaterial color={mix(palette.accent, palette.background, 0.5)} roughness={1} flatShading />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <cylinderGeometry args={[R * 0.985, R * 0.8, 0.96, 72, 2, true]} />
        <meshStandardMaterial color={clay} roughness={1} flatShading />
      </mesh>
      <mesh position={[0, -1.1, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[R * 0.8, 72]} />
        <meshStandardMaterial color={mix(clay, palette.foreground, 0.2)} roughness={1} />
      </mesh>
      <mesh geometry={river} receiveShadow>
        <meshStandardMaterial color={mix("#7fa3a6", palette.background, 0.3)} roughness={0.35} metalness={0.05} />
      </mesh>
    </>
  );
}

function TeaGarden({ palette }: { palette: Palette }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const bushes = useMemo(() => teaBushes(), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(0.14, 0.1, 0.14);
    bushes.forEach((p, i) => mesh.setMatrixAt(i, m.compose(p, q, s)));
    mesh.instanceMatrix.needsUpdate = true;
  }, [bushes]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, bushes.length]} castShadow receiveShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial color={mix(palette.accent, palette.background, 0.15)} roughness={0.9} flatShading />
    </instancedMesh>
  );
}

function Paddies({ palette }: { palette: Palette }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const cells = useMemo(() => paddyCells(), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const tones = [
      mix(palette.accent, palette.background, 0.38),
      mix(palette.accent, palette.background, 0.55),
      mix(palette.marigold, palette.background, 0.35),
      mix(palette.accent, palette.marigold, 0.45),
    ].map((c) => new THREE.Color(c));
    const m = new THREE.Matrix4();
    cells.forEach(({ p, tone }, i) => {
      mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z));
      mesh.setColorAt(i, tones[tone]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [cells, palette]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cells.length]} receiveShadow>
      <boxGeometry args={[0.4, 0.04, 0.4]} />
      <meshStandardMaterial roughness={1} />
    </instancedMesh>
  );
}

function Trees({ palette }: { palette: Palette }) {
  const leaf = [mix(palette.accent, palette.foreground, 0.25), mix(palette.accent, palette.background, 0.25)];
  return (
    <>
      {TREES.map(([x, z, s], i) => (
        <group key={i} position={onTop(x, z)} scale={s}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.03, 0.045, 0.2, 6]} />
            <meshStandardMaterial color={mix(palette.foreground, "#8a6a48", 0.5)} roughness={1} />
          </mesh>
          <mesh position={[0, i % 3 === 0 ? 0.36 : 0.42, 0]} castShadow>
            {i % 3 === 0 ? <icosahedronGeometry args={[0.22, 0]} /> : <coneGeometry args={[0.2, 0.52, 6]} />}
            <meshStandardMaterial color={leaf[i % 2]} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Two tin-roof huts on the far bank. */
function Huts({ palette }: { palette: Palette }) {
  const huts: [number, number, number][] = [[3.0, 0.0, 0.4], [3.5, 0.35, -0.5]];
  return (
    <>
      {huts.map(([x, z, yaw]) => (
        <group key={x} position={onTop(x, z)} rotation-y={yaw}>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.2, 0.24]} />
            <meshStandardMaterial color={mix(palette.card, palette.raised, 0.5)} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.27, 0]} rotation-y={Math.PI / 4} castShadow>
            <coneGeometry args={[0.25, 0.16, 4]} />
            <meshStandardMaterial color={mix(palette.foreground, "#8a6a48", 0.35)} roughness={0.6} metalness={0.2} flatShading />
          </mesh>
        </group>
      ))}
    </>
  );
}

function Route({ palette, timeRef }: { palette: Palette; timeRef: NumRef }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dots = useMemo(() => {
    const count = Math.round(ROUTE.getLength() / 0.2);
    return ROUTE.getSpacedPoints(count).map((p) => onTop(p.x, p.z, 0.05));
  }, []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    dots.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    mesh.instanceMatrix.needsUpdate = true;
  }, [dots]);
  useFrame(() => {
    if (ref.current) ref.current.count = Math.round(dots.length * easeOutCubic(step(timeRef.current, 0.9, 1.4)));
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, dots.length]}>
      <sphereGeometry args={[0.05, 10, 8]} />
      <meshStandardMaterial color={palette.foreground} roughness={0.8} />
    </instancedMesh>
  );
}

function Pins({ palette, timeRef, pinsRef }: { palette: Palette; timeRef: NumRef; pinsRef: React.RefObject<(THREE.Group | null)[]> }) {
  const spots = useMemo(() => PIN_T.map(pinSpot), []);
  const colors = [palette.foreground, palette.marigold, palette.accent];
  useFrame(() => {
    spots.forEach((_, i) => {
      const pin = pinsRef.current[i];
      if (pin) pin.scale.setScalar(Math.max(0.0001, easeOutBack(step(timeRef.current, 1.5 + i * 0.28, 0.6))));
    });
  });
  return (
    <>
      {spots.map((p, i) => (
        <group key={i} position={p} scale={0.0001} ref={(g) => void (pinsRef.current[i] = g)}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <sphereGeometry args={[0.17, 24, 16]} />
            <meshStandardMaterial color={colors[i]} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.26, 8]} />
            <meshStandardMaterial color={palette.foreground} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** A green CNG (auto-rickshaw) driving up the route on a loop. Faces +z. */
function Cng({ palette, timeRef, still }: { palette: Palette; timeRef: NumRef; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const ahead = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const t = timeRef.current;
    const lap = still ? 0.3 : (Math.max(0, t - 2.2) * 0.075) % 1;
    const u = 0.03 + lap * 0.86;
    const p = ROUTE.getPointAt(u);
    const q = ROUTE.getPointAt(Math.min(1, u + 0.01));
    g.position.copy(onTop(p.x, p.z));
    g.lookAt(ahead.copy(onTop(q.x, q.z)));
    g.scale.setScalar(Math.max(0.0001, 1.25 * step(t, 2.2, 0.5) * smoothstep(0, 0.05, lap) * (1 - smoothstep(0.93, 1, lap))));
  });
  const body = palette.accent;
  const roof = mix(palette.accent, palette.foreground, 0.4);
  return (
    <group ref={ref} scale={0.0001}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.22, 0.1, 0.36]} />
        <meshStandardMaterial color={body} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.3, -0.02]} castShadow>
        <boxGeometry args={[0.23, 0.035, 0.31]} />
        <meshStandardMaterial color={roof} roughness={0.7} />
      </mesh>
      {[[0.1, 0.12], [-0.1, 0.12], [0.1, -0.15], [-0.1, -0.15]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.22, z]}>
          <boxGeometry args={[0.015, 0.14, 0.015]} />
          <meshStandardMaterial color={palette.foreground} />
        </mesh>
      ))}
      {[[0, 0.15], [0.11, -0.12], [-0.11, -0.12]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.05, z]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.05, 0.05, 0.04, 10]} />
          <meshStandardMaterial color={palette.foreground} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Boat({ palette, timeRef, still }: { palette: Palette; timeRef: NumRef; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const ahead = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const t = timeRef.current;
    const u = still ? 0.42 : (0.3 + t * 0.022) % 1;
    const p = RIVER.getPointAt(u);
    const q = RIVER.getPointAt(Math.min(1, u + 0.01));
    g.position.set(p.x, height(p.x, p.z) + 0.05 + (still ? 0 : Math.sin(t * 2.2) * 0.012), p.z);
    g.lookAt(ahead.set(q.x, g.position.y, q.z));
    g.scale.setScalar(Math.max(0.0001, step(t, 1.6, 0.6) * smoothstep(0, 0.06, u) * (1 - smoothstep(0.94, 1, u))));
  });
  return (
    <group ref={ref} scale={0.0001}>
      <mesh castShadow>
        <boxGeometry args={[0.13, 0.05, 0.4]} />
        <meshStandardMaterial color={mix(palette.foreground, "#8a5a32", 0.55)} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.06, -0.02]}>
        <boxGeometry args={[0.12, 0.07, 0.15]} />
        <meshStandardMaterial color={mix(palette.raised, palette.foreground, 0.25)} roughness={0.9} />
      </mesh>
    </group>
  );
}

const PUFFS: [number, number, number, number][] = [
  [-0.6, 0, 0, 0.42],
  [-0.05, 0.18, 0.05, 0.55],
  [0.5, 0.02, -0.04, 0.45],
  [0.95, -0.08, 0.06, 0.32],
  [0.1, -0.08, 0.3, 0.38],
];
const DROPS = 70;

function Cloud({
  palette,
  timeRef,
  still,
  anchor,
  lift,
  scale,
  delay,
  rain = false,
}: {
  palette: Palette;
  timeRef: NumRef;
  still: boolean;
  anchor: THREE.Vector3;
  lift: number;
  scale: number;
  delay: number;
  rain?: boolean;
}) {
  const cloud = useRef<THREE.Group>(null);
  const drops = useRef<THREE.InstancedMesh>(null);
  const offsets = useMemo(
    () =>
      Array.from({ length: DROPS }, (_, i) => ({
        x: (((i * 37) % 100) / 100 - 0.5) * 1.6,
        z: (((i * 61) % 100) / 100 - 0.5) * 0.7,
        o: ((i * 17) % 100) / 100,
      })),
    [],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(() => {
    const g = cloud.current;
    if (!g) return;
    const t = timeRef.current;
    const appear = easeOutCubic(step(t, delay, 0.9));
    g.position.set(anchor.x + (still ? 0 : Math.sin(t * 0.3 + delay) * 0.15), anchor.y + lift - (1 - appear) * 0.5, anchor.z);
    g.scale.setScalar(Math.max(0.0001, scale * appear));
    const r = drops.current;
    if (!r) return;
    const fallTo = lift - 0.35;
    offsets.forEach((d, i) => {
      const fall = (d.o + (still ? 0 : t * 0.8)) % 1;
      r.setMatrixAt(i, m.makeTranslation(d.x, -0.25 - (fall * fallTo) / scale, d.z));
    });
    r.instanceMatrix.needsUpdate = true;
  });
  return (
    <group ref={cloud} scale={0.0001}>
      {PUFFS.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={mix(palette.card, palette.foreground, rain ? 0.2 : 0.06)} roughness={1} flatShading />
        </mesh>
      ))}
      {rain ? (
        <instancedMesh ref={drops} args={[undefined, undefined, DROPS]}>
          <boxGeometry args={[0.016, 0.24, 0.016]} />
          <meshBasicMaterial color={mix(palette.foreground, palette.background, 0.2)} transparent opacity={0.7} depthWrite={false} />
        </instancedMesh>
      ) : null}
    </group>
  );
}

function Island({ children, timeRef, pointerRef, still }: { children: React.ReactNode; timeRef: NumRef; pointerRef: Vec2Ref; still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const lean = useRef({ x: 0, y: 0 });
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const t = timeRef.current;
    const rise = easeOutCubic(step(t, 0, 1.4));
    const k = Math.min(1, delta * 2.5);
    lean.current.x += (pointerRef.current.x - lean.current.x) * k;
    lean.current.y += (pointerRef.current.y - lean.current.y) * k;
    g.position.y = -(1 - rise) * 1.2 + (still ? 0 : Math.sin(t * 0.8) * 0.06);
    g.scale.setScalar(0.88 + 0.12 * rise);
    g.rotation.y = -0.32 - (1 - rise) * 0.6 + lean.current.x * 0.2 + (still ? 0 : Math.sin(t * 0.21) * 0.05);
    g.rotation.x = lean.current.y * 0.05;
  });
  return <group ref={ref}>{children}</group>;
}

/** Soft contact shadow under the floating island. */
function GroundShadow({ palette, timeRef, still }: { palette: Palette; timeRef: NumRef; still: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const texture = useDisposable(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(0,0,0,0.55)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(canvas);
  });
  useFrame(() => {
    const t = timeRef.current;
    const s = easeOutCubic(step(t, 0, 1.4)) * (still ? 1 : 1 - Math.sin(t * 0.8) * 0.03);
    ref.current?.scale.setScalar(Math.max(0.0001, s));
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position={[0, -2.1, 0]}>
      <planeGeometry args={[8.6, 4.6]} />
      <meshBasicMaterial map={texture} color={palette.foreground} transparent opacity={0.28} depthWrite={false} />
    </mesh>
  );
}

/* ─── Frame plumbing ─── */

function Clock({ timeRef, still }: { timeRef: NumRef; still: boolean }) {
  // Own clock (not elapsed time) so a paused, off-screen hero resumes where it left off.
  useFrame((_, delta) => {
    timeRef.current = still ? 60 : timeRef.current + Math.min(delta, 0.1);
  }, -2);
  return null;
}

const FOV = 28;
const BASE_DISTANCE = Math.hypot(7.4, 12.6);
const ISLAND_HALF_WIDTH = 5.15;

function CameraFit() {
  useFrame(({ camera, size }) => {
    // Back the camera off until the island (plus a margin) fits the canvas width.
    const aspect = size.width / size.height;
    const pull = Math.max(1, ISLAND_HALF_WIDTH / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect * BASE_DISTANCE));
    camera.position.set(0, 7.4 * pull, 12.6 * pull);
    camera.lookAt(0, 0.1, 0);
  }, -1);
  return null;
}

/** HTML labels pinned to the 3D stops (projected each frame; sharp text, no 3D font). */
function Labels({ pinsRef, labelsRef, timeRef }: { pinsRef: React.RefObject<(THREE.Group | null)[]>; labelsRef: React.RefObject<(HTMLDivElement | null)[]>; timeRef: NumRef }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const shown = timeRef.current > 2.7;
    pinsRef.current.forEach((pin, i) => {
      const el = labelsRef.current[i];
      if (!pin || !el) return;
      pin.getWorldPosition(v);
      v.y += 0.75;
      v.project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = shown ? "1" : "0";
    });
  });
  return null;
}

export default function HeroScene({ still }: { still: boolean }) {
  const palette = usePalette();
  const wrapRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pinsRef = useRef<(THREE.Group | null)[]>([]);
  const labelsRef = useRef<(HTMLDivElement | null)[]>([]);
  const [inView, setInView] = useState(true);
  const [ready, setReady] = useState(false);
  const rainAnchor = useMemo(() => pinSpot(PIN_T[1]).add(new THREE.Vector3(0, 0, 0.35)), []);
  const farAnchor = useMemo(() => new THREE.Vector3(-2.6, 0, 2.2), []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (still) return;
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [still]);

  return (
    <div ref={wrapRef} className={cn("relative h-full w-full transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}>
      <Canvas
        frameloop={still ? "demand" : inView ? "always" : "never"}
        dpr={[1, 1.75]}
        shadows
        camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 7.4, 12.6] }}
        gl={{ antialias: true, alpha: true, powerPreference: "default" }}
        onCreated={() => setReady(true)}
      >
        <hemisphereLight args={[palette.card, palette.raised, 1.5]} />
        <directionalLight
          position={[5, 10, 6]}
          intensity={2.3}
          color="#fff1d6"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
        />
        <Clock timeRef={timeRef} still={still} />
        <CameraFit />
        <GroundShadow palette={palette} timeRef={timeRef} still={still} />
        <Island timeRef={timeRef} pointerRef={pointerRef} still={still}>
          <Ground palette={palette} />
          <TeaGarden palette={palette} />
          <Paddies palette={palette} />
          <Trees palette={palette} />
          <Huts palette={palette} />
          <Route palette={palette} timeRef={timeRef} />
          <Pins palette={palette} timeRef={timeRef} pinsRef={pinsRef} />
          <Cng palette={palette} timeRef={timeRef} still={still} />
          <Boat palette={palette} timeRef={timeRef} still={still} />
          <Cloud palette={palette} timeRef={timeRef} still={still} anchor={rainAnchor} lift={1.75} scale={0.7} delay={1.2} rain />
          <Cloud palette={palette} timeRef={timeRef} still={still} anchor={farAnchor} lift={2.9} scale={0.6} delay={1.6} />
        </Island>
        <Labels pinsRef={pinsRef} labelsRef={labelsRef} timeRef={timeRef} />
      </Canvas>
      {LABELS.map((label, i) =>
        label ? (
          <div
            key={label.text}
            ref={(el) => void (labelsRef.current[i] = el)}
            className="pointer-events-none absolute top-0 left-0 flex items-center gap-2 rounded-full border bg-card/90 px-3 py-1.5 text-xs font-medium whitespace-nowrap opacity-0 shadow-[0_6px_16px_-8px_rgb(31_27_22/0.3)] backdrop-blur-sm transition-opacity duration-500"
          >
            <span className={cn("size-2 rounded-full", label.dot === "marigold" ? "bg-[#e0b155]" : "bg-accent")} />
            {label.text}
          </div>
        ) : null,
      )}
    </div>
  );
}
