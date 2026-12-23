"use client";

import { useMemo } from "react";
import * as THREE from "three";

export interface TrackColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// 4 Nitro Boost Pads placed along the R = 60.5m circuit straightaways
export const BOOST_PADS: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [60.5, 0.025, 18], rotY: 0 },
  { pos: [-60.5, 0.025, -18], rotY: Math.PI },
  { pos: [18, 0.025, -60.5], rotY: Math.PI / 2 },
  { pos: [-18, 0.025, 60.5], rotY: -Math.PI / 2 },
];

// Grandstand Bleachers & Pit Stop Garage beside the track
export const TRACK_COLLIDERS: TrackColliderSpec[] = [
  // Grandstand Bleachers [24, 0, -75]
  { pos: [24, 3.0, -75], halfExtents: [10.0, 3.0, 4.2] },
  // Pit Stop Garage [-24, 0, -75]
  { pos: [-24, 2.5, -75], halfExtents: [8.0, 2.5, 3.5] },
];

function createCheckeredTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const size = 16;
  for (let y = 0; y < 64; y += size) {
    for (let x = 0; x < 256; x += size) {
      ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? "#f8fafc" : "#0f172a";
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function RaceTrack({ isNight }: { isNight: boolean }) {
  const checkeredTex = useMemo(() => createCheckeredTexture(), []);

  // 48 FIA red/white curb segments along inner & outer edges of the circuit
  const curbSegments = useMemo(() => {
    const segs: { x: number; z: number; angle: number; isRed: boolean }[] = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      segs.push({ x: Math.cos(a) * 54.6, z: Math.sin(a) * 54.6, angle: -a, isRed: i % 2 === 0 });
      segs.push({ x: Math.cos(a) * 66.4, z: Math.sin(a) * 66.4, angle: -a, isRed: i % 2 === 0 });
    }
    return segs;
  }, []);

  return (
    <>
      {/* Main Race Circuit Asphalt (54.5m to 66.5m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <ringGeometry args={[54.5, 66.5, 96]} />
        <meshStandardMaterial color="#232730" roughness={0.85} metalness={0.05} />
      </mesh>

      {/* Track Center Racing Line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <ringGeometry args={[60.35, 60.65, 96]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} />
      </mesh>

      {/* Red & White FIA Curbs */}
      {curbSegments.map((c, idx) => (
        <mesh
          key={`curb-${idx}`}
          position={[c.x, 0.03, c.z]}
          rotation={[0, c.angle, 0]}
          receiveShadow
        >
          <boxGeometry args={[0.7, 0.06, 6.2]} />
          <meshStandardMaterial color={c.isRed ? "#dc2626" : "#f8fafc"} roughness={0.7} />
        </mesh>
      ))}

      {/* Checkered Start / Finish Line & Gantry [0, 0, -60.5] */}
      <mesh position={[0, 0.022, -60.5]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[11.2, 2.8]} />
        <meshBasicMaterial map={checkeredTex} />
      </mesh>

      {/* Nitro Boost Pads */}
      {BOOST_PADS.map((bp, i) => (
        <group key={`boost-${i}`} position={bp.pos} rotation={[0, bp.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.4, 5.2]} />
            <meshBasicMaterial color="#0284c7" transparent opacity={0.4} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1.0]}>
            <coneGeometry args={[1.1, 1.5, 3]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 1.0]}>
            <coneGeometry args={[1.1, 1.5, 3]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        </group>
      ))}

      {/* Grandstand Bleachers [24, 0, -75] */}
      <group position={[24, 0, -75]}>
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
        {/* Grandstand Canopy Roof */}
        <mesh position={[0, 5.6, 0]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[20.2, 0.35, 8.6]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
        </mesh>
        {/* Colored Seats */}
        {[-6, -2, 2, 6].map((sx, idx) => (
          <mesh key={idx} position={[sx, 3.1, 0]}>
            <boxGeometry args={[3.2, 0.25, 2.2]} />
            <meshStandardMaterial color={idx % 2 === 0 ? "#ef4444" : "#0ea5e9"} />
          </mesh>
        ))}
      </group>

      {/* Pit Stop Garage [-24, 0, -75] */}
      <group position={[-24, 0, -75]}>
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
