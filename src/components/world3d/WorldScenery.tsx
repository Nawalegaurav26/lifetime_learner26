"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WORLD_ZONES } from "./worldData";
import { createGroundLabelTexture } from "./signTextures";
import { type WorldThemeConfig } from "./worldThemes";
import { CurvedRoads } from "./CurvedRoads";
import { getIslandCoastRatio, getTerrainHeight, WATER_BODIES } from "./waterPhysics";

export interface SceneryBoxCollider {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

interface ShippingContainerSpec {
  pos: [number, number, number];
  rotY: number;
  color: string;
  label: string;
}

// Guarantees zero trees/grass/flowers overlap any road, Inner Ring (R=36), Race Track (R=115..129m), lakes, ramps, pitch, yard, or buildings
export function isClearParkSpot(x: number, z: number): boolean {
  if (Math.abs(x) < 6.8 || Math.abs(z) < 6.8) return false;
  const r = Math.hypot(x, z);
  if (r < 17.5) return false;
  if (r > 31.5 && r < 40.5) return false; // Inner Campus Ring Road (R=36)
  if (r > 111 && r < 134) return false;  // Outer Pune GP Track (R=115..129)
  if (r > 18 && r < 174 && Math.abs(Math.abs(x) - Math.abs(z)) < 5.8) return false; // 4 Diagonal Parkway Drives
  // Stunt Ramps
  if (Math.abs(x - 24) < 6 && Math.abs(z + 62) < 8) return false;
  if (Math.abs(x + 24) < 6 && Math.abs(z + 62) < 8) return false;
  if (Math.abs(x - 44) < 8 && Math.abs(z - 24) < 6) return false;
  if (Math.abs(x + 24) < 6 && Math.abs(z - 52) < 8) return false;
  // ALL 4 Lakes + Bonfire Camp
  for (const w of WATER_BODIES) {
    if (Math.hypot(x - w.x, z - w.z) < w.radius + 3.2) return false;
  }
  if (Math.hypot(x + 35, z + 54) < 8.5) return false;
  if (Math.hypot(x + 46, z + 62.5) < 6.0) return false;
  // NE Coding Lab & Bowling
  if (x > 38 && x < 86 && z < -34 && z > -72) return false;
  // SW Soccer Pitch & Chill Villa
  if (x < -64 && x > -94 && z > 32 && z < 52) return false;
  if (x < -44 && x > -64 && z > 64 && z < 84) return false;
  // SE Demolition Yard & Containers
  if (x > 56 && x < 94 && z > 32 && z < 66) return false;
  // 5 Zone Buildings & Exhibition Slabs
  if (Math.abs(x) > 58 && Math.abs(x) < 90 && Math.abs(z) < 28) return false;
  if (Math.abs(z) > 58 && Math.abs(z) < 90 && Math.abs(x) < 18) return false;
  if (x > -44 && x < -24 && z > 72 && z < 94) return false;
  // Outer Corner Landmarks
  if (Math.hypot(x + 132, z + 132) < 14) return false;
  if (Math.hypot(x - 134, z + 130) < 18) return false;
  if (Math.hypot(x + 132, z - 132) < 14) return false;
  if (Math.hypot(x - 132, z - 132) < 14) return false;
  if (Math.abs(x) > 152 || Math.abs(z) > 152 || getIslandCoastRatio(x, z) > 0.92) return false;
  return true;
}

export const PARK_TREES: { pos: [number, number]; scale: number; kind: "oak" | "pine" | "birch" | "cherry" }[] = [
  [-24, -46], [28, -44], [-58, -42], [24, 48], [32, -88],
  [-86, -34], [90, -34], [90, 34], [-90, 26],
  [-24, -92], [30, -96], [-22, 92], [26, 94],
  [-92, -62], [96, -50], [96, 52], [-96, 62],
  [58, -94], [-64, -92], [66, 94], [-66, 94],
  [-142, -38], [142, -38], [-142, 38], [142, 38],
  [-58, -142], [62, -142], [-58, 142], [58, 142],
  [-116, -138], [-138, -116], [116, -138], [138, -112],
  // SW Sakura Cherry Blossom Grove flanking the Shrine!
  [-118, 122], [-144, 122], [-122, 144], [-146, 142], [-112, 138], [-138, 112],
  // SE Lookout Park Trees
  [116, 138], [142, 118], [144, 142],
  // Scenic inner avenue birch accents
  [-14, -28], [14, -28], [-24, 24],
]
  .filter((t) => isClearParkSpot(t[0], t[1]))
  .map(([x, z], i) => {
    const isSakura = x < -105 && z > 105;
    const kinds: ("oak" | "pine" | "birch" | "cherry")[] = ["oak", "birch", "pine", "cherry"];
    return {
      pos: [x, z] as [number, number],
      scale: isSakura ? 1.15 + (i % 3) * 0.14 : 0.98 + (i % 4) * 0.14,
      kind: isSakura ? "cherry" : kinds[i % kinds.length],
    };
  });

const CONTAINERS: ShippingContainerSpec[] = [
  { pos: [78.0, 1.15, 56.0], rotY: 0, color: "#dc2626", label: "CERTIOWN.SYS" },
  { pos: [84.0, 1.15, 56.0], rotY: 0, color: "#0284c7", label: "SDETM-2026" },
  { pos: [81.0, 3.45, 56.0], rotY: 0, color: "#d97706", label: "GNR-026" },
  { pos: [86.0, 1.15, 44.0], rotY: Math.PI / 2, color: "#0f766e", label: "UBA-ICEM" },
  { pos: [82.0, 1.15, -40.0], rotY: 0, color: "#1d4ed8", label: "ICEM-PUNE" },
];

const WAYFINDING_SIGNS: { pos: [number, number, number]; rotY: number; text: string; color: string }[] = [
  { pos: [-7.8, 0, -45.0], rotY: 0.22, text: "ABOUT & TRACK ↑", color: "#0ea5e9" },
  { pos: [45.0, 0, -7.8], rotY: -1.35, text: "PROJECTS →", color: "#6366f1" },
  { pos: [-45.0, 0, 7.8], rotY: 1.8, text: "← EXPERIENCE", color: "#10b981" },
  { pos: [7.8, 0, 45.0], rotY: 2.9, text: "CONTACT HUB ↓", color: "#f43f5e" },
  { pos: [34.0, 0, -46.0], rotY: -0.78, text: "LAB & BOWLING", color: "#06b6d4" },
  { pos: [-30.0, 0, -46.0], rotY: 0.78, text: "WHISPER LAKE", color: "#f97316" },
  { pos: [-46.0, 0, 30.0], rotY: 2.35, text: "SOCCER & VILLA", color: "#f59e0b" },
];

// Scenic lush green neighboring islands & northern glacial icebergs floating on the horizon ocean
const OCEAN_ISLANDS: { pos: [number, number, number]; r: number; h: number; kind: "green" | "glacier" }[] = [
  { pos: [-225, 0, -250], r: 44, h: 24, kind: "glacier" },
  { pos: [-65, 0, -275], r: 48, h: 28, kind: "glacier" },
  { pos: [95, 0, -268], r: 42, h: 22, kind: "glacier" },
  { pos: [240, 0, -225], r: 50, h: 26, kind: "green" },
  { pos: [265, 0, -58], r: 54, h: 24, kind: "green" },
  { pos: [260, 0, 96], r: 48, h: 22, kind: "green" },
  { pos: [215, 0, 245], r: 52, h: 25, kind: "green" },
  { pos: [28, 0, 275], r: 56, h: 26, kind: "green" },
  { pos: [-140, 0, 258], r: 50, h: 24, kind: "green" },
  { pos: [-262, 0, 118], r: 52, h: 25, kind: "green" },
  { pos: [-268, 0, -64], r: 48, h: 23, kind: "green" },
  { pos: [-238, 0, -185], r: 46, h: 22, kind: "green" },
];

const PARK_BENCHES: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [-31.5, 0, -61.5], rotY: -0.9 },
  { pos: [-54.0, 0, -55.0], rotY: 0.45 },
  { pos: [-15.0, 0, -68.0], rotY: 0.4 },
  { pos: [15.0, 0, -68.0], rotY: -0.4 },
  { pos: [27.5, 0, 75.5], rotY: 1.5 },
  { pos: [-126.0, 0, 126.0], rotY: 0.78 },
];

const BUSH_CLUSTERS: { pos: [number, number]; scale: number }[] = [
  { pos: [-13.5, -13.5], scale: 1.05 },
  { pos: [13.5, -24.0], scale: 1.0 },
  { pos: [-66.0, 54.0], scale: 1.1 },
  { pos: [-48.0, 62.0], scale: 1.0 },
  { pos: [-18.0, 50.0], scale: 1.0 },
  { pos: [32.0, -70.0], scale: 1.05 },
  { pos: [36.0, 62.0], scale: 1.0 },
  { pos: [-120.0, 134.0], scale: 1.15 },
];

// Pole Lights with floating fireflies around Inner Ring (R=40m) and Lakeside (folio-2025 PoleLights.js inspired)
const POLE_LIGHT_POSITIONS: [number, number][] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  return [Math.cos(a) * 40.5, Math.sin(a) * 40.5] as [number, number];
}).concat([
  [-28.5, -60.0],
  [28.5, 67.5],
  [-126, 136],
  [-136, 126],
]);

export const SCENERY_COLLIDERS: SceneryBoxCollider[] = [
  ...CONTAINERS.map((c) => {
    const rotated = Math.abs(Math.sin(c.rotY)) > 0.5;
    return {
      pos: c.pos,
      halfExtents: (rotated ? [1.1, 1.15, 2.6] : [2.6, 1.15, 1.1]) as [number, number, number],
    };
  }),
  ...WAYFINDING_SIGNS.map((s) => ({
    pos: [s.pos[0], 1.3, s.pos[2]] as [number, number, number],
    halfExtents: [0.22, 1.3, 0.22] as [number, number, number],
  })),
  ...PARK_BENCHES.map((b) => ({
    pos: [b.pos[0], getTerrainHeight(b.pos[0], b.pos[2]) + 0.45, b.pos[2]] as [number, number, number],
    halfExtents: [0.9, 0.45, 0.5] as [number, number, number],
  })),
  ...POLE_LIGHT_POSITIONS.map(([px, pz]) => ({
    pos: [px, getTerrainHeight(px, pz) + 1.9, pz] as [number, number, number],
    halfExtents: [0.22, 1.9, 0.22] as [number, number, number],
  })),
];

function createContainerTexture(baseHex: string, label: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 128);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x, 0, 5, 128);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x + 5, 0, 3, 128);
  }
  ctx.strokeStyle = "rgba(15,23,42,0.45)";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.fillRect(36, 40, 184, 48);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorSignTexture(title: string, subtitle: string, isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 1024, 256);

  ctx.fillStyle = isNight ? "rgba(15, 23, 42, 0.78)" : "rgba(15, 23, 42, 0.72)";
  ctx.beginPath();
  ctx.roundRect(24, 24, 976, 208, 28);
  ctx.fill();

  ctx.strokeStyle = isNight ? "rgba(56, 189, 248, 0.75)" : "rgba(56, 189, 248, 0.65)";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 76px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 512, 102);

  ctx.fillStyle = "#7dd3fc";
  ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(subtitle, 512, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function RealisticParkTree({
  position,
  scale,
  kind,
  theme,
}: {
  position: [number, number];
  scale: number;
  kind: "oak" | "pine" | "birch" | "cherry";
  theme: WorldThemeConfig;
}) {
  const canopyRef = useRef<THREE.Group>(null);
  const phase = position[0] * 0.19 + position[1] * 0.13;

  useFrame((state) => {
    if (!canopyRef.current) return;
    const t = state.clock.elapsedTime;
    canopyRef.current.rotation.z = Math.sin(t * 1.55 + phase) * 0.036;
    canopyRef.current.rotation.x = Math.cos(t * 1.2 + phase) * 0.024;
  });

  const [c1, c2, c3, c4] =
    kind === "cherry"
      ? ["#ec4899", "#f472b6", "#f9a8d4", "#fbcfe8"]
      : kind === "birch"
      ? ["#ea580c", "#f97316", "#f59e0b", "#fbbf24"]
      : theme.canopyColors;
  const trunkColor = kind === "birch" ? "#e7e5e4" : kind === "cherry" ? "#451a03" : "#5c3a21";
  const leafPatch =
    kind === "cherry"
      ? "#f9a8d4"
      : kind === "birch"
      ? "#fbbf24"
      : theme.leafColors[Math.abs(Math.round(position[0])) % theme.leafColors.length];

  return (
    <group position={[position[0], getTerrainHeight(position[0], position[1]), position[1]]} scale={[scale, scale, scale]}>
      {/* Ground Contact Shadow + Scattered Fallen Leaves */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[2.0, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.16} />
      </mesh>
      {[
        [1.1, 0.7],
        [-1.0, 0.9],
        [0.8, -1.2],
        [-1.2, -0.6],
      ].map(([lx, lz], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, i * 0.7]} position={[lx, 0.025, lz]}>
          <circleGeometry args={[0.24, 6]} />
          <meshBasicMaterial color={leafPatch} transparent opacity={0.78} />
        </mesh>
      ))}

      {/* Organic Tapered Trunk + Forked Side Limbs */}
      <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.42, 2.2, 9]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      <mesh position={[0.42, 1.85, 0.12]} rotation={[0.15, 0, -0.58]} castShadow>
        <cylinderGeometry args={[0.08, 0.15, 1.05, 7]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>
      <mesh position={[-0.4, 1.75, -0.15]} rotation={[-0.2, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 0.95, 7]} />
        <meshStandardMaterial color={trunkColor} roughness={0.95} />
      </mesh>

      {/* Wind-Swaying Stylized Canopy */}
      <group ref={canopyRef} position={[0, 2.1, 0]}>
        {kind === "pine" ? (
          <>
            <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
              <coneGeometry args={[1.95, 2.4, 8]} />
              <meshStandardMaterial color={c2} roughness={0.86} />
            </mesh>
            <mesh position={[0, 2.05, 0]} castShadow receiveShadow>
              <coneGeometry args={[1.55, 2.2, 8]} />
              <meshStandardMaterial color={c1} roughness={0.84} />
            </mesh>
            <mesh position={[0, 3.1, 0]} castShadow>
              <coneGeometry args={[1.05, 1.8, 8]} />
              <meshStandardMaterial color={c3} roughness={0.82} />
            </mesh>
          </>
        ) : (
          <>
            <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
              <icosahedronGeometry args={[1.65, 1]} />
              <meshStandardMaterial color={c1} roughness={0.85} />
            </mesh>
            <mesh position={[-0.95, 0.72, 0.65]} castShadow receiveShadow>
              <icosahedronGeometry args={[1.15, 1]} />
              <meshStandardMaterial color={c2} roughness={0.88} />
            </mesh>
            <mesh position={[1.0, 0.82, -0.55]} castShadow receiveShadow>
              <icosahedronGeometry args={[1.2, 1]} />
              <meshStandardMaterial color={c3} roughness={0.82} />
            </mesh>
            <mesh position={[0.1, 2.2, 0.15]} castShadow>
              <icosahedronGeometry args={[1.08, 1]} />
              <meshStandardMaterial color={c4} roughness={0.8} />
            </mesh>
            <mesh position={[0.45, 0.65, 0.95]} castShadow>
              <icosahedronGeometry args={[0.92, 1]} />
              <meshStandardMaterial color={c3} roughness={0.82} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

function MeadowFlowersField() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const out: { x: number; z: number; s: number; color: THREE.Color }[] = [];
    const palette = ["#f43f5e", "#fbbf24", "#f8fafc", "#f472b6", "#38bdf8", "#a855f7"];
    let seed = 108;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    let tries = 0;
    while (out.length < 950 && tries < 9000) {
      tries++;
      const x = (rand() - 0.5) * 296;
      const z = (rand() - 0.5) * 296;
      if (isClearParkSpot(x, z)) {
        out.push({
          x,
          z,
          s: 0.16 + rand() * 0.16,
          color: new THREE.Color(palette[Math.floor(rand() * palette.length)]),
        });
      }
    }
    return out;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (!meshRef.current) return;
    items.forEach((f, i) => {
      dummy.position.set(f.x, getTerrainHeight(f.x, f.z) + 0.24, f.z);
      dummy.scale.setScalar(f.s);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
      meshRef.current!.setColorAt(i, f.color);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [items, dummy]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, items.length]}>
      <dodecahedronGeometry args={[1.0, 0]} />
      <meshStandardMaterial roughness={0.65} />
    </instancedMesh>
  );
}

function FirefliesAroundPoles({ visible }: { visible: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const count = POLE_LIGHT_POSITIONS.length * 5;

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    let idx = 0;
    for (let p = 0; p < POLE_LIGHT_POSITIONS.length; p++) {
      const [px, pz] = POLE_LIGHT_POSITIONS[p];
      for (let j = 0; j < 5; j++) {
        const phase = p * 2.1 + j * 1.4;
        dummy.position.set(
          px + Math.sin(t * 0.8 + phase) * 1.4,
          2.6 + Math.sin(t * 1.5 + phase * 1.3) * 0.7,
          pz + Math.cos(t * 0.7 + phase) * 1.4
        );
        dummy.scale.setScalar(visible ? 0.08 + Math.sin(t * 3 + phase) * 0.03 : 0.001);
        dummy.updateMatrix();
        ref.current.setMatrixAt(idx++, dummy.matrix);
      }
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#fde047" />
    </instancedMesh>
  );
}

export function WorldScenery({ theme, isRain = false }: { theme: WorldThemeConfig; isRain?: boolean }) {
  const containerTextures = useMemo(
    () => CONTAINERS.map((c) => createContainerTexture(c.color, c.label)),
    []
  );

  const signTextures = useMemo(
    () => WAYFINDING_SIGNS.map((s) => createGroundLabelTexture(s.text, s.color)),
    []
  );

  const heroFloorTex = useMemo(
    () => createFloorSignTexture("GAURAV NAWALE", "LIFETIME LEARNER • ID: GNR_026 • ICEM PUNE", theme.isNight),
    [theme.isNight]
  );
  const controlsFloorTex = useMemo(
    () => createFloorSignTexture("CERTIOWN FOUNDER", "WASD DRIVE  •  SPACE DRIFT  •  SHIFT NITRO", theme.isNight),
    [theme.isNight]
  );

  const cloudsRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.014;
    }
  });

  const cloudTint =
    theme.id === "sunset" ? "#fed7aa" : theme.isNight ? "#1e293b" : "#ffffff";

  return (
    <>
      <group ref={cloudsRef}>
        {[
          [-105, 48, -110],
          [100, 52, -88],
          [110, 48, 102],
          [-108, 50, 106],
          [0, 54, -95],
          [40, 49, 120],
        ].map(([cx, cy, cz], idx) => (
          <group key={`cloud-${idx}`} position={[cx, cy, cz]}>
            <mesh>
              <dodecahedronGeometry args={[4.5, 1]} />
              <meshStandardMaterial color={cloudTint} roughness={0.95} transparent opacity={0.82} />
            </mesh>
            <mesh position={[3.6, -0.6, 0.9]}>
              <dodecahedronGeometry args={[3.2, 1]} />
              <meshStandardMaterial color={cloudTint} roughness={0.95} transparent opacity={0.82} />
            </mesh>
            <mesh position={[-3.4, -0.5, -0.8]}>
              <dodecahedronGeometry args={[3.4, 1]} />
              <meshStandardMaterial color={cloudTint} roughness={0.95} transparent opacity={0.82} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Bruno-style painted ground typography cleanly positioned ahead of central fountain & spawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 8.2]}>
        <planeGeometry args={[8.8, 2.2]} />
        <meshBasicMaterial map={heroFloorTex} transparent />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 21.0]}>
        <planeGeometry args={[8.2, 2.05]} />
        <meshBasicMaterial map={controlsFloorTex} transparent />
      </mesh>

      <MeadowFlowersField />
      <FirefliesAroundPoles visible={theme.isNight || theme.id === "sunset"} />

      {/* Curved Vintage Park Pole Lights (folio-2025 PoleLights.js inspired) */}
      {POLE_LIGHT_POSITIONS.map(([px, pz], idx) => (
        <group key={`pole-${idx}`} position={[px, getTerrainHeight(px, pz), pz]}>
          <mesh position={[0, 1.9, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.14, 3.8, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 3.9, 0]}>
            <sphereGeometry args={[0.28, 10, 10]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#f59e0b"
              emissiveIntensity={theme.isNight ? 2.0 : 0.4}
            />
          </mesh>
        </group>
      ))}

      {/* Inner Campus Ring Road (R = 36m, width 6m) connecting central plaza to all 4 districts */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
        <ringGeometry args={[33.0, 39.0, 96]} />
        <meshStandardMaterial color="#374151" roughness={0.86} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <ringGeometry args={[35.9, 36.1, 96]} />
        <meshBasicMaterial color="#e2e8f0" transparent opacity={0.42} />
      </mesh>

      {PARK_TREES.map((t, i) => (
        <RealisticParkTree
          key={`ptree-${i}`}
          position={t.pos}
          scale={t.scale}
          kind={t.kind}
          theme={theme}
        />
      ))}

      <CurvedRoads isRain={isRain} />

      {/* Seamless connector apron from Sakura Parkway [-120, 120] to Torii Courtyard [-132, 132] */}
      <mesh position={[-125, 0.012, 125]} rotation={[-Math.PI / 2, 0, -Math.PI / 4]} receiveShadow>
        <planeGeometry args={[5.8, 16]} />
        <meshStandardMaterial color="#333b4a" roughness={isRain ? 0.25 : 0.86} />
      </mesh>
      {/* Intersection apron medallions smoothing Cross Avenues into Inner Campus Ring */}
      {[
        [0, -36], [0, 36], [36, 0], [-36, 0],
      ].map(([ax, az], idx) => (
        <mesh key={`apron-${idx}`} position={[ax, 0.011, az]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[5.4, 24]} />
          <meshStandardMaterial color="#333b4a" roughness={isRain ? 0.25 : 0.86} />
        </mesh>
      ))}

      {/* Scenic Green Neighboring Islands & Glacial Icebergs on Horizon Ocean */}
      {OCEAN_ISLANDS.map((isl, i) =>
        isl.kind === "glacier" ? (
          <group key={`isl-${i}`} position={[isl.pos[0], -0.4, isl.pos[2]]}>
            <mesh position={[0, isl.h * 0.4, 0]}>
              <dodecahedronGeometry args={[isl.r * 0.72, 1]} />
              <meshStandardMaterial color={theme.isNight ? "#0e7490" : "#bae6fd"} roughness={0.5} metalness={0.08} />
            </mesh>
            <mesh position={[-isl.r * 0.28, isl.h * 0.65, isl.r * 0.12]}>
              <coneGeometry args={[isl.r * 0.36, isl.h * 1.15, 6]} />
              <meshStandardMaterial color={theme.isNight ? "#38bdf8" : "#f0f9ff"} roughness={0.42} />
            </mesh>
            <mesh position={[isl.r * 0.32, isl.h * 0.3, -isl.r * 0.2]}>
              <coneGeometry args={[isl.r * 0.3, isl.h * 0.75, 5]} />
              <meshStandardMaterial color={theme.isNight ? "#0284c7" : "#e0f2fe"} roughness={0.45} />
            </mesh>
          </group>
        ) : (
          <group key={`isl-${i}`} position={[isl.pos[0], -0.4, isl.pos[2]]}>
            <mesh position={[0, 0.6, 0]} receiveShadow>
              <cylinderGeometry args={[isl.r * 0.92, isl.r * 1.05, 1.4, 14]} />
              <meshStandardMaterial color={theme.isNight ? "#1e293b" : "#d9b77c"} roughness={0.94} />
            </mesh>
            <mesh position={[0, isl.h * 0.26, 0]} scale={[1, 0.48, 0.92]} receiveShadow>
              <dodecahedronGeometry args={[isl.r * 0.78, 1]} />
              <meshStandardMaterial color={theme.isNight ? "#0f3d3e" : "#3f7a24"} roughness={0.95} />
            </mesh>
            <mesh position={[-isl.r * 0.22, isl.h * 0.56, 0]}>
              <coneGeometry args={[isl.r * 0.32, isl.h * 0.75, 7]} />
              <meshStandardMaterial color={theme.isNight ? "#115e59" : "#2e641c"} roughness={0.92} />
            </mesh>
            <mesh position={[isl.r * 0.24, isl.h * 0.48, isl.r * 0.14]}>
              <coneGeometry args={[isl.r * 0.24, isl.h * 0.6, 6]} />
              <meshStandardMaterial color={theme.isNight ? "#134e4a" : "#4d8a2d"} roughness={0.92} />
            </mesh>
          </group>
        )
      )}

      {[
        { pos: [0, 0.018, -15.5] as [number, number, number], rotY: 0 },
        { pos: [0, 0.018, 15.5] as [number, number, number], rotY: 0 },
        { pos: [-15.5, 0.018, 0] as [number, number, number], rotY: Math.PI / 2 },
        { pos: [15.5, 0.018, 0] as [number, number, number], rotY: Math.PI / 2 },
      ].map((cw, idx) => (
        <group key={`cw-${idx}`} position={cw.pos} rotation={[0, cw.rotY, 0]}>
          {[-2.8, -1.8, -0.9, 0, 0.9, 1.8, 2.8].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.5, 2.0]} />
              <meshBasicMaterial color="#f8fafc" transparent opacity={0.75} />
            </mesh>
          ))}
        </group>
      ))}

      {WORLD_ZONES.map((zone) => {
        const px = zone.position[0] + zone.triggerOffset[0];
        const pz = zone.position[2] + zone.triggerOffset[2];
        const isEastWest = Math.abs(zone.triggerOffset[0]) > 0;
        return (
          <group
            key={`park-${zone.id}`}
            position={[px, 0.016, pz]}
            rotation={[0, isEastWest ? Math.PI / 2 : 0, 0]}
          >
            {[-3.6, 3.6].map((x) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.16, 5.4]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.68} />
              </mesh>
            ))}
          </group>
        );
      })}

      {WAYFINDING_SIGNS.map((sign, i) => (
        <group key={`sign-${i}`} position={sign.pos} rotation={[0, sign.rotY, 0]}>
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 2.5, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.25, 0]} castShadow>
            <boxGeometry args={[3.4, 0.9, 0.14]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.25, 0.08]}>
            <planeGeometry args={[3.2, 0.8]} />
            <meshStandardMaterial map={signTextures[i]} emissive="#ffffff" emissiveMap={signTextures[i]} emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0, 2.25, -0.08]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[3.2, 0.8]} />
            <meshStandardMaterial map={signTextures[i]} emissive="#ffffff" emissiveMap={signTextures[i]} emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[74, 0.01, 48]} receiveShadow>
        <planeGeometry args={[34, 30]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {CONTAINERS.map((c, i) => (
        <mesh key={`cont-${i}`} position={c.pos} rotation={[0, c.rotY, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 2.3, 2.2]} />
          <meshStandardMaterial
            map={containerTextures[i]}
            roughness={0.55}
            metalness={0.25}
          />
        </mesh>
      ))}

      {/* Cozy Wooden Park Benches */}
      {PARK_BENCHES.map((b, i) => (
        <group key={`bench-${i}`} position={[b.pos[0], getTerrainHeight(b.pos[0], b.pos[2]), b.pos[2]]} rotation={[0, b.rotY, 0]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.8, 0.14, 0.68]} />
            <meshStandardMaterial color="#b45309" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.82, -0.26]} rotation={[0.15, 0, 0]} castShadow>
            <boxGeometry args={[1.8, 0.45, 0.12]} />
            <meshStandardMaterial color="#92400e" roughness={0.82} />
          </mesh>
          {[-0.72, 0.72].map((lx) => (
            <mesh key={lx} position={[lx, 0.21, 0]} castShadow>
              <boxGeometry args={[0.12, 0.42, 0.58]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Stylized Flowering Bushes */}
      {BUSH_CLUSTERS.map((b, i) => {
        const bushCol = theme.canopyColors[i % theme.canopyColors.length];
        const bloomCol = theme.leafColors[i % theme.leafColors.length];
        return (
          <group key={`bush-${i}`} position={[b.pos[0], getTerrainHeight(b.pos[0], b.pos[1]), b.pos[1]]} scale={[b.scale, b.scale, b.scale]}>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <dodecahedronGeometry args={[0.68, 1]} />
              <meshStandardMaterial color={bushCol} roughness={0.88} />
            </mesh>
            <mesh position={[0.52, 0.3, 0.28]} castShadow>
              <dodecahedronGeometry args={[0.48, 1]} />
              <meshStandardMaterial color={bushCol} roughness={0.88} />
            </mesh>
            <mesh position={[-0.44, 0.34, -0.2]} castShadow>
              <dodecahedronGeometry args={[0.44, 1]} />
              <meshStandardMaterial color={bloomCol} roughness={0.75} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
