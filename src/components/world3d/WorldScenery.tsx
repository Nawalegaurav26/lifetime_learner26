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

// Helper to guarantee zero trees/grass overlap any road, diagonal path, lake, or building
export function isClearParkSpot(x: number, z: number): boolean {
  if (Math.abs(x) < 8.5 || Math.abs(z) < 8.5) return false; // Main cross roads
  const r = Math.hypot(x, z);
  if (r < 17) return false; // Central plaza
  if (r > 52 && r < 69) return false; // Outer ring road
  // 4 diagonal connector paths
  if (r > 14 && r < 115 && Math.abs(Math.abs(x) - Math.abs(z)) < 5.5) return false;
  // Lake & Bonfire zone
  if (Math.hypot(x + 90, z + 66) < 21 || Math.hypot(x + 78, z + 78) < 12) return false;
  // Computer Lab, House, Cargo yard, Zone buildings
  if (x > 68 && z < -68) return false;
  if (x < -68 && z > 68) return false;
  if (x > 36 && x < 70 && z > 36 && z < 70) return false;
  if (Math.abs(x) > 74 && Math.abs(z) < 20) return false;
  if (Math.abs(z) > 74 && Math.abs(x) < 20) return false;
  if (Math.abs(x) > 138 || Math.abs(z) > 138) return false;
  return true;
}

// Curated lush tree coordinates verified completely clear of roads
export const PARK_TREES: { pos: [number, number]; scale: number }[] = [
  [-22, -38], [-38, -22], [22, -38], [38, -22],
  [-22, 38], [-38, 22], [22, 38], [38, 22],
  [-28, -76], [28, -76], [-76, -28], [76, -28],
  [-28, 76], [28, 76], [-76, 28], [76, 28],
  [-48, -82], [48, -82], [-82, -48], [82, -48],
  [-48, 82], [48, 82], [-82, 48], [82, 48],
  [-110, -40], [-115, -90], [110, -40], [115, -110],
  [-110, 40], [-115, 110], [110, 40], [115, 95],
  [-45, -115], [45, -115], [-45, 115], [45, 115],
].filter((t) => isClearParkSpot(t[0], t[1])).map(([x, z], i) => ({
  pos: [x, z] as [number, number],
  scale: 1.0 + (i % 4) * 0.12,
}));

const CONTAINERS: ShippingContainerSpec[] = [
  { pos: [48, 1.4, 58], rotY: 0, color: "#dc2626" },
  { pos: [57, 1.4, 58], rotY: 0, color: "#0284c7" },
  { pos: [52.5, 4.2, 58], rotY: 0, color: "#d97706" },
  { pos: [60, 1.4, 46], rotY: Math.PI / 2, color: "#0f766e" },
  { pos: [44, 1.4, -56], rotY: 0, color: "#1d4ed8" },
];

const WAYFINDING_SIGNS: { pos: [number, number, number]; rotY: number; text: string; color: string }[] = [
  { pos: [-7, 0, -18], rotY: 0.25, text: "ABOUT STUDIO ↑", color: "#0ea5e9" },
  { pos: [18, 0, -7], rotY: -1.3, text: "PROJECTS LAB →", color: "#6366f1" },
  { pos: [-18, 0, 7], rotY: 1.85, text: "← EXPERIENCE HALL", color: "#10b981" },
  { pos: [7, 0, 18], rotY: 2.85, text: "CONTACT HUB ↓", color: "#f43f5e" },
  { pos: [14, 0, -14], rotY: -0.78, text: "↗ COMPUTER LAB", color: "#06b6d4" },
  { pos: [-14, 0, -14], rotY: 0.78, text: "↖ LAKE & BONFIRE", color: "#f97316" },
  { pos: [-14, 0, 14], rotY: 2.35, text: "↙ CHILL HOUSE", color: "#f59e0b" },
];

const HORIZON_HILLS: { pos: [number, number, number]; r: number; h: number; color: string }[] = [
  { pos: [-140, 12, -170], r: 42, h: 28, color: "#9a7b56" },
  { pos: [-60, 15, -185], r: 52, h: 34, color: "#8c6d48" },
  { pos: [50, 14, -180], r: 48, h: 30, color: "#9a7b56" },
  { pos: [150, 16, -160], r: 45, h: 35, color: "#7f6342" },
  { pos: [185, 14, -50], r: 50, h: 30, color: "#9a7b56" },
  { pos: [185, 18, 70], r: 55, h: 38, color: "#8c6d48" },
  { pos: [130, 14, 175], r: 46, h: 30, color: "#9a7b56" },
  { pos: [20, 16, 185], r: 52, h: 34, color: "#7f6342" },
  { pos: [-100, 15, 180], r: 48, h: 32, color: "#8c6d48" },
  { pos: [-180, 16, 90], r: 50, h: 34, color: "#9a7b56" },
  { pos: [-185, 14, -40], r: 48, h: 30, color: "#7f6342" },
  { pos: [-170, 18, -135], r: 46, h: 36, color: "#8c6d48" },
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

// High-craft organic multi-cluster low-poly tree
export function RealisticParkTree({ position, scale }: { position: [number, number]; scale: number }) {
  return (
    <group position={[position[0], 0, position[1]]} scale={[scale, scale, scale]}>
      {/* Ground shade ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[2.1, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.18} />
      </mesh>
      {/* Root flare & Trunk */}
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.52, 2.7, 9]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.95} />
      </mesh>
      {/* Organic Canopy Clusters */}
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

// 1,600 swaying grass blades rendered in a single InstancedMesh draw call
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
    while (items.length < 1600 && attempts < 6000) {
      attempts++;
      const x = (rand() - 0.5) * 260;
      const z = (rand() - 0.5) * 260;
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
    // Subtle breeze sway on the whole grass batch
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
      {/* Drifting Stylized Sky Clouds */}
      <group ref={cloudsRef}>
        {[
          [-65, 52, -75],
          [55, 58, -50],
          [85, 50, 65],
          [-75, 55, 70],
          [0, 62, -110],
          [-110, 54, 0],
        ].map(([cx, cy, cz], idx) => (
          <group key={`cloud-${idx}`} position={[cx, cy, cz]}>
            <mesh>
              <dodecahedronGeometry args={[6.5, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f8fafc"} roughness={0.95} transparent opacity={0.85} />
            </mesh>
            <mesh position={[5.2, -1.0, 1.2]}>
              <dodecahedronGeometry args={[4.5, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f1f5f9"} roughness={0.95} transparent opacity={0.85} />
            </mesh>
            <mesh position={[-5.0, -0.8, -1.0]}>
              <dodecahedronGeometry args={[4.8, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f8fafc"} roughness={0.95} transparent opacity={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 1,600 Swaying Grass Tufts */}
      <SwayingGrassField isNight={isNight} />

      {/* Organic Multi-Cluster Park Trees (guaranteed clear of all roads) */}
      {PARK_TREES.map((t, i) => (
        <RealisticParkTree key={`ptree-${i}`} position={t.pos} scale={t.scale} />
      ))}

      {/* 4 Diagonal Connector Paths to Corner Attractions */}
      {[
        { pos: [44, 0.007, -44] as [number, number, number], rotY: -Math.PI / 4 }, // NE -> Computer Lab
        { pos: [-44, 0.007, -44] as [number, number, number], rotY: Math.PI / 4 }, // NW -> Bonfire Lake
        { pos: [-44, 0.007, 44] as [number, number, number], rotY: -Math.PI / 4 }, // SW -> House
        { pos: [44, 0.007, 44] as [number, number, number], rotY: Math.PI / 4 },   // SE -> Cargo Yard
      ].map((path, idx) => (
        <mesh
          key={`diag-${idx}`}
          position={path.pos}
          rotation={[-Math.PI / 2, 0, path.rotY]}
          receiveShadow
        >
          <planeGeometry args={[6.2, 92]} />
          <meshStandardMaterial color="#3b4252" roughness={0.88} />
        </mesh>
      ))}

      {/* Distant Horizon Foothills */}
      {HORIZON_HILLS.map((h, i) => (
        <mesh key={`hill-${i}`} position={h.pos} receiveShadow>
          <coneGeometry args={[h.r, h.h, 7]} />
          <meshStandardMaterial color={isNight ? "#111827" : h.color} roughness={0.95} />
        </mesh>
      ))}

      {/* Zebra Crosswalks around Central Roundabout */}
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

      {/* Painted Parking Bays at Each Building Driveway */}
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

      {/* Wayfinding Street Signposts */}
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

      {/* SE Quadrant: Industrial Shipping Container Yard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[52, 0.01, 52]} receiveShadow>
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

      {/* SW Quadrant: Stunt & Slalom Park Ground Markings */}
      <group position={[-48, 0.01, 48]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[26, 26]} />
          <meshStandardMaterial color="#1e293b" roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[10.5, 11.2, 36]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.6} />
        </mesh>
      </group>
    </>
  );
}
