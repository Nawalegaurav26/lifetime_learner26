"use client";

import { useMemo } from "react";
import * as THREE from "three";

export interface TrackColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// Huge Dedicated Outer Grand Prix Circuit: R = 152m to 166m (~1,000m lap!), completely separate from buildings & play parks!
export const TRACK_RADIUS = 159;
export const TRACK_INNER = 152;
export const TRACK_OUTER = 166;

// 4 Nitro Boost Pads placed along the R = 159m Grand Prix Circuit
export const BOOST_PADS: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [159, 0.025, 0], rotY: 0 },
  { pos: [-159, 0.025, 0], rotY: Math.PI },
  { pos: [0, 0.025, 159], rotY: -Math.PI / 2 },
  { pos: [112.4, 0.025, -112.4], rotY: Math.PI / 4 },
];

// Grandstand Bleachers & Pit Stop Garage outside the Start/Finish straight (R = 176m)
export const TRACK_COLLIDERS: TrackColliderSpec[] = [
  { pos: [26, 3.0, -176], halfExtents: [10.0, 3.0, 4.2] },
  { pos: [-26, 2.5, -176], halfExtents: [8.0, 2.5, 3.5] },
];

function createCheckeredTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const size = 16;
  for (let y = 0; y < 64; y += size) {
    for (let x = 0; x < 256; x += size) {
      ctx.fillStyle = (x / size + y / size) % 2 === 0 ? "#f8fafc" : "#0f172a";
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function RaceTrack({ isNight }: { isNight: boolean }) {
  const checkeredTex = useMemo(() => createCheckeredTexture(), []);

  // 84 FIA red/white curb segments along inner & outer edges of the R = 152..166m circuit
  const curbSegments = useMemo(() => {
    const segs: { x: number; z: number; angle: number; isRed: boolean }[] = [];
    const count = 84;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      segs.push({ x: Math.cos(a) * (TRACK_INNER + 0.35), z: Math.sin(a) * (TRACK_INNER + 0.35), angle: -a, isRed: i % 2 === 0 });
      segs.push({ x: Math.cos(a) * (TRACK_OUTER - 0.35), z: Math.sin(a) * (TRACK_OUTER - 0.35), angle: -a, isRed: i % 2 === 0 });
    }
    return segs;
  }, []);

  return (
    <>
      {/* Main Grand Prix Circuit Asphalt (152m to 166m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <ringGeometry args={[TRACK_INNER, TRACK_OUTER, 128]} />
        <meshStandardMaterial color="#232730" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Track Center Racing Line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <ringGeometry args={[TRACK_RADIUS - 0.18, TRACK_RADIUS + 0.18, 128]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} />
      </mesh>

      {/* Connector Pit Roads linking N/S/E/W Avenues (112m) directly onto the Grand Prix Circuit (153m) */}
      {[
        { pos: [0, 0.009, -135] as [number, number, number], size: [10.5, 42] as [number, number] },
        { pos: [0, 0.009, 135] as [number, number, number], size: [10.5, 42] as [number, number] },
        { pos: [135, 0.009, 0] as [number, number, number], size: [42, 10.5] as [number, number] },
        { pos: [-135, 0.009, 0] as [number, number, number], size: [42, 10.5] as [number, number] },
      ].map((conn, idx) => (
        <mesh key={`conn-${idx}`} rotation={[-Math.PI / 2, 0, 0]} position={conn.pos} receiveShadow>
          <planeGeometry args={conn.size} />
          <meshStandardMaterial color="#2b303a" roughness={0.88} />
        </mesh>
      ))}

      {/* Red & White FIA Curbs */}
      {curbSegments.map((c, idx) => (
        <mesh
          key={`curb-${idx}`}
          position={[c.x, 0.03, c.z]}
          rotation={[0, c.angle, 0]}
          receiveShadow
        >
          <boxGeometry args={[0.7, 0.06, 8.8]} />
          <meshStandardMaterial color={c.isRed ? "#dc2626" : "#f8fafc"} roughness={0.7} />
        </mesh>
      ))}

      {/* Checkered Start / Finish Line [0, 0, -159] */}
      <mesh position={[0, 0.022, -TRACK_RADIUS]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[13.2, 3.2]} />
        <meshBasicMaterial map={checkeredTex} />
      </mesh>

      {/* Nitro Boost Pads */}
      {BOOST_PADS.map((bp, i) => (
        <group key={`boost-${i}`} position={bp.pos} rotation={[0, bp.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.8, 5.8]} />
            <meshBasicMaterial color="#0284c7" transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1.2]}>
            <coneGeometry args={[1.2, 1.6, 3]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 1.2]}>
            <coneGeometry args={[1.2, 1.6, 3]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        </group>
      ))}

      {/* Grandstand Bleachers [26, 0, -176] */}
      <group position={[26, 0, -176]}>
        <mesh position={[0, 0.7, 1.8]} castShadow receiveShadow>
          <boxGeometry args={[19.5, 1.4, 2.6]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[19.5, 2.2, 2.6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[0, 3.2, -1.8]} castShadow receiveShadow>
          <boxGeometry args={[19.5, 2.6, 2.6]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.75} />
        </mesh>
        <mesh position={[0, 5.6, 0]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[20.2, 0.35, 8.6]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
        </mesh>
        {[-6, -2, 2, 6].map((sx, idx) => (
          <mesh key={idx} position={[sx, 3.1, 0]}>
            <boxGeometry args={[3.2, 0.25, 2.2]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#ef4444" : "#0ea5e9"} />
          </mesh>
        ))}
      </group>

      {/* Pit Stop Garage [-26, 0, -176] */}
      <group position={[-26, 0, -176]}>
        <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[15.5, 5.0, 6.5]} />
          <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 5.1, 0]} castShadow>
          <boxGeometry args={[16.2, 0.45, 7.2]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={isNight ? 0.5 : 0.15} />
        </mesh>
        {[-4.5, 0, 4.5].map((gx, i) => (
          <mesh key={i} position={[gx, 1.8, 3.3]}>
            <boxGeometry args={[3.2, 3.4, 0.12]} />
            <meshStandardMaterial color="#020617" roughness={0.2} metalness={0.6} />
          </mesh>
        ))}
      </group>
    </>
  );
}
