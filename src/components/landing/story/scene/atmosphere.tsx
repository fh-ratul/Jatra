"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useClock } from "./clock";
import { HERO_BOAT, KEY_LIGHT, rng, shadowFrames } from "./world/layout";

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w;
  }
`;

/** A painted sky: a wash from horizon to top, a soft sun, and broad rays fanning out from it. */
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform vec3 uSunDir;
  uniform float uSunSize;
  uniform float uRays;
  uniform float uTime;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.55, pow(h, 0.75)));
    float sd = dot(d, uSunDir);
    float lit = step(0.001, uSunSize + uRays);
    float glow = pow(max(sd, 0.0), 6.0) * 0.5 + pow(max(sd, 0.0), 60.0) * 0.6;
    col = mix(col, uSun, clamp(glow * lit, 0.0, 1.0));
    vec3 right = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, uSunDir);
    vec3 t = d - uSunDir * sd;
    float angle = atan(dot(t, right), dot(t, up));
    float fan = smoothstep(-0.15, 0.25, sin(angle * 11.0 + uTime * 0.03) + sin(angle * 5.0 - uTime * 0.02) * 0.4);
    float reach = smoothstep(-0.2, 0.9, sd);
    col = mix(col, mix(col, uSun, 0.75), fan * reach * uRays * 0.6 * step(-0.02, d.y));
    float disc = smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.6, sd);
    col = mix(col, vec3(1.0, 0.99, 0.95), disc);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function Sky() {
  const clock = useClock();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uSun: { value: new THREE.Color() },
          uSunDir: { value: new THREE.Vector3(0, 0.3, -1) },
          uSunSize: { value: 0 },
          uRays: { value: 0 },
          uTime: { value: 0 },
        },
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    const { mood } = clock;
    const u = material.uniforms;
    (u.uTop.value as THREE.Color).copy(mood.skyTop);
    (u.uHorizon.value as THREE.Color).copy(mood.skyHorizon);
    (u.uSun.value as THREE.Color).copy(mood.sun);
    (u.uSunDir.value as THREE.Vector3).copy(mood.sunDir);
    u.uSunSize.value = mood.sunSize;
    u.uRays.value = mood.rays;
    u.uTime.value = clock.time;
    ref.current?.position.copy(camera.position);
  });
  return (
    <mesh ref={ref} material={material} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 16]} />
    </mesh>
  );
}

const frameA = new THREE.Vector3();

/**
 * Hemisphere fill, the key light and the fog, all following the mood. The light never moves, so
 * its shadow map is only redrawn when the framed area changes (while the camera travels), never
 * while a chapter holds.
 */
function LightsAndFog({ shadowSize }: { shadowSize: number }) {
  const clock = useClock();
  const scene = useThree((s) => s.scene);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fog = useMemo(() => new THREE.Fog("#efdfbf", 120, 520), []);
  const last = useRef({ x: NaN, z: NaN, half: NaN });
  useLayoutEffect(() => {
    scene.fog = fog;
    const light = sun.current;
    if (light) {
      scene.add(light.target);
      light.shadow.autoUpdate = false;
    }
    return () => {
      scene.fog = null;
      if (light) scene.remove(light.target);
    };
  }, [scene, fog]);
  useFrame(() => {
    const { mood } = clock;
    fog.color.copy(mood.fog);
    fog.near = mood.fogNear;
    fog.far = mood.fogFar;
    const h = hemi.current;
    if (h) {
      h.color.copy(mood.hemiSky);
      h.groundColor.copy(mood.hemiGround);
      h.intensity = mood.hemi;
    }
    const light = sun.current;
    if (!light) return;
    light.color.copy(mood.light);
    light.intensity = mood.lightIntensity;

    const i = Math.min(Math.floor(clock.t), shadowFrames.length - 2);
    const f = THREE.MathUtils.clamp(clock.t - i, 0, 1);
    const [ax, az, ah] = shadowFrames[i];
    const [bx, bz, bh] = shadowFrames[i + 1];
    // Ease the size so the sharp chapters stay sharp until the camera is well on its way.
    const half = THREE.MathUtils.lerp(ah, bh, f * f * (3 - 2 * f));
    const texel = (half * 2) / shadowSize;
    const x = Math.round(THREE.MathUtils.lerp(ax, bx, f) / texel) * texel;
    const z = Math.round(THREE.MathUtils.lerp(az, bz, f) / texel) * texel;
    const prev = last.current;
    if (Math.abs(prev.x - x) < texel * 2 && Math.abs(prev.z - z) < texel * 2 && Math.abs(prev.half - half) < half * 0.01) return;
    last.current = { x, z, half };
    frameA.set(x, 0, z);
    light.target.position.copy(frameA);
    light.position.copy(frameA).addScaledVector(KEY_LIGHT, 300);
    const cam = light.shadow.camera;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.near = 150;
    cam.far = 460;
    cam.updateProjectionMatrix();
    light.target.updateMatrixWorld();
    light.shadow.needsUpdate = true;
  });
  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
        shadow-radius={3}
      />
    </>
  );
}

/** A flat-bottomed cumulus painted on a canvas: crisp top, a warm shaded underside. */
function cloudTexture(seed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  const r = rng(seed);
  const base = 180;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const x = 70 + (i / 8) * 372 + (r() - 0.5) * 30;
    const middle = 1 - Math.abs(i / 8 - 0.5) * 2;
    const rad = 34 + middle * 60 + r() * 22;
    ctx.moveTo(x + rad, base);
    ctx.arc(x, base - rad * 0.55, rad, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.clearRect(0, base, canvas.width, canvas.height - base);
  ctx.globalCompositeOperation = "source-atop";
  const shade = ctx.createLinearGradient(0, 40, 0, base);
  shade.addColorStop(0, "rgba(255,255,255,0)");
  shade.addColorStop(0.55, "rgba(222,206,186,0.25)");
  shade.addColorStop(1, "rgba(196,176,156,0.85)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, canvas.width, base);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Banks of cloud on the horizon and a few drifting overhead; they darken and drop for the rain. */
function Clouds() {
  const clock = useClock();
  const textures = useMemo(() => [cloudTexture(3), cloudTexture(8), cloudTexture(21)], []);
  const materials = useMemo(
    () => textures.map((map) => new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false })),
    [textures],
  );
  useEffect(
    () => () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
    [textures, materials],
  );
  const clouds = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 16 }, (_, i) => {
      const a = -Math.PI * 0.95 + (i / 16) * Math.PI * 1.9 + (r() - 0.5) * 0.2;
      const dist = 420 + r() * 220;
      return {
        x: Math.sin(a) * dist,
        z: -Math.cos(a) * dist - 40,
        y: 70 + r() * 90,
        w: 160 + r() * 150,
        speed: 1.2 + r() * 1.5,
        material: i % 3,
      };
    });
  }, []);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const rain = clock.mood.rain;
    for (const m of materials) m.color.copy(clock.mood.cloud);
    g.children.forEach((child, i) => {
      const c = clouds[i];
      child.position.set(c.x + Math.sin(clock.time * 0.01 * c.speed + i) * 30, c.y - rain * 40, c.z);
    });
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <sprite key={i} material={materials[c.material]} scale={[c.w, c.w * 0.43, 1]} position={[c.x, c.y, c.z]} />
      ))}
    </group>
  );
}

const DROPS = 1600;

/** Rain streaks in a box that follows the camera, faded in by the mood (chapter 3). */
function Rain() {
  const clock = useClock();
  const { geometry, seeds } = useMemo(() => {
    const r = rng(3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DROPS * 6), 3));
    return { geometry: g, seeds: Float32Array.from({ length: DROPS * 3 }, () => r()) };
  }, []);
  const material = useMemo(() => new THREE.LineBasicMaterial({ color: "#eef3f3", transparent: true, opacity: 0, depthWrite: false }), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const ref = useRef<THREE.LineSegments>(null);
  useFrame(({ camera }) => {
    const rain = clock.mood.rain;
    material.opacity = 0.5 * rain;
    const lines = ref.current;
    if (!lines) return;
    lines.visible = rain > 0.02;
    if (!lines.visible) return;
    const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const { x: cx, y: cy, z: cz } = camera.position;
    for (let i = 0; i < DROPS; i++) {
      const fall = (seeds[i * 3 + 1] * 34 - clock.time * 30) % 34;
      const y = cy + 14 + (fall < 0 ? fall + 34 : fall) - 34;
      const x = cx + (seeds[i * 3] - 0.5) * 80;
      const z = cz + (seeds[i * 3 + 2] - 0.5) * 80 - 24;
      arr.set([x, y, z, x - 0.3, y - 1.5, z], i * 6);
    }
    pos.needsUpdate = true;
  });
  return <lineSegments ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

/** A small flock wheeling over the river: two-triangle birds flapping. */
function Birds() {
  const clock = useClock();
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.2, -0.9, 0.25, -0.1, 0, 0, -0.25, 0, 0, 0.2, 0, 0, -0.25, 0.9, 0.25, -0.1], 3));
    return g;
  }, []);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: "#4a4038", side: THREE.DoubleSide }), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = 9;
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const a = clock.time * 0.12 + i * 0.35;
      const rad = 26 + (i % 3) * 5;
      dummy.position.set(HERO_BOAT.x + Math.cos(a) * rad, 30 + Math.sin(a * 2 + i) * 2 + i * 0.6, HERO_BOAT.z - 40 + Math.sin(a) * rad * 0.5);
      dummy.rotation.set(0, -a, 0);
      const flap = Math.sin(clock.time * 9 + i * 1.7);
      dummy.scale.set(1.6, 1.6 * (0.3 + flap), 1.6);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />;
}

export function Atmosphere({ low }: { low: boolean }) {
  return (
    <>
      <Sky />
      <LightsAndFog shadowSize={low ? 1024 : 2048} />
      <Clouds />
      <Rain />
      <Birds />
    </>
  );
}
