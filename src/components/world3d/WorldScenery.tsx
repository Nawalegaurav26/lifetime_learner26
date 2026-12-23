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

// Guarantees zero trees/grass overlap any road, Race Track (R = 50..60m), ramps, lake, or building
export function isClearParkSpot(x: number, z: number): boolean {
  if (Math.abs(x) < 6.0 || Math.abs(z) < 6.0) return false; // Main cross avenues
  const r = Math.hypot(x, z);
  if (r < 12.5) return false; // Central plaza
  if (r > 47 && r < 63) return false; // Outer Grand Prix Race Track (R = 50..60m)
  // 4 diagonal connector paths inside inner park
  if (r > 10 && r < 46 && Math.abs(Math.abs(x) - Math.abs(z)) < 4.5) return false;
  // Stunt ramps
  if (Math.abs(x - 12) < 5 && Math.abs(z + 32) < 7) return false;
  if (Math.abs(x + 12) < 5 && Math.abs(z + 32) < 7) return false;
  if (Math.abs(x - 15) < 7 && Math.abs(z - 20) < 5) return false;
  if (Math.abs(x + 20) < 5 && Math.abs(z - 16) < 7) return false;
  // Lake & Bonfire zone
  if (Math.hypot(x + 33, z + 29) < 12.5 || Math.hypot(x + 25, z + 25) < 7.0) return false;
  // Computer Lab, Bowling Alley, House, Cargo yard, Zone buildings
  if (x > 13 && x < 40 && z < -15 && z > -40) return false;
  if (x < -15 && x > -40 && z > 13 && z < 40) return false;
  if (x > 18 && x < 38 && z > 18 && z < 38) return false;
  if (Math.abs(x) > 25 && Math.abs(x) < 43 && Math.abs(z) < 10) return false;
  if (Math.abs(z) > 25 && Math.abs(z) < 43 && Math.abs(x) < 10) return false;
  if (Math.abs(x) > 66 || Math.abs(z) > 66) return false;
  return true;
}

export const PARK_TREES: { pos: [number, number]; scale: number }[] = [
  [-12, -18], [22, -11], [-20, -11], [-12, 18], [22, 12], [-10, 26],
  [-38, -14], [40, -16], [40, 16], [-40, 16],
  [-16, -40], [16, -40], [-16, 40], [16, 40],
  [-42, -39], [42, -24], [42, 24], [-42, 39],
  [26, -42], [-26, -42], [26, 42], [-26, 42],
  [-63, -24], [63, -24], [-63, 24], [63, 24],
  [-28, -62], [28, -62], [-28, 62], [28, 62],
  [-56, -54], [56, -54], [-56, 54], [56, 54],
]
  .filter((t) => isClearParkSpot(t[0], t[1]))
  .map(([x, z], i) => ({
    pos: [x, z] as [number, number],
    scale: 0.92 + (i % 4) * 0.12,
  }));

const CONTAINERS: ShippingContainerSpec[] = [
  // SE Cargo Yard [27, 0, 27]
  { pos: [24.5, 1.15, 30.5], rotY: 0, color: "#dc2626" },
  { pos: [30.5, 1.15, 30.5], rotY: 0, color: "#0284c7" },
  { pos: [27.5, 3.45, 30.5], rotY: 0, color: "#d97706" },
  { pos: [31.5, 1.15, 22.5], rotY: Math.PI / 2, color: "#0f766e" },
  { pos: [35.5, 1.15, -26.5], rotY: 0, color: "#1d4ed8" },
];

const WAYFINDING_SIGNS: { pos: [number, number, number]; rotY: number; text: string; color: string }[] = [
  { pos: [-5.2, 0, -14.5], rotY: 0.22, text: "ABOUT & RACE TRACK ↑", color: "#0ea5e9" },
  { pos: [14.5, 0, -5.2], rotY: -1.35, text: "PROJECTS LAB →", color: "#6366f1" },
  { pos: [-14.5, 0, 5.2], rotY: 1.8, text: "← EXPERIENCE HALL", color: "#10b981" },
  { pos: [5.2, 0, 14.5], rotY: 2.9, text: "CONTACT HUB ↓", color: "#f43f5e" },
  { pos: [10.5, 0, -10.5], rotY: -0.78, text: "↗ LAB & BOWLING", color: "#06b6d4" },
  { pos: [-10.5, 0, -10.5], rotY: 0.78, text: "↖ LAKE & BONFIRE", color: "#f97316" },
  { pos: [-10.5, 0, 10.5], rotY: 2.35, text: "↙ CHILL HOUSE", color: "#f59e0b" },
];

const HORIZON_HILLS: { pos: [number, number, number]; r: number; h: number; color: string }[] = [
  { pos: [-85, 10, -98], r: 28, h: 22, color: "#c98b5b" },
  { pos: [-30, 12, -105], r: 32, h: 26, color: "#b8794c" },
  { pos: [35, 11, -102], r: 30, h: 24, color: "#c98b5b" },
  { pos: [92, 13, -92], r: 29, h: 26, color: "#a96c43" },
  { pos: [104, 11, -28], r: 30, h: 24, color: "#c98b5b" },
  { pos: [104, 12, 36], r: 32, h: 26, color: "#b8794c" },
  { pos: [84, 11, 96], r: 28, h: 22, color: "#c98b5b" },
  { pos: [14, 12, 106], r: 32, h: 25, color: "#a96c43" },
  { pos: [-56, 11, 102], r: 30, h: 24, color: "#b8794c" },
  { pos: [-102, 12, 48], r: 31, h: 25, color: "#c98b5b" },
  { pos: [-104, 10, -24], r: 28, h: 22, color: "#a96c43" },
  { pos: [-96, 12, -78], r: 29, h: 25, color: "#b8794c" },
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
    pos: [s.pos[0], 1.4, s.pos[2]] as [number, number, number],
    halfExtents: [0.22, 1.4, 0.22] as [number, number, number],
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

function createFloorSignTexture(title: string, subtitle: string, isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 1024, 256);

  // Subtle painted surface backdrop matching Bruno's crisp ground lettering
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

export function RealisticParkTree({ position, scale }: { position: [number, number]; scale: number }) {
  return (
    <group position={[position[0], 0, position[1]]} scale={[scale, scale, scale]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[1.9, 16]} />
        <meshBasicMaterial color="#0f172a" transparent opacity={0.16} />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.44, 2.3, 9]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.7, 1]} />
        <meshStandardMaterial color="#15803d" roughness={0.85} />
      </mesh>
      <mesh position={[-0.9, 2.7, 0.6]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#166534" roughness={0.88} />
      </mesh>
      <mesh position={[0.95, 2.75, -0.5]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.2, 1]} />
        <meshStandardMaterial color="#22c55e" roughness={0.82} />
      </mesh>
      <mesh position={[0.1, 4.25, 0.15]} castShadow>
        <dodecahedronGeometry args={[1.05, 1]} />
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
    while (items.length < 1200 && attempts < 6000) {
      attempts++;
      const x = (rand() - 0.5) * 132;
      const z = (rand() - 0.5) * 132;
      if (isClearParkSpot(x, z)) {
        items.push({ x, z, s: 0.65 + rand() * 0.75, r: rand() * Math.PI });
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
      meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.6) * 0.0025;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, grassTransforms.length]}>
      <coneGeometry args={[0.14, 0.55, 4]} />
      <meshStandardMaterial color={isNight ? "#14532d" : "#65a30d"} roughness={0.9} />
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

  const heroFloorTex = useMemo(
    () => createFloorSignTexture("GAURAV NAWALE", "SYSTEMS ARCHITECT • CERTIOWN FOUNDER", isNight),
    [isNight]
  );
  const controlsFloorTex = useMemo(
    () => createFloorSignTexture("DRIVE TO EXPLORE", "WASD / ARROWS  •  SPACE BRAKE  •  SHIFT BOOST", isNight),
    [isNight]
  );

  const cloudsRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.01;
    }
  });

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
              <meshStandardMaterial color={isNight ? "#1e293b" : "#ffffff"} roughness={0.95} transparent opacity={0.82} />
            </mesh>
            <mesh position={[3.6, -0.6, 0.9]}>
              <dodecahedronGeometry args={[3.2, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#f1f5f9"} roughness={0.95} transparent opacity={0.82} />
            </mesh>
            <mesh position={[-3.4, -0.5, -0.8]}>
              <dodecahedronGeometry args={[3.4, 1]} />
              <meshStandardMaterial color={isNight ? "#1e293b" : "#ffffff"} roughness={0.95} transparent opacity={0.82} />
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

      <SwayingGrassField isNight={isNight} />

      {PARK_TREES.map((t, i) => (
        <RealisticParkTree key={`ptree-${i}`} position={t.pos} scale={t.scale} />
      ))}

      {/* 4 Compact Diagonal Connector Paths linking Center Plaza to the 4 Corner Districts */}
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
          <meshStandardMaterial color={isNight ? "#111827" : h.color} roughness={0.95} />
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
          <mesh position={[0, 1.35, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 2.7, 8]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.5, 0]} castShadow>
            <boxGeometry args={[3.2, 0.72, 0.12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} />
          </mesh>
          <Html position={[0, 2.5, 0.09]} center distanceFactor={20}>
            <div
              className="pointer-events-none px-2 py-0.5 rounded bg-slate-950/90 border text-[9px] font-mono font-black tracking-wider whitespace-nowrap"
              style={{ borderColor: sign.color, color: sign.color }}
            >
              {sign.text}
            </div>
          </Html>
        </group>
      ))}

      {/* SE Cargo Yard [27, 0, 27] */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[27, 0.01, 27]} receiveShadow>
        <planeGeometry args={[17, 17]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {CONTAINERS.map((c, i) => (
        <mesh key={`cont-${i}`} position={c.pos} rotation={[0, c.rotY, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.2, 2.3, 2.2]} />
          <meshStandardMaterial
            map={containerTextures[c.color]}
            roughness={0.55}
            metalness={0.25}
          />
        </mesh>
      ))}

      {/* SW Stunt & Slalom Park [-22, 0, 22] */}
      <group position={[-22, 0.01, 22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[13, 13]} />
          <meshStandardMaterial color="#1e293b" roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[5.2, 5.7, 36]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.6} />
        </mesh>
      </group>
    </>
  );
}
