"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WORLD_ZONES } from "./worldData";
import { createGroundLabelTexture } from "./signTextures";
import { type WorldThemeConfig } from "./worldThemes";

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

// Guarantees zero trees/grass overlap any road, Race Track (R = 50..60m), ramps, pitch, demolition yard, or buildings
export function isClearParkSpot(x: number, z: number): boolean {
  if (Math.abs(x) < 6.0 || Math.abs(z) < 6.0) return false;
  const r = Math.hypot(x, z);
  if (r < 12.5) return false;
  if (r > 47 && r < 65) return false;
  if (r > 10 && r < 46 && Math.abs(Math.abs(x) - Math.abs(z)) < 4.5) return false;
  if (Math.abs(x - 12) < 5 && Math.abs(z + 32) < 7) return false;
  if (Math.abs(x + 12) < 5 && Math.abs(z + 32) < 7) return false;
  if (Math.abs(x - 15) < 7 && Math.abs(z - 12) < 4.5) return false;
  if (Math.abs(x + 16) < 5 && Math.abs(z - 14) < 6) return false;
  if (Math.hypot(x + 33, z + 29) < 12.5 || Math.hypot(x + 25, z + 25) < 7.0) return false;
  if (x > 13 && x < 40 && z < -15 && z > -40) return false;
  if (x < -14 && x > -42 && z > 15 && z < 40) return false;
  if (x > 16 && x < 39 && z > 16 && z < 38) return false;
  // Zone Buildings & Exhibition Slabs (East, West & SW Achievements Vault)
  if (Math.abs(x) > 25 && Math.abs(x) < 44 && Math.abs(z) < 15) return false;
  if (Math.abs(z) > 25 && Math.abs(z) < 44 && Math.abs(x) < 10) return false;
  if (x > -21 && x < -9 && z > 30 && z < 46) return false;
  if (Math.abs(x) > 66 || Math.abs(z) > 66) return false;
  return true;
}

export const PARK_TREES: { pos: [number, number]; scale: number; kind: "oak" | "pine" }[] = [
  [-12, -18], [22, -14], [-20, -14], [-11, 22], [18, -40],
  [-38, -17], [40, -17], [40, 17], [-42, 16],
  [-16, -40], [16, -40], [-16, 40], [16, 40],
  [-42, -39], [42, -24], [42, 24], [-42, 39],
  [26, -42], [-26, -42], [26, 42], [-26, 42],
  [-65, -24], [65, -24], [-65, 24], [65, 24],
  [-28, -66], [34, -66], [-28, 66], [28, 66],
  [-56, -54], [56, -54], [-56, 54], [56, 54],
]
  .filter((t) => isClearParkSpot(t[0], t[1]))
  .map(([x, z], i) => ({
    pos: [x, z] as [number, number],
    scale: 0.92 + (i % 4) * 0.12,
    kind: i % 3 === 1 ? "pine" : "oak",
  }));

const CONTAINERS: ShippingContainerSpec[] = [
  { pos: [27.5, 1.15, 32.0], rotY: 0, color: "#dc2626", label: "CERTIOWN.SYS" },
  { pos: [33.5, 1.15, 32.0], rotY: 0, color: "#0284c7", label: "SDETM-2026" },
  { pos: [30.5, 3.45, 32.0], rotY: 0, color: "#d97706", label: "GNR-026" },
  { pos: [34.0, 1.15, 24.5], rotY: Math.PI / 2, color: "#0f766e", label: "UBA-ICEM" },
  { pos: [35.5, 1.15, -26.5], rotY: 0, color: "#1d4ed8", label: "ICEM-PUNE" },
];

const WAYFINDING_SIGNS: { pos: [number, number, number]; rotY: number; text: string; color: string }[] = [
  { pos: [-5.2, 0, -15.0], rotY: 0.22, text: "ABOUT & TRACK ↑", color: "#0ea5e9" },
  { pos: [15.0, 0, -5.2], rotY: -1.35, text: "PROJECTS →", color: "#6366f1" },
  { pos: [-15.0, 0, 5.2], rotY: 1.8, text: "← EXPERIENCE", color: "#10b981" },
  { pos: [5.2, 0, 15.0], rotY: 2.9, text: "CONTACT HUB ↓", color: "#f43f5e" },
  { pos: [10.5, 0, -10.5], rotY: -0.78, text: "LAB & BOWLING", color: "#06b6d4" },
  { pos: [-10.5, 0, -10.5], rotY: 0.78, text: "WHISPER LAKE", color: "#f97316" },
  { pos: [-10.5, 0, 10.5], rotY: 2.35, text: "SOCCER & VILLA", color: "#f59e0b" },
];

const HORIZON_HILLS: { pos: [number, number, number]; r: number; h: number }[] = [
  { pos: [-85, 10, -98], r: 28, h: 22 },
  { pos: [-30, 12, -105], r: 32, h: 26 },
  { pos: [35, 11, -102], r: 30, h: 24 },
  { pos: [92, 13, -92], r: 29, h: 26 },
  { pos: [104, 11, -28], r: 30, h: 24 },
  { pos: [104, 12, 36], r: 32, h: 26 },
  { pos: [84, 11, 96], r: 28, h: 22 },
  { pos: [14, 12, 106], r: 32, h: 25 },
  { pos: [-56, 11, 102], r: 30, h: 24 },
  { pos: [-102, 12, 48], r: 31, h: 25 },
  { pos: [-104, 10, -24], r: 28, h: 22 },
  { pos: [-96, 12, -78], r: 29, h: 25 },
];

const PARK_BENCHES: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [-22.5, 0, -29.2], rotY: -0.9 },
  { pos: [-27.0, 0, -33.2], rotY: -0.45 },
  { pos: [-7.2, 0, -30.5], rotY: 0.4 },
  { pos: [7.2, 0, -30.5], rotY: -0.4 },
];

const BUSH_CLUSTERS: { pos: [number, number]; scale: number }[] = [
  { pos: [-8.5, -8.5], scale: 1.0 },
  { pos: [8.5, -13.2], scale: 0.9 },
  { pos: [-28.5, 29.0], scale: 1.05 },
  { pos: [-38.0, 29.0], scale: 0.95 },
  { pos: [-7.5, 22.0], scale: 0.9 },
  { pos: [14.0, -34.0], scale: 1.0 },
];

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
    pos: [b.pos[0], 0.45, b.pos[2]] as [number, number, number],
    halfExtents: [0.9, 0.45, 0.5] as [number, number, number],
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

  ctx.fillStyle = isNight ? "rgba(15, 23, 42, 0.55)" : "rgba(255, 247, 237, 0.22)";
  ctx.beginPath();
  ctx.roundRect(24, 24, 976, 208, 28);
  ctx.fill();

  ctx.strokeStyle = isNight ? "rgba(56, 189, 248, 0.45)" : "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = isNight ? "#e0f2fe" : "#ffffff";
  ctx.font = "900 76px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 512, 102);

  ctx.fillStyle = isNight ? "#38bdf8" : "#fff7ed";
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
  kind: "oak" | "pine";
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

  const [c1, c2, c3, c4] = theme.canopyColors;
  const leafPatch = theme.leafColors[Math.abs(Math.round(position[0])) % theme.leafColors.length];

  return (
    <group position={[position[0], 0, position[1]]} scale={[scale, scale, scale]}>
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
        <meshStandardMaterial color="#5c3a21" roughness={0.95} />
      </mesh>
      <mesh position={[0.42, 1.85, 0.12]} rotation={[0.15, 0, -0.58]} castShadow>
        <cylinderGeometry args={[0.08, 0.15, 1.05, 7]} />
        <meshStandardMaterial color="#4a2e19" roughness={0.95} />
      </mesh>
      <mesh position={[-0.4, 1.75, -0.15]} rotation={[-0.2, 0, 0.55]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 0.95, 7]} />
        <meshStandardMaterial color="#4a2e19" roughness={0.95} />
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

function SwayingGrassField({ theme }: { theme: WorldThemeConfig }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const grassTransforms = useMemo(() => {
    const items: { x: number; z: number; s: number; r: number }[] = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    let attempts = 0;
    while (items.length < 1400 && attempts < 7000) {
      attempts++;
      const x = (rand() - 0.5) * 132;
      const z = (rand() - 0.5) * 132;
      if (isClearParkSpot(x, z)) {
        items.push({ x, z, s: 0.65 + rand() * 0.78, r: rand() * Math.PI });
      }
    }
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    grassTransforms.forEach((g, i) => {
      dummy.position.set(g.x, 0.22 * g.s, g.z);
      dummy.rotation.set(0, g.r, 0);
      dummy.scale.set(g.s, g.s, g.s);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [grassTransforms, dummy]);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.8) * 0.003;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, grassTransforms.length]}>
      <coneGeometry args={[0.14, 0.56, 4]} />
      <meshStandardMaterial color={theme.grassColor} roughness={0.9} />
    </instancedMesh>
  );
}

export function WorldScenery({ theme }: { theme: WorldThemeConfig }) {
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
          [-45, 34, -50],
          [42, 38, -36],
          [52, 34, 44],
          [-48, 36, 48],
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

      {/* Bruno-style painted ground typography around center spawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 4.2]}>
        <planeGeometry args={[9.2, 2.3]} />
        <meshBasicMaterial map={heroFloorTex} transparent />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 13.0]}>
        <planeGeometry args={[8.2, 2.05]} />
        <meshBasicMaterial map={controlsFloorTex} transparent />
      </mesh>

      <SwayingGrassField theme={theme} />

      {PARK_TREES.map((t, i) => (
        <RealisticParkTree
          key={`ptree-${i}`}
          position={t.pos}
          scale={t.scale}
          kind={t.kind}
          theme={theme}
        />
      ))}

      {[
        { pos: [18, 0.007, -18] as [number, number, number], rotY: -Math.PI / 4 },
        { pos: [-18, 0.007, -18] as [number, number, number], rotY: Math.PI / 4 },
        { pos: [-18, 0.007, 18] as [number, number, number], rotY: -Math.PI / 4 },
        { pos: [18, 0.007, 18] as [number, number, number], rotY: Math.PI / 4 },
      ].map((path, idx) => (
        <mesh
          key={`diag-${idx}`}
          position={path.pos}
          rotation={[-Math.PI / 2, 0, path.rotY]}
          receiveShadow
        >
          <planeGeometry args={[4.4, 42]} />
          <meshStandardMaterial color="#3b4252" roughness={0.88} />
        </mesh>
      ))}

      {HORIZON_HILLS.map((h, i) => (
        <mesh key={`hill-${i}`} position={h.pos} receiveShadow>
          <coneGeometry args={[h.r, h.h, 7]} />
          <meshStandardMaterial color={theme.hillColors[i % 3]} roughness={0.95} />
        </mesh>
      ))}

      {[
        { pos: [0, 0.018, -11.5] as [number, number, number], rotY: 0 },
        { pos: [0, 0.018, 11.5] as [number, number, number], rotY: 0 },
        { pos: [-11.5, 0.018, 0] as [number, number, number], rotY: Math.PI / 2 },
        { pos: [11.5, 0.018, 0] as [number, number, number], rotY: Math.PI / 2 },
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

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[27, 0.01, 25]} receiveShadow>
        <planeGeometry args={[20, 20]} />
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
        <group key={`bench-${i}`} position={b.pos} rotation={[0, b.rotY, 0]}>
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
          <group key={`bush-${i}`} position={[b.pos[0], 0, b.pos[1]]} scale={[b.scale, b.scale, b.scale]}>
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
