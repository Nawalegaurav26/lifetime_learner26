"use client";

import { useMemo } from "react";
import * as THREE from "three";

export interface TrackColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// Compact Outer Race Circuit: R = 50m to 60m (~345m lap), clean separation outside the +-38m campus!
export const TRACK_RADIUS = 55;
export const TRACK_INNER = 50;
export const TRACK_OUTER = 60;

export const BOOST_PADS: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [55, 0.025, 0], rotY: 0 },
  { pos: [-55, 0.025, 0], rotY: Math.PI },
  { pos: [0, 0.025, 55], rotY: -Math.PI / 2 },
  { pos: [38.9, 0.025, -38.9], rotY: Math.PI / 4 },
];

export const TRACK_COLLIDERS: TrackColliderSpec[] = [
  { pos: [14, 2.2, -65], halfExtents: [7.5, 2.2, 3.0] },
  { pos: [-14, 2.0, -65], halfExtents: [6.0, 2.0, 2.6] },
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

  const curbSegments = useMemo(() => {
    const segs: { x: number; z: number; angle: number; isRed: boolean }[] = [];
    const count = 48;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      segs.push({ x: Math.cos(a) * (TRACK_INNER + 0.3), z: Math.sin(a) * (TRACK_INNER + 0.3), angle: -a, isRed: i % 2 === 0 });
      segs.push({ x: Math.cos(a) * (TRACK_OUTER - 0.3), z: Math.sin(a) * (TRACK_OUTER - 0.3), angle: -a, isRed: i % 2 === 0 });
    }
    return segs;
  }, []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <ringGeometry args={[TRACK_INNER, TRACK_OUTER, 96]} />
        <meshStandardMaterial color="#2a2f3d" roughness={0.86} metalness={0.05} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <ringGeometry args={[TRACK_RADIUS - 0.14, TRACK_RADIUS + 0.14, 96]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} />
      </mesh>

      {/* Connector Pit Roads from Campus (+-38m) out to Track (R=50m) */}
      {[
        { pos: [0, 0.009, -46] as [number, number, number], size: [7.5, 14] as [number, number] },
        { pos: [0, 0.009, 46] as [number, number, number], size: [7.5, 14] as [number, number] },
        { pos: [46, 0.009, 0] as [number, number, number], size: [14, 7.5] as [number, number] },
        { pos: [-46, 0.009, 0] as [number, number, number], size: [14, 7.5] as [number, number] },
      ].map((conn, idx) => (
        <mesh key={`conn-${idx}`} rotation={[-Math.PI / 2, 0, 0]} position={conn.pos} receiveShadow>
          <planeGeometry args={conn.size} />
          <meshStandardMaterial color="#2d3343" roughness={0.88} />
        </mesh>
      ))}

      {curbSegments.map((c, idx) => (
        <mesh key={`curb-${idx}`} position={[c.x, 0.03, c.z]} rotation={[0, c.angle, 0]} receiveShadow>
          <boxGeometry args={[0.55, 0.06, 5.2]} />
          <meshStandardMaterial color={c.isRed ? "#ef4444" : "#f8fafc"} roughness={0.7} />
        </mesh>
      ))}

      <mesh position={[0, 0.022, -TRACK_RADIUS]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[9.4, 2.4]} />
        <meshBasicMaterial map={checkeredTex} />
      </mesh>

      {BOOST_PADS.map((bp, i) => (
        <group key={`boost-${i}`} position={bp.pos} rotation={[0, bp.rotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[3.2, 4.6]} />
            <meshBasicMaterial color="#0284c7" transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -0.9]}>
            <coneGeometry args={[1.0, 1.3, 3]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.9]}>
            <coneGeometry args={[1.0, 1.3, 3]} />
            <meshBasicMaterial color="#22d3ee" />
          </mesh>
        </group>
      ))}

      {/* Grandstand Bleachers [14, 0, -65] */}
      <group position={[14, 0, -65]}>
        <mesh position={[0, 0.6, 1.2]} castShadow receiveShadow>
          <boxGeometry args={[14.5, 1.2, 1.8]} />
          <meshStandardMaterial color="#f6eee3" roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[14.5, 1.8, 1.8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.6, -1.2]} castShadow receiveShadow>
          <boxGeometry args={[14.5, 2.2, 1.8]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
        </mesh>
        <mesh position={[0, 4.2, 0]} rotation={[0.14, 0, 0]} castShadow>
          <boxGeometry args={[15.0, 0.28, 6.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* Pit Stop Garage [-14, 0, -65] */}
      <group position={[-14, 0, -65]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[11.6, 4.0, 5.0]} />
          <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 4.1, 0]} castShadow>
          <boxGeometry args={[12.2, 0.38, 5.4]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={isNight ? 0.5 : 0.15} />
        </mesh>
      </group>
    </>
  );
}
