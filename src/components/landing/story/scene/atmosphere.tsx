"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useClock } from "./clock";
import { rng } from "./world-data";

const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position.z = gl_Position.w; // always at the far plane
  }
`;

/** Painted sky: a two-colour wash, a soft sun and faint rays around it (the sunrise in chapter 1). */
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
    vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.5, pow(h, 0.8)));
    float sd = dot(d, uSunDir);
    float glow = pow(max(sd, 0.0), 10.0) * 0.45 + pow(max(sd, 0.0), 80.0) * 0.5;
    col = mix(col, uSun, clamp(glow * step(0.001, uSunSize + uRays), 0.0, 1.0));
    vec3 right = normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, uSunDir);
    vec3 t = d - uSunDir * sd;
    float angle = atan(dot(t, right), dot(t, up));
    float rays = smoothstep(0.35, 1.0, sin(angle * 13.0 + uTime * 0.04)) * pow(max(sd, 0.0), 3.0);
    col = mix(col, vec3(1.0), rays * uRays * 0.22 * step(0.0, d.y + 0.05));
    float disc = smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.55, sd);
    col = mix(col, uSun * 1.04, disc);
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
          uSunDir: { value: new THREE.Vector3(0, 0.1, -1) },
          uSunSize: { value: 0 },
          uRays: { value: 0 },
          uTime: { value: 0 },
        },
      }),
    [],
  );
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
      <sphereGeometry args={[500, 32, 16]} />
    </mesh>
  );
}

/** Hemisphere fill, the sun's light and the fog, all following the current mood. */
function LightsAndFog() {
  const clock = useClock();
  const scene = useThree((s) => s.scene);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fog = useMemo(() => new THREE.Fog("#efdfbf", 90, 430), []);
  useLayoutEffect(() => {
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog]);
  useFrame(() => {
    const { mood } = clock;
    fog.color.copy(mood.fog);
    fog.near = mood.fogNear;
    fog.far = mood.fogFar;
    if (hemi.current) {
      hemi.current.color.copy(mood.hemiSky);
      hemi.current.groundColor.copy(mood.hemiGround);
      hemi.current.intensity = mood.hemi;
    }
    if (sun.current) {
      sun.current.color.copy(mood.light);
      sun.current.intensity = mood.lightIntensity;
      sun.current.position.copy(mood.sunDir).setY(Math.max(mood.sunDir.y, 0.35)).multiplyScalar(100);
    }
  });
  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} />
    </>
  );
}

const CLOUD_COUNT = 16;
const PUFFS = 5;

/** Low-poly clouds drifting slowly; they darken and thicken in the rain. */
function Clouds() {
  const clock = useClock();
  const ref = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshLambertMaterial({ flatShading: true, emissive: "#ffffff", emissiveIntensity: 0.35 }), []);
  const clouds = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: CLOUD_COUNT }, (_, i) => ({
      x: -220 + r() * 440,
      y: 70 + r() * 45,
      z: -260 + r() * 330,
      scale: 9 + r() * 9,
      speed: 0.6 + r() * 0.8,
      rainy: i % 2 === 0,
      puffs: Array.from({ length: PUFFS }, () => [(r() - 0.5) * 2.6, (r() - 0.3) * 0.7, (r() - 0.5) * 1.2, 0.6 + r() * 0.6] as const),
    }));
  }, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const rain = clock.mood.rain;
    clouds.forEach((cloud, i) => {
      const x = ((cloud.x + clock.time * cloud.speed + 240) % 480) - 240;
      const y = cloud.y - rain * 22;
      const grow = cloud.rainy ? 1 + rain * 0.8 : 1;
      cloud.puffs.forEach(([px, py, pz, s], j) => {
        dummy.position.set(x + px * cloud.scale, y + py * cloud.scale, cloud.z + pz * cloud.scale);
        dummy.scale.set(s * cloud.scale * grow, s * cloud.scale * 0.55 * grow, s * cloud.scale * 0.8 * grow);
        dummy.updateMatrix();
        mesh.setMatrixAt(i * PUFFS + j, dummy.matrix);
      });
    });
    mesh.instanceMatrix.needsUpdate = true;
    material.color.copy(clock.mood.cloud);
    material.emissive.copy(clock.mood.cloud);
  });
  return (
    <instancedMesh ref={ref} args={[undefined, material, CLOUD_COUNT * PUFFS]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
    </instancedMesh>
  );
}

const WHITE = new THREE.Color("#ffffff");

/** Soft bands of mist lying in the valleys at sunrise and dusk. */
function Mist() {
  const clock = useClock();
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }),
    [],
  );
  const bands = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 9 }, () => ({ x: -90 + r() * 180, y: 1.6 + r() * 2.2, z: -120 + r() * 200, w: 70 + r() * 70, d: 14 + r() * 12 }));
  }, []);
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    material.opacity = 0.32 * clock.mood.mist;
    material.color.copy(clock.mood.fog).lerp(WHITE, 0.5);
    group.current?.children.forEach((child, i) => {
      child.position.x = bands[i].x + Math.sin(clock.time * 0.05 + i) * 8;
    });
  });
  return (
    <group ref={group}>
      {bands.map((band, i) => (
        <mesh
          key={i}
          material={material}
          position={[band.x, band.y, band.z]}
          rotation-x={-Math.PI / 2}
          scale={[band.w, band.d, 1]}
          renderOrder={2}
        >
          <circleGeometry args={[1, 24]} />
        </mesh>
      ))}
    </group>
  );
}

const DROPS = 1400;

/** Rain streaks in a box that follows the camera, faded in by the mood (chapter 3). */
function Rain() {
  const clock = useClock();
  const { geometry, seeds } = useMemo(() => {
    const r = rng(3);
    const positions = new Float32Array(DROPS * 6);
    const seeds = Float32Array.from({ length: DROPS * 3 }, () => r());
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geometry: g, seeds };
  }, []);
  const material = useMemo(
    () => new THREE.LineBasicMaterial({ color: "#e8eef0", transparent: true, opacity: 0, depthWrite: false }),
    [],
  );
  const ref = useRef<THREE.LineSegments>(null);
  useFrame(({ camera }) => {
    const rain = clock.mood.rain;
    material.opacity = 0.55 * rain;
    if (!ref.current) return;
    ref.current.visible = rain > 0.02;
    if (!ref.current.visible) return;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const { x: cx, y: cy, z: cz } = camera.position;
    for (let i = 0; i < DROPS; i++) {
      const sx = seeds[i * 3];
      const sy = seeds[i * 3 + 1];
      const sz = seeds[i * 3 + 2];
      const fall = (sy * 30 - clock.time * 28) % 30;
      const y = cy + 12 + (fall < 0 ? fall + 30 : fall) - 30;
      const x = cx + (sx - 0.5) * 70;
      const z = cz + (sz - 0.5) * 70 - 20;
      arr.set([x, y, z, x - 0.25, y - 1.3, z], i * 6);
    }
    pos.needsUpdate = true;
  });
  return <lineSegments ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

export function Atmosphere() {
  return (
    <>
      <Sky />
      <LightsAndFog />
      <Clouds />
      <Mist />
      <Rain />
    </>
  );
}
