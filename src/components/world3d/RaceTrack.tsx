"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { createLeaderboardBoardTexture, createSpeedTrapBoardTexture } from "./signTextures";

export interface TrackColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// Spacious Outer Race Circuit: R = 86m to 98m (~578m lap), 24m+ green belt outside the +-62m campus!
export const TRACK_RADIUS = 92;
export const TRACK_INNER = 86;
export const TRACK_OUTER = 98;

// Boost pads staggered at 22.5° between checkpoints so they never overlap CP gates
export const BOOST_PADS: { pos: [number, number, number]; rotY: number }[] = [
  { pos: [85.0, 0.025, 35.2], rotY: Math.PI - Math.PI / 8 },
  { pos: [-35.2, 0.025, 85.0], rotY: Math.PI - (5 * Math.PI) / 8 },
  { pos: [-85.0, 0.025, -35.2], rotY: Math.PI + (7 * Math.PI) / 8 },
  { pos: [35.2, 0.025, -85.0], rotY: Math.PI + (3 * Math.PI) / 8 },
];

export const TRACK_COLLIDERS: TrackColliderSpec[] = [
  { pos: [16, 2.2, -104], halfExtents: [7.5, 2.2, 3.0] },
  { pos: [-16, 2.0, -104], halfExtents: [6.0, 2.0, 2.6] },
  { pos: [0, 3.0, -103.5], halfExtents: [5.8, 3.0, 0.6] }, // Giant Leaderboard Billboard
  { pos: [30, 0.9, -103], halfExtents: [3.4, 0.9, 1.3] },  // Winner Podium
  { pos: [101, 2.0, -6], halfExtents: [0.8, 2.0, 1.8] },    // Speed Trap Radar Pylon
  { pos: [0, 2.5, -85.5], halfExtents: [0.35, 2.5, 0.35] }, // Start Gantry inner post
  { pos: [0, 2.5, -98.5], halfExtents: [0.35, 2.5, 0.35] }, // Start Gantry outer post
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

function AIPaceDrone() {
  const droneRef = useRef<THREE.Group>(null);
  const rotorLRef = useRef<THREE.Mesh>(null);
  const rotorRRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const angle = -Math.PI / 2 - t * 0.16; // ~14.7 m/s pace rhythm clockwise on R=92m
    if (droneRef.current) {
      droneRef.current.position.set(
        Math.cos(angle) * TRACK_RADIUS,
        1.75 + Math.sin(t * 4.2) * 0.14,
        Math.sin(angle) * TRACK_RADIUS
      );
      droneRef.current.rotation.y = -angle;
    }
    if (rotorLRef.current) rotorLRef.current.rotation.y += delta * 18;
    if (rotorRRef.current) rotorRRef.current.rotation.y -= delta * 18;
  });

  return (
    <group ref={droneRef} position={[0, 1.75, -TRACK_RADIUS]}>
      <mesh castShadow>
        <boxGeometry args={[1.4, 0.42, 0.9]} />
        <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25} />
      </mesh>
      <mesh position={[0.72, 0.05, 0]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh ref={rotorLRef} position={[-0.2, 0.34, -0.75]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.04, 8, 18]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
      <mesh ref={rotorRRef} position={[-0.2, 0.34, 0.75]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.04, 8, 18]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
    </group>
  );
}

export function RaceTrack({
  isNight,
  leaderboard = [],
  bestWpm = 0,
  bestTrapSpeed = 0,
  trapFlash = false,
  raceCountdown = null,
}: {
  isNight: boolean;
  leaderboard?: { name: string; scoreLabel: string }[];
  bestWpm?: number;
  bestTrapSpeed?: number;
  trapFlash?: boolean;
  raceCountdown?: number | null;
}) {
  const checkeredTex = useMemo(() => createCheckeredTexture(), []);
  const leaderboardTex = useMemo(
    () => createLeaderboardBoardTexture(leaderboard, bestWpm),
    [leaderboard, bestWpm]
  );
  const speedTrapTex = useMemo(
    () => createSpeedTrapBoardTexture(bestTrapSpeed, trapFlash),
    [bestTrapSpeed, trapFlash]
  );

  const curbSegments = useMemo(() => {
    const segs: { x: number; z: number; angle: number; isRed: boolean }[] = [];
    const count = 72;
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
        <ringGeometry args={[TRACK_INNER, TRACK_OUTER, 128]} />
        <meshStandardMaterial color="#2a2f3d" roughness={0.86} metalness={0.05} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <ringGeometry args={[TRACK_RADIUS - 0.16, TRACK_RADIUS + 0.16, 128]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.55} />
      </mesh>

      {/* Connector Pit Roads from Campus (+-62m) out to Track (R=86m) */}
      {[
        { pos: [0, 0.009, -76] as [number, number, number], size: [8.0, 24] as [number, number] },
        { pos: [0, 0.009, 76] as [number, number, number], size: [8.0, 24] as [number, number] },
        { pos: [76, 0.009, 0] as [number, number, number], size: [24, 8.0] as [number, number] },
        { pos: [-76, 0.009, 0] as [number, number, number], size: [24, 8.0] as [number, number] },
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
        <planeGeometry args={[11.4, 2.6]} />
        <meshBasicMaterial map={checkeredTex} />
      </mesh>

      {/* Start / Finish Gantry Truss & 3-2-1-GO F1 Lights */}
      <group position={[0, 0, -TRACK_RADIUS]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[-6.5, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 5.0, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} />
        </mesh>
        <mesh position={[6.5, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 5.0, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} />
        </mesh>
        <mesh position={[0, 5.0, 0]} castShadow>
          <boxGeometry args={[13.4, 0.72, 0.65]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} />
        </mesh>
        {[-2.2, 0, 2.2].map((lx, idx) => {
          const redLit = raceCountdown !== null && raceCountdown > 0 && idx < 4 - raceCountdown;
          const goLit = raceCountdown === 0;
          const color = goLit ? "#22c55e" : redLit ? "#ef4444" : "#334155";
          return (
            <mesh key={idx} position={[lx, 5.0, 0.36]}>
              <sphereGeometry args={[0.26, 14, 14]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={goLit || redLit ? 1.6 : 0.1}
              />
            </mesh>
          );
        })}
      </group>

      {/* Moving Cyber Pace Drone circling the Pune GP Track */}
      <AIPaceDrone />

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

      {/* Giant Physical 3D Trackside Leaderboard Billboard [0, 0, -103.5] */}
      <group position={[0, 0, -103.5]}>
        <mesh position={[-4.2, 2.1, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 4.2, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[4.2, 2.1, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 4.2, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 4.6, 0]} castShadow>
          <boxGeometry args={[11.4, 5.4, 0.55]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 4.6, 0.29]}>
          <planeGeometry args={[10.8, 4.9]} />
          <meshStandardMaterial
            map={leaderboardTex}
            emissive="#ffffff"
            emissiveMap={leaderboardTex}
            emissiveIntensity={isNight ? 0.85 : 0.35}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* 1st / 2nd / 3rd Winner's Podium [30, 0, -103] */}
      <group position={[30, 0, -103]}>
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1.5, 2.2]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[-2.2, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 1.0, 2.2]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[2.2, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.7, 2.2]} />
          <meshStandardMaterial color="#b45309" roughness={0.5} metalness={0.25} />
        </mesh>
        {/* Golden Trophy */}
        <mesh position={[0, 2.0, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.18, 0.9, 14]} />
          <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.18} />
        </mesh>
      </group>

      {/* Trackside Speed Trap Radar Pylon [101, 0, -6] */}
      <group position={[101, 0, -6]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 1.3, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.22, 2.6, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 3.0, 0]} castShadow>
          <boxGeometry args={[3.6, 1.9, 0.36]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} />
        </mesh>
        <mesh position={[0, 3.0, 0.19]}>
          <planeGeometry args={[3.3, 1.65]} />
          <meshStandardMaterial
            map={speedTrapTex}
            emissive="#ffffff"
            emissiveMap={speedTrapTex}
            emissiveIntensity={trapFlash ? 1.15 : isNight ? 0.8 : 0.4}
          />
        </mesh>
      </group>

      {/* Grandstand Bleachers [16, 0, -104] */}
      <group position={[16, 0, -104]}>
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

      {/* Pit Stop Garage [-16, 0, -104] */}
      <group position={[-16, 0, -104]}>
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
