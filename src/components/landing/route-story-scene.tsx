"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { BEATS, beat, type Story } from "./story";

/* ─── Palette from the design tokens (follows light/dark theme) ─── */

type Palette = { background: string; foreground: string; raised: string; accent: string; marigold: string; card: string };

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const dark = document.documentElement.classList.contains("dark");
  return {
    background: v("--background", "#f7f4ee"),
    foreground: v("--foreground", "#1f1b16"),
    raised: v("--raised", "#efe9df"),
    card: v("--card", "#fffdf9"),
    accent: v("--accent", "#2f6b4f"),
    // Marigold is the "affected" colour (same as the step dots on the landing page).
    marigold: dark ? "#f0c873" : "#e0b155",
  };
}

function usePalette(): Palette {
  const [palette, setPalette] = useState<Palette>(readPalette);
  useEffect(() => {
    const observer = new MutationObserver(() => setPalette(readPalette()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => observer.disconnect();
  }, []);
  return palette;
}

const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

/* ─── Geometry: gentle hills, a route across them, a detour around the rain ─── */

function height(x: number, z: number): number {
  const bump = (cx: number, cz: number, r: number, h: number) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / r);
  return (
    bump(-3.2, -2.2, 6, 1.5) +
    bump(2.8, -3.2, 7, 2.1) +
    bump(6.5, 1.5, 5, 1.1) +
    bump(-7, -1, 5, 0.9) +
    0.18 * Math.sin(x * 1.25) * Math.cos(z * 1.05)
  );
}

const onGround = (x: number, z: number, lift = 0.12) => new THREE.Vector3(x, height(x, z) + lift, z);

const ROUTE = new THREE.CatmullRomCurve3(
  [[-8.5, 3.2], [-5.6, 1.6], [-2.8, 0.4], [0, -0.2], [2.8, 0.9], [5.4, -0.4], [8.6, -1.8]].map(([x, z]) => onGround(x, z)),
);
const DETOUR = new THREE.CatmullRomCurve3(
  [[-5.6, 1.6], [-4.2, 3.6], [-1.2, 4.3], [1.8, 3.4], [2.8, 0.9]].map(([x, z]) => onGround(x, z)),
);

const STOP_T = [0.08, 0.31, 0.44, 0.64, 0.9];
const AFFECTED = [1, 2]; // the two stops under the rain
const MOVED_TO = [0.42, 0.68]; // where they land on the detour

/** Evenly spaced points along a curve, each set back onto the terrain (the curve itself can dip under a hill). */
function dotsAlong(curve: THREE.Curve<THREE.Vector3>, spacing: number) {
  const count = Math.max(2, Math.round(curve.getLength() / spacing));
  return curve.getSpacedPoints(count).map((p) => onGround(p.x, p.z, 0.14));
}

const groundAt = (curve: THREE.Curve<THREE.Vector3>, t: number) => {
  const p = curve.getPointAt(t);
  return onGround(p.x, p.z, 0);
};

/* ─── Scene pieces ─── */

function Terrain({ palette }: { palette: Palette }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(30, 20, 72, 48);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color={mix(palette.raised, palette.foreground, 0.05)} roughness={1} flatShading />
    </mesh>
  );
}

function Dots({ points, color, radius = 0.05, drawnRef }: { points: THREE.Vector3[]; color: string; radius?: number; drawnRef?: React.RefObject<number> }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    points.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    mesh.instanceMatrix.needsUpdate = true;
  }, [points]);
  useFrame(() => {
    if (ref.current && drawnRef) ref.current.count = Math.round(points.length * drawnRef.current);
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[radius, 10, 8]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </instancedMesh>
  );
}

function Stops({ palette, smoothRef }: { palette: Palette; smoothRef: React.RefObject<number> }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const materials = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const colors = useMemo(
    () => ({ ink: new THREE.Color(palette.foreground), marigold: new THREE.Color(palette.marigold), accent: new THREE.Color(palette.accent) }),
    [palette],
  );
  const home = useMemo(() => STOP_T.map((t) => groundAt(ROUTE, t)), []);
  const target = useMemo(() => MOVED_TO.map((t) => groundAt(DETOUR, t)), []);
  const scratch = useMemo(() => new THREE.Color(), []);

  useFrame(() => {
    const p = smoothRef.current;
    const affected = beat(p, BEATS.rain);
    const move = beat(p, BEATS.move);
    home.forEach((h, i) => {
      const group = refs.current[i];
      const material = materials.current[i];
      if (!group || !material) return;
      const slot = AFFECTED.indexOf(i);
      if (slot === -1) {
        group.position.copy(h);
        material.color.copy(colors.ink);
        return;
      }
      // Lift off the route in an arc and settle on the detour.
      group.position.lerpVectors(h, target[slot], move);
      group.position.y += Math.sin(move * Math.PI) * 0.9;
      scratch.copy(colors.ink).lerp(colors.marigold, affected);
      material.color.copy(scratch.lerp(colors.accent, move));
      const s = 1 + 0.25 * affected * (1 - move);
      group.scale.setScalar(s);
    });
  });

  return (
    <>
      {home.map((_, i) => (
        <group key={i} ref={(g) => void (refs.current[i] = g)}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <sphereGeometry args={[0.2, 24, 16]} />
            <meshStandardMaterial ref={(m) => void (materials.current[i] = m)} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.26, 8]} />
            <meshStandardMaterial color={palette.foreground} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </>
  );
}

const RAIN_DROPS = 140;

function RainCloud({ palette, smoothRef }: { palette: Palette; smoothRef: React.RefObject<number> }) {
  const cloud = useRef<THREE.Group>(null);
  const rain = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const center = useMemo(() => {
    const a = groundAt(ROUTE, STOP_T[1]);
    const b = groundAt(ROUTE, STOP_T[2]);
    return a.add(b).multiplyScalar(0.5);
  }, []);
  const drops = useMemo(
    () =>
      Array.from({ length: RAIN_DROPS }, (_, i) => ({
        x: (((i * 37) % 100) / 100 - 0.5) * 3.2,
        z: (((i * 61) % 100) / 100 - 0.5) * 1.8,
        offset: ((i * 17) % 100) / 100,
      })),
    [],
  );
  const matrix = useMemo(() => new THREE.Matrix4(), []);
  const puffs: [number, number, number, number][] = [
    [-0.9, 0, 0, 0.62],
    [-0.2, 0.25, 0.1, 0.8],
    [0.6, 0.05, -0.05, 0.66],
    [1.2, -0.12, 0.1, 0.48],
    [0.15, -0.1, 0.45, 0.55],
  ];

  useFrame((state) => {
    const p = smoothRef.current;
    const visible = beat(p, BEATS.rain) * (1 - beat(p, [BEATS.move[0], BEATS.move[1] - 0.05]));
    const g = cloud.current;
    const r = rain.current;
    if (!g || !r) return;
    g.visible = r.visible = visible > 0.01;
    if (!g.visible) return;
    g.position.set(center.x, center.y + 2.9 - (1 - visible) * 1.0, center.z);
    g.scale.setScalar(0.5 + 0.3 * visible);
    // Rain falls in a loop; it only runs while the cloud is on screen.
    const time = state.clock.elapsedTime;
    drops.forEach((d, i) => {
      const fall = (d.offset + time * 0.9) % 1;
      matrix.makeTranslation(d.x, -0.4 - fall * 3.4, d.z);
      r.setMatrixAt(i, matrix);
    });
    r.instanceMatrix.needsUpdate = true;
    (r.material as THREE.MeshBasicMaterial).opacity = 0.45 * visible;
    invalidate();
  });

  const cloudColor = mix(palette.card, palette.foreground, 0.22);
  return (
    <group ref={cloud} visible={false}>
      {puffs.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={cloudColor} roughness={1} flatShading />
        </mesh>
      ))}
      <instancedMesh ref={rain} args={[undefined, undefined, RAIN_DROPS]} visible={false}>
        <boxGeometry args={[0.012, 0.22, 0.012]} />
        <meshBasicMaterial color={mix(palette.foreground, palette.background, 0.35)} transparent opacity={0} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

/* ─── Camera follows the story ─── */

const SHOTS: { at: number; pos: [number, number, number]; look: [number, number, number] }[] = [
  { at: 0, pos: [0.5, 9.5, 15], look: [0, 0.6, 0] },
  { at: 0.3, pos: [-4.2, 5.4, 8.6], look: [-3.6, 1.2, 0.8] },
  { at: 0.6, pos: [-1.6, 8.8, 11.5], look: [-1.4, 0.6, 2] },
  { at: 1, pos: [2.2, 7.2, 12.5], look: [0, 0.7, 1.2] },
];

function CameraRig({ smoothRef }: { smoothRef: React.RefObject<number> }) {
  const look = useMemo(() => new THREE.Vector3(), []);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const p = smoothRef.current;
    const i = Math.max(0, SHOTS.findIndex((s) => s.at >= p) - 1);
    const from = SHOTS[i];
    const to = SHOTS[Math.min(i + 1, SHOTS.length - 1)];
    const t = beat(p, [from.at, to.at === from.at ? from.at + 1 : to.at]);
    look.lerpVectors(a.set(...from.look), b.set(...to.look), t);
    camera.position.lerpVectors(a.set(...from.pos), b.set(...to.pos), t);
    // Narrow (portrait) canvases see less sideways: back the camera off along its view line.
    const pullBack = Math.min(1.9, Math.max(1, 1.3 / (size.width / size.height)));
    camera.position.sub(look).multiplyScalar(pullBack).add(look);
    camera.lookAt(look);
  });
  return null;
}

/**
 * Eases the raw scroll progress so the scene glides instead of stepping with the wheel, and
 * keeps requesting frames (frameloop="demand") only until it has caught up.
 */
function Driver({ storyRef, smoothRef, detourDrawnRef }: { storyRef: React.RefObject<Story>; smoothRef: React.RefObject<number>; detourDrawnRef: React.RefObject<number> }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const story = storyRef.current;
    story.invalidate = invalidate;
    return () => {
      story.invalidate = null;
    };
  }, [storyRef, invalidate]);
  useFrame((_, delta) => {
    const { progress } = storyRef.current;
    const gap = progress - smoothRef.current;
    smoothRef.current += gap * Math.min(1, delta * 6);
    if (Math.abs(gap) < 0.0005) smoothRef.current = progress;
    else invalidate();
    detourDrawnRef.current = beat(smoothRef.current, BEATS.detour);
  }, -1);
  return null;
}

export default function RouteStoryScene({ storyRef }: { storyRef: React.RefObject<Story> }) {
  const palette = usePalette();
  const smoothRef = useRef(0);
  const detourDrawnRef = useRef(0);
  const routeDots = useMemo(() => dotsAlong(ROUTE, 0.26), []);
  const detourDots = useMemo(() => dotsAlong(DETOUR, 0.22), []);

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      shadows
      camera={{ fov: 34, near: 0.1, far: 80, position: SHOTS[0].pos }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      aria-hidden="true"
    >
      <fog attach="fog" args={[palette.background, 15, 30]} />
      <hemisphereLight args={[palette.card, palette.raised, 1.5]} />
      <directionalLight
        position={[6, 11, 5]}
        intensity={2.4}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <Driver storyRef={storyRef} smoothRef={smoothRef} detourDrawnRef={detourDrawnRef} />
      <CameraRig smoothRef={smoothRef} />
      <Terrain palette={palette} />
      <Dots points={routeDots} color={mix(palette.foreground, palette.background, 0.45)} />
      <Dots points={detourDots} color={palette.accent} radius={0.055} drawnRef={detourDrawnRef} />
      <Stops palette={palette} smoothRef={smoothRef} />
      <RainCloud palette={palette} smoothRef={smoothRef} />
    </Canvas>
  );
}
