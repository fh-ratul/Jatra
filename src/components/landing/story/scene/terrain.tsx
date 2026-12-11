"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useClock } from "./clock";
import { toGeometry, type Arrays } from "./world/arrays";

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

export function Ground({ arrays }: { arrays: Arrays }) {
  const geometry = useMemo(() => toGeometry(arrays), [arrays]);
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

export function Water({ river, creek }: { river: Arrays; creek: Arrays }) {
  const clock = useClock();
  const riverGeo = useMemo(() => toGeometry(river), [river]);
  const creekGeo = useMemo(() => toGeometry(creek), [creek]);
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
