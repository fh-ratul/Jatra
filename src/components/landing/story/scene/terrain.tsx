"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import {
  CHANNEL_HALF_WIDTH,
  LALAKHAL,
  RATARGUL,
  RIVER_HALF_WIDTH,
  STOP_INDICES,
  TERRAIN,
  WATER_LEVEL,
  channelCurve,
  colors,
  distanceToRoute,
  rng,
  routeCurve,
  routeLitByChapter,
  routePoint,
  riverZ,
  terrainHeight,
  waterDepth,
} from "./world-data";

const ground = {
  valley: new THREE.Color("#93c27c"),
  tea: new THREE.Color("#5e9b57"),
  hill: new THREE.Color("#6da669"),
  high: new THREE.Color("#86a77e"),
  bank: new THREE.Color("#cdbf9e"),
  bed: new THREE.Color("#6b9384"),
  verge: new THREE.Color("#b8c48c"),
};

function groundColor(x: number, z: number, h: number, out: THREE.Color, jitter: number) {
  const water = waterDepth(x, z);
  if (water > 0.4) return out.copy(ground.bed);
  if (water > -2.5) return out.copy(ground.bank);
  out.copy(ground.valley);
  const lift = THREE.MathUtils.smoothstep(h, 1.5, 6);
  out.lerp(z > -25 ? ground.tea : ground.hill, lift);
  out.lerp(ground.high, THREE.MathUtils.smoothstep(h, 18, 30));
  if (distanceToRoute(x, z) < 5) out.lerp(ground.verge, 0.5);
  return out.offsetHSL(0, 0, jitter);
}

/** One low-poly ground mesh: flat along the route, hills either side, carved river and lakes. */
function Ground() {
  const { low } = useClock();
  const geometry = useMemo(() => {
    const step = low ? 3.2 : 2.2;
    const width = TERRAIN.maxX - TERRAIN.minX;
    const depth = TERRAIN.maxZ - TERRAIN.minZ;
    const g = new THREE.PlaneGeometry(width, depth, Math.round(width / step), Math.round(depth / step));
    g.rotateX(-Math.PI / 2);
    g.translate((TERRAIN.minX + TERRAIN.maxX) / 2, 0, (TERRAIN.minZ + TERRAIN.maxZ) / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colorArray = new Float32Array(pos.count * 3);
    const color = new THREE.Color();
    const r = rng(21);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + (r() - 0.5) * step * 0.35;
      const z = pos.getZ(i) + (r() - 0.5) * step * 0.35;
      const h = terrainHeight(x, z);
      pos.setXYZ(i, x, h, z);
      groundColor(x, z, h, color, (r() - 0.5) * 0.035).toArray(colorArray, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colorArray, 3));
    g.computeVertexNormals();
    return g;
  }, [low]);
  return (
    <mesh geometry={geometry}>
      <meshLambertMaterial vertexColors flatShading />
    </mesh>
  );
}

/** Blue ridges far beyond the valley (the Meghalaya hills seen from Jaflong). */
function Mountains() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const peaks = useMemo(() => {
    const r = rng(5);
    const list: { x: number; z: number; h: number; w: number }[] = [];
    for (let x = -330; x <= 330; x += 34) {
      // A gap straight ahead, where the sun rises and sets over the valley.
      if (Math.abs(x) < 50) continue;
      list.push({ x: x + r() * 20, z: -330 - r() * 60, h: 30 + r() * 40, w: 60 + r() * 40 });
    }
    for (let z = -260; z <= 120; z += 50) {
      list.push({ x: -250 - r() * 40, z, h: 30 + r() * 30, w: 50 + r() * 30 });
      list.push({ x: 250 + r() * 40, z, h: 30 + r() * 30, w: 50 + r() * 30 });
    }
    return list;
  }, []);
  const setRef = (mesh: THREE.InstancedMesh | null) => {
    ref.current = mesh;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    peaks.forEach((p, i) => {
      dummy.position.set(p.x, p.h / 2 - 4, p.z);
      dummy.scale.set(p.w, p.h, p.w * 0.7);
      dummy.rotation.y = i * 0.7;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return (
    <instancedMesh ref={setRef} args={[undefined, undefined, peaks.length]} frustumCulled={false}>
      <coneGeometry args={[1, 1, 6]} />
      <meshLambertMaterial color="#8fb0a6" flatShading />
    </instancedMesh>
  );
}

const waterVertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/** Flat water with slow moving streaks of light. */
const waterFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uLight;
  uniform float uShade;
  uniform float uTime;
  #include <fog_pars_fragment>
  varying vec3 vWorld;
  void main() {
    float s = sin(vWorld.x * 0.32 + vWorld.z * 0.1 - uTime * 0.8) * sin(vWorld.z * 0.55 - vWorld.x * 0.05 + uTime * 0.45);
    float streak = smoothstep(0.8, 0.97, s);
    vec3 col = mix(uColor, uLight, streak * 0.6) * uShade;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

function useWaterMaterial(color: string) {
  const clock = useClock();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: waterVertex,
        fragmentShader: waterFragment,
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          { uColor: { value: new THREE.Color(color) }, uLight: { value: new THREE.Color("#ecfbf6") }, uShade: { value: 1 }, uTime: { value: 0 } },
        ]),
      }),
    [color],
  );
  useFrame(() => {
    material.uniforms.uTime.value = clock.time;
    material.uniforms.uShade.value = 1 - 0.5 * clock.mood.dusk - 0.25 * clock.mood.rain;
  });
  return material;
}

/** A flat strip along a list of centre points, `half` wide either side, lying at height `y`. */
function stripGeometry(points: THREE.Vector3[], half: number, y: (p: THREE.Vector3) => number) {
  const positions: number[] = [];
  const index: number[] = [];
  const side = new THREE.Vector3();
  points.forEach((p, i) => {
    const next = points[Math.min(i + 1, points.length - 1)];
    const prev = points[Math.max(i - 1, 0)];
    side.set(next.z - prev.z, 0, -(next.x - prev.x)).normalize().multiplyScalar(half);
    positions.push(p.x + side.x, y(p), p.z + side.z, p.x - side.x, y(p), p.z - side.z);
    if (i > 0) {
      const a = (i - 1) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function Water() {
  const river = useWaterMaterial(colors.river);
  const lake = useWaterMaterial(colors.lalakhal);
  const swamp = useWaterMaterial(colors.swamp);
  const riverGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let x = TERRAIN.minX; x <= TERRAIN.maxX; x += 3) points.push(new THREE.Vector3(x, 0, riverZ(x)));
    return stripGeometry(points, RIVER_HALF_WIDTH + 2, () => WATER_LEVEL);
  }, []);
  const channelGeometry = useMemo(
    () => stripGeometry(channelCurve.getSpacedPoints(40), CHANNEL_HALF_WIDTH + 0.6, () => WATER_LEVEL + 0.02),
    [],
  );
  return (
    <>
      <mesh geometry={riverGeometry} material={river} />
      <mesh geometry={channelGeometry} material={river} />
      <mesh material={lake} position={[LALAKHAL.x, WATER_LEVEL, LALAKHAL.z]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[LALAKHAL.r + 2.5, 40]} />
      </mesh>
      <mesh material={swamp} position={[RATARGUL.x, WATER_LEVEL, RATARGUL.z]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[RATARGUL.r + 2.5, 40]} />
      </mesh>
    </>
  );
}

/** The sandy road, following the ground, broken where the route crosses water by boat. */
function Road() {
  const geometry = useMemo(() => {
    const samples = routeCurve.getSpacedPoints(700);
    const positions: number[] = [];
    const index: number[] = [];
    const side = new THREE.Vector3();
    let prevDry = false;
    samples.forEach((p, i) => {
      const next = samples[Math.min(i + 1, samples.length - 1)];
      const prev = samples[Math.max(i - 1, 0)];
      side.set(next.z - prev.z, 0, -(next.x - prev.x)).normalize().multiplyScalar(1.7);
      const dry = waterDepth(p.x, p.z) < -1;
      const l = [p.x + side.x, p.z + side.z];
      const r = [p.x - side.x, p.z - side.z];
      positions.push(l[0], terrainHeight(l[0], l[1]) + 0.08, l[1], r[0], terrainHeight(r[0], r[1]) + 0.08, r[1]);
      if (i > 0 && dry && prevDry) {
        const a = (i - 1) * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      prevDry = dry;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshLambertMaterial color={colors.road} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}

const DOT_SPACING = 1.3;

/**
 * Jatra's signature dotted route, drawn along the road for the whole trip. Dots light up in deep tea
 * as the story passes them (marigold at dusk); the rest stay a quiet sand colour.
 */
function RouteDots() {
  const clock = useClock();
  const ref = useRef<THREE.InstancedMesh>(null);
  const { shares, matrices } = useMemo(() => {
    const count = Math.floor(routeCurve.getLength() / DOT_SPACING);
    const dummy = new THREE.Object3D();
    const matrices: THREE.Matrix4[] = [];
    const shares: number[] = [];
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const p = routeCurve.getPointAt(u);
      dummy.position.set(p.x, Math.max(terrainHeight(p.x, p.z), WATER_LEVEL) + 0.16, p.z);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
      shares.push(u);
    }
    return { shares, matrices };
  }, []);
  const lit = useMemo(() => new THREE.Color(), []);
  const unlit = useMemo(() => new THREE.Color("#c4b27f"), []);
  const dusk = useMemo(() => new THREE.Color(colors.marigold), []);
  const tea = useMemo(() => new THREE.Color(colors.tea), []);
  const state = useRef({ litUntil: -1, dusk: -1 });

  const setRef = (mesh: THREE.InstancedMesh | null) => {
    ref.current = mesh;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
  };

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.t;
    const i = Math.min(Math.floor(t), routeLitByChapter.length - 2);
    const share = THREE.MathUtils.lerp(routeLitByChapter[i], routeLitByChapter[i + 1], THREE.MathUtils.clamp(t - i, 0, 1));
    const litUntil = Math.round(share * 400) / 400;
    const duskLevel = Math.round(clock.mood.dusk * 20) / 20;
    if (litUntil === state.current.litUntil && duskLevel === state.current.dusk) return;
    state.current = { litUntil, dusk: duskLevel };
    lit.copy(tea).lerp(dusk, duskLevel);
    shares.forEach((u, k) => mesh.setColorAt(k, u <= litUntil ? lit : unlit));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={setRef} args={[undefined, undefined, shares.length]} frustumCulled={false}>
      <cylinderGeometry args={[0.26, 0.26, 0.1, 10]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

/** Ringed stop markers at the trip's stops; the ghat's turns marigold while it is affected by rain. */
function StopMarkers() {
  const clock = useClock();
  const ghatRing = useRef<THREE.MeshBasicMaterial>(null);
  const stops = useMemo(
    () => [0, ...STOP_INDICES.signposts, STOP_INDICES.ghat, STOP_INDICES.stall, STOP_INDICES.lalakhal, STOP_INDICES.ratargul].map(routePoint),
    [],
  );
  const tea = useMemo(() => new THREE.Color(colors.tea), []);
  const marigold = useMemo(() => new THREE.Color(colors.marigold), []);
  useFrame(() => {
    const affected = THREE.MathUtils.smoothstep(clock.t, 1.5, 1.9) * (1 - THREE.MathUtils.smoothstep(clock.t, 3.2, 3.6));
    ghatRing.current?.color.copy(tea).lerp(marigold, affected);
  });
  return (
    <>
      {stops.map((p, i) => {
        const y = Math.max(terrainHeight(p.x, p.z), WATER_LEVEL) + 0.2;
        const isGhat = i === 1 + STOP_INDICES.signposts.length;
        return (
          <group key={i} position={[p.x, y, p.z]}>
            <mesh>
              <cylinderGeometry args={[1.05, 1.05, 0.16, 20]} />
              {isGhat ? <meshBasicMaterial ref={ghatRing} color={colors.tea} /> : <meshBasicMaterial color={colors.tea} />}
            </mesh>
            <mesh position-y={0.04}>
              <cylinderGeometry args={[0.62, 0.62, 0.16, 20]} />
              <meshBasicMaterial color={i === 0 ? colors.tea : colors.paper} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

export function Terrain() {
  return (
    <>
      <Ground />
      <Mountains />
      <Water />
      <Road />
      <RouteDots />
      <StopMarkers />
    </>
  );
}
