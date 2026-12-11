"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { story } from "@/content/site";
import { useClock, windowIn } from "./clock";
import { houses } from "./flora";
import { boardTexture, slipTexture, type BoardText } from "./textures";
import {
  LALAKHAL,
  RATARGUL,
  SET_PIECES,
  STOP_INDICES,
  WATER_LEVEL,
  cameraPath,
  channelCurve,
  colors,
  riverZ,
  rng,
  routeCurve,
  routePoint,
  routeShareAt,
  terrainHeight,
} from "./world-data";

const scene = story.scene;
const ground = (x: number, z: number) => Math.max(terrainHeight(x, z), WATER_LEVEL);
const cameraAt = (chapter: number) => cameraPath.positions[cameraPath.chapterPoint[chapter]];

/** Turns an object at (x, z) to face a chapter's camera, about the vertical axis only. */
const facing = (x: number, z: number, chapter: number) => {
  const [cx, , cz] = cameraAt(chapter);
  return Math.atan2(cx - x, cz - z);
};

/** Shows its children (scaled up from nothing) while the story is inside [start, end]. */
function Appear({ start, end = Infinity, children }: { start: number; end?: number; children: ReactNode }) {
  const clock = useClock();
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const shown = windowIn(clock.t, start, start + 0.3) * (1 - windowIn(clock.t, end - 0.3, end));
    g.visible = shown > 0.01;
    g.scale.setScalar(Math.max(shown, 0.001));
  });
  return <group ref={ref}>{children}</group>;
}

/** A card on a wooden post, facing the camera of the chapter it belongs to. */
function Board({ x, z, chapter, text, width = 5.2, lift = 4 }: { x: number; z: number; chapter: number; text: BoardText; width?: number; lift?: number }) {
  const { texture, aspect } = useMemo(() => boardTexture(text, width), [text, width]);
  useEffect(() => () => texture.dispose(), [texture]);
  const height = width * aspect;
  const y = ground(x, z);
  return (
    <group position={[x, y, z]} rotation-y={facing(x, z, chapter)}>
      <mesh position-y={lift / 2}>
        <boxGeometry args={[0.22, lift, 0.22]} />
        <meshLambertMaterial color={colors.wood} />
      </mesh>
      <mesh position={[0, lift + height / 2, -0.06]}>
        <boxGeometry args={[width + 0.2, height + 0.2, 0.1]} />
        <meshLambertMaterial color={colors.darkWood} />
      </mesh>
      <mesh position={[0, lift + height / 2, 0.005]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** One traveller: a rounded body and a head. */
function Person({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh position-y={0.75}>
        <capsuleGeometry args={[0.32, 0.7, 4, 8]} />
        <meshLambertMaterial color={color} />
      </mesh>
      <mesh position-y={1.62}>
        <sphereGeometry args={[0.26, 10, 8]} />
        <meshLambertMaterial color="#7a5a44" />
      </mesh>
    </group>
  );
}

const groupColors = [colors.tea, colors.marigold, colors.terracotta, colors.ink];

/** The four friends at the trailhead, about to set off. */
function Travellers() {
  const { x, z } = SET_PIECES.start;
  return (
    <group position={[x, ground(x, z), z]}>
      {groupColors.map((c, i) => (
        <Person key={c} color={c} position={[-2.4 + i * 1.5, 0, (i % 2) * 0.6]} />
      ))}
    </group>
  );
}

/** Chapter 2: the day's stops on signposts along the road. */
function Signposts() {
  return (
    <>
      {STOP_INDICES.signposts.map((index, i) => {
        const p = routePoint(index);
        const stop = scene.stops[i];
        return <Board key={stop.title} x={p.x + 3.6} z={p.z} chapter={1} text={{ tag: stop.time, title: stop.title }} />;
      })}
    </>
  );
}

/** A green CNG auto-rickshaw. */
function Cng() {
  return (
    <group>
      <mesh position-y={1.05}>
        <boxGeometry args={[1.5, 1.3, 2.4]} />
        <meshLambertMaterial color={colors.cng} />
      </mesh>
      <mesh position={[0, 1.95, -0.1]}>
        <boxGeometry args={[1.6, 0.18, 2.3]} />
        <meshLambertMaterial color="#2e6b45" />
      </mesh>
      <mesh position={[0, 1.3, 1.215]}>
        <planeGeometry args={[1.2, 0.6]} />
        <meshLambertMaterial color="#cfe1e6" />
      </mesh>
      {[
        [0, 0.38, 1.0],
        [-0.72, 0.38, -0.8],
        [0.72, 0.38, -0.8],
      ].map(([x, y, z]) => (
        <mesh key={`${x}${z}`} position={[x, y, z]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.38, 0.38, 0.25, 12]} />
          <meshLambertMaterial color={colors.ink} />
        </mesh>
      ))}
    </group>
  );
}

/** Something that drives along the route between two shares of it while the story is in [t0, t1]. */
function OnRoute({ from, to, t0, t1, children }: { from: number; to: number; t0: number; t1: number; children: ReactNode }) {
  const clock = useClock();
  const ref = useRef<THREE.Group>(null);
  const tangent = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const k = THREE.MathUtils.clamp((clock.t - t0) / (t1 - t0), 0, 1);
    const u = THREE.MathUtils.lerp(from, to, k);
    const p = routeCurve.getPointAt(u);
    routeCurve.getTangentAt(u, tangent);
    g.position.set(p.x, terrainHeight(p.x, p.z) + 0.05, p.z);
    g.rotation.y = Math.atan2(tangent.x, tangent.z);
  });
  return <group ref={ref}>{children}</group>;
}

/** Chapter 3: rain on the road, the ghat stop marked affected, and a dotted detour to the new slot. */
function Replanning() {
  const ghat = routePoint(STOP_INDICES.ghat);
  const fork = routePoint(STOP_INDICES.ghat - 1);
  const { x: sx, z: sz } = SET_PIECES.suggested;
  const detour = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(fork.x, 0, fork.z),
      new THREE.Vector3(fork.x - 9, 0, fork.z - 2),
      new THREE.Vector3(sx, 0, sz),
    );
    return curve.getSpacedPoints(9).map((p) => [p.x, ground(p.x, p.z) + 0.18, p.z] as const);
  }, [fork.x, fork.z, sx, sz]);
  return (
    <>
      <Appear start={1.55} end={2.85}>
        <Board x={ghat.x - 4.5} z={ghat.z + 1} chapter={2} text={{ ...scene.affected, tone: "affected" }} width={5.6} />
      </Appear>
      <Appear start={1.8} end={2.85}>
        {detour.map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <cylinderGeometry args={[0.34, 0.34, 0.12, 10]} />
            <meshBasicMaterial color={colors.tea} />
          </mesh>
        ))}
        <mesh position={[sx, ground(sx, sz) + 0.2, sz]}>
          <cylinderGeometry args={[1.05, 1.05, 0.16, 20]} />
          <meshBasicMaterial color={colors.tea} />
        </mesh>
        <Board x={sx - 1.5} z={sz - 1.5} chapter={2} text={{ ...scene.suggested, tone: "suggested" }} width={6} />
      </Appear>
    </>
  );
}

/** A nouka: a wooden hull, a curved canopy and a pole that carries a voting flag. */
function Boat({ position, rotation = 0, flag, flagStart }: { position: [number, number, number]; rotation?: number; flag?: string; flagStart?: number }) {
  const clock = useClock();
  const flagRef = useRef<THREE.Group>(null);
  const hull = useMemo(() => {
    const g = new THREE.BoxGeometry(5, 0.7, 1.5, 4, 1, 1);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const top = pos.getY(i) > 0;
      const end = Math.abs(x) / 2.5;
      pos.setX(i, x * (top ? 1.12 : 0.78));
      pos.setY(i, pos.getY(i) + (top ? end * end * 0.35 : 0));
      pos.setZ(i, pos.getZ(i) * (1 - end * end * 0.75));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  useFrame(() => {
    const f = flagRef.current;
    if (!f || flagStart === undefined) return;
    const up = windowIn(clock.t, flagStart, flagStart + 0.35);
    f.scale.y = Math.max(up, 0.001);
    f.visible = up > 0.01;
    f.rotation.y = Math.sin(clock.time * 2.2 + position[0]) * 0.15;
  });
  return (
    <group position={position} rotation-y={rotation}>
      <mesh geometry={hull} position-y={0.15}>
        <meshLambertMaterial color={colors.wood} flatShading />
      </mesh>
      <mesh position-y={0.55} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.7, 0.7, 2, 10, 1, true, 0, Math.PI]} />
        <meshLambertMaterial color="#c8a26a" side={THREE.DoubleSide} />
      </mesh>
      {flag && (
        <group ref={flagRef} position={[1.7, 0.5, 0]}>
          <mesh position-y={1.4}>
            <cylinderGeometry args={[0.05, 0.05, 2.8, 6]} />
            <meshLambertMaterial color={colors.darkWood} />
          </mesh>
          <mesh position={[0.55, 2.45, 0]}>
            <planeGeometry args={[1.1, 0.7]} />
            <meshLambertMaterial color={flag} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
    </group>
  );
}

const flags = [colors.tea, colors.tea, colors.marigold, colors.tea, colors.tea];

/** Chapter 4: boats at the Piyain ghat raise their flags; the vote passes. */
function Vote() {
  const ghat = routePoint(STOP_INDICES.ghat);
  return (
    <>
      {flags.map((flag, i) => {
        const x = -8 + i * 7;
        const z = riverZ(x) + 2.6;
        return <Boat key={x} position={[x, WATER_LEVEL, z]} rotation={0.08 * (i - 2)} flag={flag} flagStart={2.55 + i * 0.08} />;
      })}
      <Appear start={2.7}>
        <Board x={ghat.x - 7} z={ghat.z + 3} chapter={3} text={scene.vote} width={6} />
      </Appear>
    </>
  );
}

/** Chapter 5: a riverside tea stall, and the day's costs floating down the channel as paper slips. */
function Stall({ x, z, roof, rotation = 0, children }: { x: number; z: number; roof: string; rotation?: number; children?: ReactNode }) {
  const y = ground(x, z);
  return (
    <group position={[x, y, z]} rotation-y={rotation}>
      {[
        [-2.6, -1.8],
        [2.6, -1.8],
        [-2.6, 1.8],
        [2.6, 1.8],
      ].map(([px, pz]) => (
        <mesh key={`${px}${pz}`} position={[px, 1.5, pz]}>
          <boxGeometry args={[0.2, 3, 0.2]} />
          <meshLambertMaterial color={colors.wood} />
        </mesh>
      ))}
      <mesh position-y={3.15} rotation-x={0.12}>
        <boxGeometry args={[6.4, 0.18, 4.8]} />
        <meshLambertMaterial color={roof} />
      </mesh>
      <mesh position={[0, 0.55, 1.2]}>
        <boxGeometry args={[4.6, 1.1, 1]} />
        <meshLambertMaterial color="#b98b5a" />
      </mesh>
      <mesh position={[0.8, 1.35, 1.2]}>
        <cylinderGeometry args={[0.28, 0.34, 0.5, 10]} />
        <meshLambertMaterial color="#5a4636" />
      </mesh>
      <mesh position={[0, 0.25, 3.1]}>
        <boxGeometry args={[4.4, 0.18, 0.7]} />
        <meshLambertMaterial color={colors.darkWood} />
      </mesh>
      {children}
    </group>
  );
}

function FloatingNotes() {
  const clock = useClock();
  const slips = useMemo(() => scene.expenses.map((text) => slipTexture(text, 3.2)), []);
  useEffect(() => () => slips.forEach((s) => s.texture.dispose()), [slips]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(() => {
    slips.forEach((_, i) => {
      const mesh = refs.current[i];
      if (!mesh) return;
      const u = (((clock.time * 0.018 + i / slips.length) % 1) + 1) % 1;
      const p = channelCurve.getPointAt(u);
      mesh.position.set(p.x, WATER_LEVEL + 0.25 + Math.sin(clock.time * 1.5 + i) * 0.05, p.z);
      // Lying back on the water, but turned to the chapter's camera so the words read the right way.
      mesh.rotation.set(-1.05, facing(p.x, p.z, 4), Math.sin(clock.time + i) * 0.08, "YXZ");
    });
  });
  return (
    <>
      {slips.map(({ texture, aspect }, i) => (
        <mesh key={scene.expenses[i]} ref={(m) => { refs.current[i] = m; }}>
          <planeGeometry args={[3.2, 3.2 * aspect]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function LunchByTheRiver() {
  const { x, z } = SET_PIECES.stall;
  const board = SET_PIECES.settleBoard;
  return (
    <>
      <Stall x={x} z={z} roof={colors.tin} rotation={facing(x, z, 4) - 0.5}>
        {groupColors.map((c, i) => (
          <Person key={c} color={c} position={[-2.4 + i * 1.6, -0.35, 3.5 + (i % 2) * 0.3]} />
        ))}
      </Stall>
      <FloatingNotes />
      <Appear start={3.6}>
        <Board x={board.x} z={board.z} chapter={4} text={{ tag: scene.settle.tag, title: scene.settle.lines }} width={6.4} />
      </Appear>
    </>
  );
}

/** A price tag hanging from a stall roof. */
function Tag({ text, position, rotation }: { text: string; position: [number, number, number]; rotation: number }) {
  const { texture, aspect } = useMemo(() => slipTexture(text, 3.4), [text]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.45}>
        <boxGeometry args={[0.04, 0.9, 0.04]} />
        <meshBasicMaterial color={colors.darkWood} />
      </mesh>
      <mesh position-y={-0.6}>
        <planeGeometry args={[3.4, 3.4 * aspect]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Chapter 6: stalls on the bank of Lalakhal with fair-price tags, and the price board. */
function Lalakhal() {
  const { x, z } = SET_PIECES.lalakhalStalls;
  const board = SET_PIECES.fairPriceBoard;
  const stalls = [
    { x: x - 1, z: z + 4, roof: colors.terracotta },
    { x: x + 2, z: z - 5, roof: colors.tin },
  ];
  return (
    <>
      {stalls.map((s, i) => {
        const rotation = facing(s.x, s.z, 5);
        return (
          <group key={s.roof}>
            <Stall x={s.x} z={s.z} roof={s.roof} rotation={rotation} />
            <Appear start={4.5}>
              <Tag
                text={scene.tags[i]}
                position={[s.x + Math.sin(rotation) * 2.6, ground(s.x, s.z) + 2.7, s.z + Math.cos(rotation) * 2.6]}
                rotation={rotation}
              />
            </Appear>
          </group>
        );
      })}
      <Appear start={4.6}>
        <Board x={board.x} z={board.z} chapter={5} text={scene.fairPrice} width={7.2} />
      </Appear>
      <Boat position={[LALAKHAL.x + 4, WATER_LEVEL, LALAKHAL.z + 3]} rotation={0.6} />
      <Boat position={[LALAKHAL.x - 3, WATER_LEVEL, LALAKHAL.z - 6]} rotation={-0.9} />
      <Boat position={[RATARGUL.x - 6, WATER_LEVEL, RATARGUL.z + 5]} rotation={1.2} />
    </>
  );
}

/** Lanterns at every house door and stall that glow at dusk. */
function Lanterns() {
  const clock = useClock();
  const ref = useRef<THREE.InstancedMesh>(null);
  const points = useMemo(() => {
    const list = houses.map((h) => new THREE.Vector3(h.x + Math.sin(h.ry) * 1.9, h.y + 2, h.z + Math.cos(h.ry) * 1.9));
    const extra = [SET_PIECES.stall, SET_PIECES.lalakhalStalls].map((s) => new THREE.Vector3(s.x, ground(s.x, s.z) + 2.6, s.z));
    const r = rng(91);
    for (let i = 0; i < 10; i++) {
      const a = r() * Math.PI * 2;
      extra.push(new THREE.Vector3(RATARGUL.x + Math.cos(a) * 12, 1.2, RATARGUL.z + Math.sin(a) * 12));
    }
    return [...list, ...extra];
  }, []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const last = useRef(-1);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const glow = Math.round(clock.mood.dusk * 30) / 30;
    if (glow === last.current) return;
    last.current = glow;
    mesh.visible = glow > 0.02;
    points.forEach((p, i) => {
      dummy.position.copy(p);
      dummy.scale.setScalar(0.32 * glow);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshBasicMaterial color="#ffd889" toneMapped={false} fog={false} />
    </instancedMesh>
  );
}

/** The night bus home, headlights on. */
function Bus() {
  const clock = useClock();
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (beam.current) beam.current.opacity = 0.28 * clock.mood.dusk;
  });
  return (
    <group>
      <mesh position-y={1.7}>
        <boxGeometry args={[2.6, 2.6, 9]} />
        <meshLambertMaterial color={colors.terracotta} />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <boxGeometry args={[2.64, 0.8, 8]} />
        <meshBasicMaterial color="#f6e2a0" toneMapped={false} />
      </mesh>
      {[-0.85, 0.85].map((x) => (
        <mesh key={x} position={[x, 0.9, 4.52]}>
          <boxGeometry args={[0.5, 0.35, 0.05]} />
          <meshBasicMaterial color="#fff6d8" toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 10]} rotation-x={-Math.PI / 2}>
        <coneGeometry args={[3, 11, 16, 1, true]} />
        <meshBasicMaterial ref={beam} color="#fff3c4" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** A small flock crossing the sunrise. */
function Birds() {
  const clock = useClock();
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    g.position.set(-60 + ((clock.time * 3) % 160), 62, -170);
    g.children.forEach((bird, i) => {
      bird.rotation.z = Math.sin(clock.time * 6 + i) * 0.35;
    });
  });
  const offsets = [
    [0, 0, 0],
    [-4, -2, 2],
    [-8, -3, -1],
    [4, -2.5, 1],
    [-12, -1, 3],
  ];
  return (
    <group ref={ref}>
      {offsets.map(([x, y, z]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]}>
          <boxGeometry args={[2.2, 0.12, 0.4]} />
          <meshBasicMaterial color="#4a4236" />
        </mesh>
      ))}
    </group>
  );
}

export function SetPieces() {
  const shares = useMemo(
    () => ({
      dinner: routeShareAt(STOP_INDICES.signposts[3]),
      ghat: routeShareAt(STOP_INDICES.ghat),
      ratargul: routeShareAt(STOP_INDICES.ratargul),
    }),
    [],
  );
  return (
    <>
      <Travellers />
      <Birds />
      <Signposts />
      <Appear start={-1} end={2.9}>
        <OnRoute from={shares.dinner} to={shares.ghat - 0.02} t0={1.1} t1={2.4}>
          <Cng />
        </OnRoute>
      </Appear>
      <Replanning />
      <Vote />
      <LunchByTheRiver />
      <Lalakhal />
      <Lanterns />
      <OnRoute from={shares.ratargul} to={0.985} t0={5.35} t1={6}>
        <Bus />
      </OnRoute>
    </>
  );
}
