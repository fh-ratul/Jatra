"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import { TERRAIN, TOWN, WATER_Y, creek, ground, groundHeight, noise, river, townMask } from "./world/layout";

const linear = (hex: string) => new THREE.Color(hex);

const tones = {
  grass: linear("#a8c66a"),
  grass2: linear("#93b95b"),
  hill: linear("#7fac57"),
  high: linear("#6f9e50"),
  far: linear("#a3b9a3"),
  peak: linear("#cdd6c3"),
  bank: linear("#ddc99c"),
  bed: linear("#5d9a8a"),
  town: linear("#d7cda9"),
};

/**
 * Ground colour: tea rows and paddy fields are painted in the shader from world position, so the
 * mesh can stay coarse. Rows follow the contour (height) on the tea hills; fields are a rotated grid
 * of plots in five crop colours with pale bunds between them.
 */
function terrainMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aMask;\nvarying vec2 vMask;\nvarying vec3 vWorld;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMask = aMask;\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vMask;
        varying vec3 vWorld;
        float fieldHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 ground = diffuseColor.rgb;
        if (vMask.y > 0.01) {
          vec2 p = vec2(vWorld.x * 0.87 + vWorld.z * 0.5, -vWorld.x * 0.5 + vWorld.z * 0.87);
          vec2 size = vec2(17.0, 11.0);
          vec2 g = p / size;
          g.x += fieldHash(vec2(floor(g.y), 3.1)) * 3.0;
          vec2 cell = floor(g);
          vec2 f = fract(g);
          float h = fieldHash(cell);
          vec3 crop = h < 0.3 ? lin(vec3(0.55, 0.70, 0.33)) : h < 0.55 ? lin(vec3(0.64, 0.76, 0.38)) : h < 0.7 ? lin(vec3(0.79, 0.78, 0.45)) : h < 0.84 ? lin(vec3(0.91, 0.82, 0.45)) : lin(vec3(0.71, 0.74, 0.50));
          vec2 edge = min(f, 1.0 - f) * size;
          float bund = 1.0 - smoothstep(0.22, 0.5, min(edge.x, edge.y));
          crop *= 0.95 + 0.05 * sin(p.y * 3.2);
          crop = mix(crop, lin(vec3(0.83, 0.80, 0.58)), bund * 0.85);
          ground = mix(ground, crop, vMask.y);
        }
        if (vMask.x > 0.01) {
          float rows = sin(vWorld.y * 4.4 + sin(vWorld.x * 0.07 + vWorld.z * 0.05) * 1.6);
          vec3 tea = mix(lin(vec3(0.54, 0.71, 0.34)), lin(vec3(0.31, 0.52, 0.26)), smoothstep(-0.3, 0.5, rows));
          ground = mix(ground, tea, vMask.x);
        }
        diffuseColor.rgb = ground;`,
      );
  };
  material.customProgramCacheKey = () => "terrain";
  return material;
}

/**
 * Grid lines from `min` to `max`: `step` apart inside [innerMin, innerMax] where the story happens,
 * widening steadily towards the edges. A tensor grid of these has no cracks between densities.
 */
function lines(min: number, max: number, innerMin: number, innerMax: number, step: number) {
  const out = [innerMin];
  for (let v = innerMin + step; v < innerMax; v += step) out.push(v);
  out.push(innerMax);
  for (let v = innerMax, s = step; v < max; ) {
    s = Math.min(s * 1.12, step * 5);
    v = Math.min(max, v + s);
    out.push(v);
  }
  for (let v = innerMin, s = step; v > min; ) {
    s = Math.min(s * 1.12, step * 5);
    v = Math.max(min, v - s);
    out.unshift(v);
  }
  return out;
}

function buildTerrain(step: number) {
  const xs = lines(TERRAIN.minX, TERRAIN.maxX, -175, 165, step);
  const zs = lines(TERRAIN.minZ, TERRAIN.maxZ, -205, 150, step);
  const positions = new Float32Array(xs.length * zs.length * 3);
  const indices: number[] = [];
  zs.forEach((z, j) => xs.forEach((x, i) => positions.set([x, 0, z], (j * xs.length + i) * 3)));
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < xs.length - 1; i++) {
      const a = j * xs.length + i;
      const b = a + xs.length;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const pos = geo.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  const masks = new Float32Array(pos.count * 2);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const g = ground(x, z);
    pos.setY(i, g.height);
    const n = noise(x * 0.05, z * 0.05) * 0.5 + 0.5;
    c.copy(tones.grass).lerp(tones.grass2, n);
    c.lerp(tones.hill, THREE.MathUtils.smoothstep(g.height, 3, 10));
    c.lerp(tones.high, THREE.MathUtils.smoothstep(g.height, 14, 30) * 0.7);
    c.lerp(tones.town, townMask(x, z, 4) * 0.75 * (g.height > TOWN.y - 0.5 ? 1 : 0));
    c.lerp(tones.far, g.far);
    c.lerp(tones.peak, g.far * THREE.MathUtils.smoothstep(g.height, 70, 110));
    c.lerp(tones.bank, g.bank);
    c.lerp(tones.bed, THREE.MathUtils.smoothstep(-g.height, -WATER_Y + 0.2, 1.6));
    colors.set([c.r, c.g, c.b], i * 3);
    masks.set([g.tea, g.field * (1 - g.bank)], i * 2);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("aMask", new THREE.BufferAttribute(masks, 2));
  geo.computeVertexNormals();
  return geo;
}

export function Ground({ low }: { low: boolean }) {
  const geometry = useMemo(() => buildTerrain(low ? 4.4 : 2.9), [low]);
  const material = useMemo(() => terrainMaterial(), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh geometry={geometry} material={material} receiveShadow />;
}

/* ─── Water ────────────────────────────────────────────────────────────────── */

const waterVertex = /* glsl */ `
  attribute float aDepth;
  varying vec2 vFlow;
  varying float vDepth;
  #include <fog_pars_vertex>
  void main() {
    vFlow = uv;
    vDepth = aDepth;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

/** Painted water: a teal body, pale shallows, foam at the shore and short white streaks drifting downstream. */
const waterFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uDeep;
  uniform float uTime;
  uniform float uStreaks;
  varying vec2 vFlow;
  varying float vDepth;
  #include <fog_pars_fragment>
  float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float shallow = 1.0 - smoothstep(0.0, 2.2, vDepth);
    vec3 col = mix(uDeep, uColor, 0.55 + 0.45 * shallow);
    vec2 q = vec2(vFlow.x * 0.16 - uTime * 0.2, vFlow.y * 15.0);
    vec2 cell = floor(q);
    vec2 f = fract(q);
    float h = wHash(cell);
    float len = 0.18 + 0.3 * fract(h * 7.31);
    float start = fract(h * 13.7) * (1.0 - len);
    float streak = step(0.5, h)
      * smoothstep(start, start + 0.05, f.x)
      * (1.0 - smoothstep(start + len - 0.05, start + len, f.x))
      * (1.0 - smoothstep(0.03, 0.07, abs(f.y - 0.5 + sin(f.x * 3.0 + h * 6.0) * 0.08)));
    col = mix(col, vec3(1.0), streak * 0.55 * uStreaks);
    float foam = 1.0 - smoothstep(0.05, 0.5, vDepth);
    col = mix(col, vec3(1.0), foam * 0.55);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

type Path = typeof river;

/** A ribbon of water along a path, a little wider than its banks; `uv.x` is metres downstream. */
function ribbon(path: Path, margin: number, across: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const depths: number[] = [];
  const indices: number[] = [];
  const { points, lengths } = path;
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const tx = b.x - a.x;
    const tz = b.z - a.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = tz / len;
    const nz = -tx / len;
    const hw = path.halfWidth(i / (points.length - 1)) + margin;
    for (let j = 0; j <= across; j++) {
      const s = (j / across) * 2 - 1;
      const x = points[i].x + nx * hw * s;
      const z = points[i].z + nz * hw * s;
      positions.push(x, WATER_Y, z);
      uvs.push(lengths[i], j / across);
      depths.push(Math.max(0, WATER_Y - groundHeight(x, z)));
    }
  }
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j;
      const b = a + across + 1;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aDepth", new THREE.Float32BufferAttribute(depths, 1));
  geo.setIndex(indices);
  return geo;
}

export function Water() {
  const clock = useClock();
  const { river: riverGeo, creek: creekGeo } = useMemo(() => ({ river: ribbon(river, 4, 10), creek: ribbon(creek, 2.5, 3) }), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: waterVertex,
        fragmentShader: waterFragment,
        fog: true,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          { uColor: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uTime: { value: 0 }, uStreaks: { value: 1 } },
        ]),
      }),
    [],
  );
  useEffect(
    () => () => {
      riverGeo.dispose();
      creekGeo.dispose();
      material.dispose();
    },
    [riverGeo, creekGeo, material],
  );
  useFrame(() => {
    const u = material.uniforms;
    (u.uColor.value as THREE.Color).copy(clock.mood.water).offsetHSL(0, -0.05, 0.12);
    (u.uDeep.value as THREE.Color).copy(clock.mood.water).offsetHSL(0.01, 0.05, -0.08);
    u.uTime.value = clock.time;
    u.uStreaks.value = 1 - clock.mood.rain * 0.6;
  });
  return (
    <>
      <mesh geometry={riverGeo} material={material} />
      <mesh geometry={creekGeo} material={material} />
    </>
  );
}
