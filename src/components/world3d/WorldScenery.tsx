"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { WORLD_ZONES } from "./worldData";

export interface SceneryBoxCollider {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

interface ShippingContainerSpec {
  pos: [number, number, number];
  rotY: number;
  color: string;
}

// Helper to guarantee zero trees/grass overlap any road, Race Track (150..168m), lake, or building
export function isClearParkSpot(x: number, z: number): boolean {
  if (Math.abs(x) < 9.0 || Math.abs(z) < 9.0) return false; // Main cross avenues
  const r = Math.hypot(x, z);
  if (r < 18) return false; // Central plaza
  if (r > 148 && r < 170) return false; // Outer Grand Prix Race Track
  // 4 diagonal connector paths inside inner park (up to r=96)
  if (r > 14 && r < 100 && Math.abs(Math.abs(x) - Math.abs(z)) < 5.5) return false;
  // Lake & Bonfire zone
  if (Math.hypot(x + 82, z + 72) < 22 || Math.hypot(x + 62, z + 62) < 12) return false;
  // Computer Lab, Bowling Alley, House, Cargo yard, Zone buildings
  if (x > 38 && x < 88 && z < -42 && z > -90) return false;
  if (x < -38 && x > -90 && z > 38 && z < 90) return false;
  if (x > 42 && x < 76 && z > 42 && z < 76) return false;
  if (Math.abs(x) > 84 && Math.abs(x) < 122 && Math.abs(z) < 20) return false;
  if (Math.abs(z) > 84 && Math.abs(z) < 122 && Math.abs(x) < 20) return false;
  if (Math.abs(x) > 220 || Math.abs(z) > 220) return false;
  return true;
}

export const PARK_TREES: { pos: [number, number]; scale: number }[] = [
  [-24, -40], [-40, -24], [24, -40], [40, -24],
  [-24, 40], [-40, 24], [24, 40], [40, 24],
  [-32, -88], [32, -88], [-88, -32], [88, -32],
  [-32, 88], [32, 88], [-88, 32], [88, 32],
  [-54, -108], [54, -108], [-108, -54], [108, -54],
  [-54, 108], [54, 108], [-108, 54], [108, 54],
  [-95, -100], [95, -100], [-95, 100], [95, 100],
  [-125, -40], [125, -40], [-125, 40], [125, 40],
  [-185, -70], [185, -70], [-185, 70], [185, 70],
  [-70, -185], [70, -185], [-70, 185], [70, 185],
].filter((t) => isClearParkSpot(t[0], t[1])).map(([x, z], i) => ({
  pos: [x, z] as [number, number],
  scale: 1.05 + (i % 4) * 0.14,
}));

const CONTAINERS: ShippingContainerSpec[] = [
  // SE Cargo Yard [56, 0, 56]
  { pos: [54, 1.4, 62], rotY: 0, color: "#dc2626" },
  { pos: [63, 1.4, 62], rotY: 0, color: "#0284c7" },
  { pos: [58.5, 4.2, 62], rotY: 0, color: "#d97706" },
  { pos: [66, 1.4, 52], rotY: Math.PI / 2, color: "#0f766e" },
  { pos: [46, 1.4, -72], rotY: 0, color: "#1d4ed8" },
];

const WAYFINDING_SIGNS: { pos: [number, number, number]; rotY: number; text: string; color: string }[] = [
  { pos: [-7, 0, -18], rotY: 0.25, text: "ABOUT & RACE TRACK ↑", color: "#0ea5e9" },
  { pos: [18, 0, -7], rotY: -1.3, text: "PROJECTS LAB →", color: "#6366f1" },
  { pos: [-18, 0, 7], rotY: 1.85, text: "← EXPERIENCE HALL", color: "#10b981" },
  { pos: [7, 0, 18], rotY: 2.85, text: "CONTACT HUB ↓", color: "#f43f5e" },
  { pos: [15, 0, -15], rotY: -0.78, text: "↗ LAB & BOWLING", color: "#06b6d4" },
  { pos: [-15, 0, -15], rotY: 0.78, text: "↖ LAKE & BONFIRE", color: "#f97316" },
  { pos: [-15, 0, 15], rotY: 2.35, text: "↙ CHILL HOUSE", color: "#f59e0b" },
];

const HORIZON_HILLS: { pos: [number, number, number]; r: number; h: number; color: string }[] = [
  { pos: [-220, 18, -265], r: 58, h: 42, color: "#9a7b56" },
  { pos: [-90, 22, -280], r: 68, h: 48, color: "#8c6d48" },
  { pos: [80, 20, -275], r: 64, h: 44, color: "#9a7b56" },
  { pos: [230, 24, -250], r: 60, h: 50, color: "#7f6342" },
  { pos: [275, 20, -75], r: 66, h: 44, color: "#9a7b56" },
  { pos: [275, 24, 95], r: 70, h: 52, color: "#8c6d48" },
  { pos: [200, 20, 265], r: 62, h: 44, color: "#9a7b56" },
  { pos: [30, 22, 280], r: 68, h: 48, color: "#7f6342" },
  { pos: [-140, 22, 275], r: 64, h: 46, color: "#8c6d48" },
  { pos: [-270, 22, 130], r: 66, h: 48, color: "#9a7b56" },
  { pos: [-275, 20, -60], r: 64, h: 44, color: "#7f6342" },
  { pos: [-255, 24, -200], r: 62, h: 50, color: "#8c6d48" },
];

export const SCENERY_COLLIDERS: SceneryBoxCollider[] = [
  ...CONTAINERS.map((c) => {
    const rotated = Math.abs(Math.sin(c.rotY)) > 0.5;
    return {
      pos: c.pos,
      halfExtents: (rotated ? [1.3, 1.4, 3.2] : [3.2, 1.4, 1.3]) as [number, number, number],
    };
  }),
  ...WAYFINDING_SIGNS.map((s) => ({
    pos: [s.pos[0], 1.5, s.pos[2]] as [number, number, number],
    halfExtents: [0.22, 1.5, 0.22] as [number, number, number],
  })),
];

function createContainerTexture(baseHex: string): THREE.CanvasTexture {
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function RealisticParkTree({ position, scale }: { position: [number, number]; scale: number }) {
  return (
    <group position={[position[0], 0, position[1]]} scale={[scale, scale, scale]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[2.1, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.18} />
      </mesh>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.52, 2.7, 9]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.95, 1]} />
        <meshStandardMaterial color="#15803d" roughness={0.85} />
      </mesh>
      <mesh position={[-1.05, 3.1, 0.7]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.3, 1]} />
        <meshStandardMaterial color="#166534" roughness={0.88} />
      </mesh>
      <mesh position={[1.1, 3.15, -0.6]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial color="#22c55e" roughness={0.82} />
      </mesh>
      <mesh position={[0.1, 4.9, 0.15]} castShadow>
        <dodecahedronGeometry args={[1.2, 1]} />
        <meshStandardMaterial color="#4ade80" roughness={0.8} />
      </mesh>
    </group>
  );
}

function SwayingGrassField({ isNight }: { isNight: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const grassTransforms = useMemo(() => {
    const items: { x: number; z: number; s: number; r: number }[] = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    let attempts = 0;
    while (items.length < 2000 && attempts < 8000) {
      attempts++;
      const x = (rand() - 0.5) * 420;
      const z = (rand() - 0.5) * 420;
      if (isClearParkSpot(x, z)) {
        items.push({ x, z, s: 0.7 + rand() * 0.9, r: rand() * Math.PI });
      }
    }
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    grassTransforms.forEach((g, i) => {
      dummy.position.set(g.x, 0.25 * g.s, g.z);
      dummy.rotation.set(0, g.r, 0);
      dummy.scale.set(g.s, g.s, g.s);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [grassTransforms, dummy]);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.6) * 0.002;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, grassTransforms.length]}>
      <coneGeometry args={[0.16, 0.65, 4]} />
      <meshStandardMaterial color={isNight ? "#14532d" : "#4d7c0f"} roughness={0.9} />
    </instancedMesh>
  );
}

export function WorldScenery({ isNight }: { isNight: boolean }) {
  const containerTextures = useMemo(() => {
    const map: Record<string, THREE.CanvasTexture> = {};
    CONTAINERS.forEach((c) => {
      if (!map[c.color]) map[c.color] = createContainerTexture(c.color);
    });
    return map;
  }, []);

  const cloudsRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.012;
    }
  });

  return (
    <>
      <group ref={cloudsRef}>
        {[
          [-95, 58, -105],
          [85, 64, -75],
          [115, 56, 95],
          [-105, 60, 100],
          [0, 68, -160],
          [-160, 60, 0],
        ].map(([cx, cy, cz], idx) => (
          <group key={`cloud-${idx}`} position={[cx, cy, cz]}>
            <mesh>
              <dodecahedronGeometry args={[7.5, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f8fafc"} roughness={0.95} transparent opacity={0.85} />
            </mesh>
            <mesh position={[6.0, -1.0, 1.4]}>
              <dodecahedronGeometry args={[5.2, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f1f5f9"} roughness={0.95} transparent opacity={0.85} />
            </mesh>
            <mesh position={[-5.6, -0.8, -1.2]}>
              <dodecahedronGeometry args={[5.5, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f8fafc"} roughness={0.95} transparent opacity={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      <SwayingGrassField isNight={isNight} />

      {PARK_TREES.map((t, i) => (
        <RealisticParkTree key={`ptree-${i}`} position={t.pos} scale={t.scale} />
      ))}

      {/* 4 Diagonal Connector Paths linking Center Plaza to the 4 Corner Districts (stop well before R=152m track!) */}
      {[
        { pos: [42, 0.007, -42] as [number, number, number], rotY: -Math.PI / 4 },
        { pos: [-42, 0.007, -42] as [number, number, number], rotY: Math.PI / 4 },
        { pos: [-42, 0.007, 42] as [number, number, number], rotY: -Math.PI / 4 },
        { pos: [42, 0.007, 42] as [number, number, number], rotY: Math.PI / 4 },
      ].map((path, idx) => (
        <mesh
          key={`diag-${idx}`}
          position={path.pos}
          rotation={[-Math.PI / 2, 0, path.rotY]}
          receiveShadow
        >
          <planeGeometry args={[6.2, 82]} />
          <meshStandardMaterial color="#3b4252" roughness={0.88} />
        </mesh>
      ))}

      {HORIZON_HILLS.map((h, i) => (
        <mesh key={`hill-${i}`} position={h.pos} receiveShadow>
          <coneGeometry args={[h.r, h.h, 7]} />
          <meshStandardMaterial color={isNight ? "#111827" : h.color} roughness={0.95} />
        </mesh>
      ))}

      {[
        { pos: [0, 0.018, -16] as [number, number, number], rotY: 0 },
        { pos: [0, 0.018, 16] as [number, number, number], rotY: 0 },
        { pos: [-16, 0.018, 0] as [number, number, number], rotY: Math.PI / 2 },
        { pos: [16, 0.018, 0] as [number, number, number], rotY: Math.PI / 2 },
      ].map((cw, idx) => (
        <group key={`cw-${idx}`} position={cw.pos} rotation={[0, cw.rotY, 0]}>
          {[-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.6, 2.6]} />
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
            {[-4.2, 4.2].map((x) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.18, 6.2]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={0.65} />
              </mesh>
            ))}
          </group>
        );
      })}

      {WAYFINDING_SIGNS.map((sign, i) => (
        <group key={`sign-${i}`} position={sign.pos} rotation={[0, sign.rotY, 0]}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 3.0, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.75, 0]} castShadow>
            <boxGeometry args={[3.6, 0.78, 0.14]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <Html position={[0, 2.75, 0.1]} center distanceFactor={24}>
            <div
              className="pointer-events-none px-2.5 py-0.5 rounded bg-slate-950/90 border text-[10px] font-mono font-black tracking-wider whitespace-nowrap"
              style={{ borderColor: sign.color, color: sign.color }}
            >
              {sign.text}
            </div>
          </Html>
        </group>
      ))}

      {/* SE Cargo Yard [58, 0, 58] */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[58, 0.01, 58]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {CONTAINERS.map((c, i) => (
        <mesh key={`cont-${i}`} position={c.pos} rotation={[0, c.rotY, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 2.8, 2.6]} />
          <meshStandardMaterial
            map={containerTextures[c.color]}
            roughness={0.55}
            metalness={0.25}
          />
        </mesh>
      ))}

      {/* SW Stunt & Slalom Park [-46, 0, 46] */}
      <group position={[-46, 0.01, 46]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24, 24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[9.5, 10.2, 36]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.6} />
        </mesh>
      </group>
    </>
  );
}
