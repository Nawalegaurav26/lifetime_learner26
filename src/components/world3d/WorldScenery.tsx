"use client";

import { useMemo } from "react";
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

const CONTAINERS: ShippingContainerSpec[] = [
  // SE Cargo Yard [48, 0, 48]
  { pos: [48, 1.4, 58], rotY: 0, color: "#dc2626" },
  { pos: [57, 1.4, 58], rotY: 0, color: "#0284c7" },
  { pos: [52.5, 4.2, 58], rotY: 0, color: "#d97706" }, // Stacked upper container!
  { pos: [60, 1.4, 46], rotY: Math.PI / 2, color: "#0f766e" },
  // NE Bowling backdrop
  { pos: [44, 1.4, -56], rotY: 0, color: "#1d4ed8" },
];

const WAYFINDING_SIGNS: { pos: [number, number, number]; rotY: number; text: string; color: string }[] = [
  { pos: [-7, 0, -18], rotY: 0.25, text: "ABOUT STUDIO ↑", color: "#0ea5e9" },
  { pos: [18, 0, -7], rotY: -1.3, text: "PROJECTS LAB →", color: "#6366f1" },
  { pos: [-18, 0, 7], rotY: 1.85, text: "← EXPERIENCE HALL", color: "#10b981" },
  { pos: [7, 0, 18], rotY: 2.85, text: "CONTACT HUB ↓", color: "#f43f5e" },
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
  // Shipping containers (6.4m x 2.8m x 2.6m -> halfExtents [3.2, 1.4, 1.3])
  ...CONTAINERS.map((c) => {
    const rotated = Math.abs(Math.sin(c.rotY)) > 0.5;
    return {
      pos: c.pos,
      halfExtents: (rotated ? [1.3, 1.4, 3.2] : [3.2, 1.4, 1.3]) as [number, number, number],
    };
  }),
  // NW Botanical Park Gazebo pillars [-52, 0, -48]
  { pos: [-55, 1.8, -51], halfExtents: [0.3, 1.8, 0.3] },
  { pos: [-49, 1.8, -51], halfExtents: [0.3, 1.8, 0.3] },
  { pos: [-55, 1.8, -45], halfExtents: [0.3, 1.8, 0.3] },
  { pos: [-49, 1.8, -45], halfExtents: [0.3, 1.8, 0.3] },
  // Wayfinding signpost poles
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

  // Corrugated steel vertical ribs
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

export function WorldScenery({ isNight }: { isNight: boolean }) {
  const containerTextures = useMemo(() => {
    const map: Record<string, THREE.CanvasTexture> = {};
    CONTAINERS.forEach((c) => {
      if (!map[c.color]) map[c.color] = createContainerTexture(c.color);
    });
    return map;
  }, []);

  return (
    <>
      {/* Distant Horizon Foothills */}
      {HORIZON_HILLS.map((h, i) => (
        <mesh key={`hill-${i}`} position={h.pos} receiveShadow>
          <coneGeometry args={[h.r, h.h, 7]} />
          <meshStandardMaterial
            color={isNight ? "#111827" : h.color}
            roughness={0.95}
          />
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
            <boxGeometry args={[3.4, 0.75, 0.14]} />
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

      {/* NW Quadrant: Lakeside Botanical Park & Gazebo */}
      <group position={[-52, 0, -48]}>
        {/* Reflective Water Pond */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.02, 4]} receiveShadow>
          <circleGeometry args={[10, 36]} />
          <meshPhysicalMaterial
            color="#0284c7"
            roughness={0.08}
            metalness={0.15}
            clearcoat={1}
            clearcoatRoughness={0.05}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.01, 4]}>
          <ringGeometry args={[9.8, 10.7, 36]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.85} />
        </mesh>

        {/* Wooden Park Gazebo */}
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <boxGeometry args={[7.4, 0.3, 7.4]} />
          <meshStandardMaterial color="#92400e" roughness={0.8} />
        </mesh>
        {[
          [-3, 1.8, -3],
          [3, 1.8, -3],
          [-3, 1.8, 3],
          [3, 1.8, 3],
        ].map((p, idx) => (
          <mesh key={idx} position={p as [number, number, number]} castShadow>
            <boxGeometry args={[0.38, 3.6, 0.38]} />
            <meshStandardMaterial color="#78350f" roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, 3.85, 0]} castShadow>
          <coneGeometry args={[5.8, 1.8, 4]} />
          <meshStandardMaterial color="#b45309" roughness={0.75} />
        </mesh>
      </group>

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
