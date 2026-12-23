"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { TRACK_RADIUS } from "./RaceTrack";

export interface ActivityCollider {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// 8 Checkpoints along the R = 55m compact Grand Prix Circuit
export const RACE_CHECKPOINTS: { id: number; pos: [number, number, number]; rotY: number }[] =
  Array.from({ length: 8 }, (_, idx) => {
    const angle = -Math.PI / 2 + (idx / 8) * Math.PI * 2;
    return {
      id: idx + 1,
      pos: [Math.cos(angle) * TRACK_RADIUS, 0, Math.sin(angle) * TRACK_RADIUS],
      rotY: -angle,
    };
  });

export const ACTIVITY_TRIGGERS = {
  computerLab: { pos: [24, 0, -24] as [number, number, number], radius: 4.5 },
  bonfire: { pos: [-22, 0, -22] as [number, number, number], radius: 4.5 },
  house: { pos: [-24, 0, 24] as [number, number, number], radius: 4.5 },
};

export const ACTIVITY_COLLIDERS: ActivityCollider[] = [
  { pos: [31, 2.2, -31], halfExtents: [4.8, 2.2, 3.6] },   // Computer Lab
  { pos: [-31, 2.2, 31], halfExtents: [4.8, 2.2, 3.8] },   // Chill House
  { pos: [-25, 0.5, -25], halfExtents: [0.9, 0.5, 0.9] },  // Bonfire pit
];

function AnimatedBonfire({ position }: { position: [number, number, number] }) {
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (flame1Ref.current) {
      flame1Ref.current.scale.y = 1 + Math.sin(t * 11) * 0.22;
      flame1Ref.current.rotation.y = t * 2.5;
    }
    if (flame2Ref.current) {
      flame2Ref.current.scale.y = 1 + Math.cos(t * 14) * 0.25;
      flame2Ref.current.rotation.y = -t * 3.1;
    }
    if (lightRef.current) {
      lightRef.current.intensity = 18 + Math.sin(t * 13) * 4;
    }
  });

  return (
    <group position={position}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.85, 0.18, Math.sin(a) * 0.85]} castShadow>
            <dodecahedronGeometry args={[0.25, 0]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} />
          </mesh>
        );
      })}
      <mesh position={[0, 0.22, 0]} rotation={[0.25, 0.4, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 1.3, 7]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.22, 0]} rotation={[-0.25, -0.5, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 1.3, 7]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} />
      </mesh>
      <mesh ref={flame1Ref} position={[0, 0.78, 0]}>
        <coneGeometry args={[0.48, 1.1, 7]} />
        <meshBasicMaterial color="#f97316" transparent opacity={0.9} />
      </mesh>
      <mesh ref={flame2Ref} position={[0.08, 0.7, -0.04]}>
        <coneGeometry args={[0.32, 0.85, 6]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.92} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 1.5, 0]} distance={18} color="#fb923c" />
    </group>
  );
}

export function WorldActivities({
  isNight,
  raceActive,
  currentCheckpoint,
}: {
  isNight: boolean;
  raceActive: boolean;
  currentCheckpoint: number;
}) {
  return (
    <>
      {/* 1. NE COMPUTER LAB [31, 0, -31] */}
      <group position={[31, 0, -31]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.2, 0.4, 7.8]} />
          <meshStandardMaterial color="#f6eee3" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.4, 3.8, 7.0]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[-2.1, 2.3, 3.55]}>
          <boxGeometry args={[3.6, 2.0, 0.1]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={isNight ? 1.1 : 0.45} />
        </mesh>
        <mesh position={[2.1, 2.3, 3.55]}>
          <boxGeometry args={[3.6, 2.0, 0.1]} />
          <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={isNight ? 1.1 : 0.45} />
        </mesh>
        <mesh position={[0, 4.3, 0]} castShadow>
          <boxGeometry args={[10.0, 0.32, 7.6]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.35} />
        </mesh>
        <Html position={[0, 5.4, 3.3]} center distanceFactor={26}>
          <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/90 border border-cyan-400 text-center whitespace-nowrap">
            <div className="text-[9px] font-mono font-black tracking-widest text-cyan-400">CODING LAB</div>
            <div className="text-[10px] font-mono font-bold text-white">TYPING &amp; QUIZ</div>
          </div>
        </Html>
      </group>
      <group position={[24, 0.03, -24]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.0, 3.5, 36]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.9} />
        </mesh>
      </group>

      {/* 2. NW LAKESIDE BONFIRE [-25, 0, -25] + COZY LAKE [-33, 0, -29] */}
      <group position={[-33, 0, -29]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
          <circleGeometry args={[8.5, 40]} />
          <meshPhysicalMaterial color="#0284c7" roughness={0.06} metalness={0.15} clearcoat={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[8.2, 9.4, 40]} />
          <meshStandardMaterial color="#d6b384" roughness={0.9} />
        </mesh>
        <mesh position={[6.5, 0.22, -2]} castShadow receiveShadow>
          <boxGeometry args={[5.0, 0.22, 2.2]} />
          <meshStandardMaterial color="#78350f" roughness={0.85} />
        </mesh>
      </group>
      <AnimatedBonfire position={[-25, 0, -25]} />
      <group position={[-22, 0.03, -22]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.3, 36]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* 3. SW CHILL HOUSE [-31, 0, 31] */}
      <group position={[-31, 0, 31]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.2, 0.36, 8.2]} />
          <meshStandardMaterial color="#f6eee3" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.2, 3.4, 7.2]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
        <mesh position={[0, 4.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[7.2, 2.0, 4]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.75} />
        </mesh>
        <mesh position={[2.2, 2.0, -3.65]}>
          <boxGeometry args={[2.2, 1.5, 0.1]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.1 : 0.35} />
        </mesh>
        <mesh position={[-2.2, 2.0, -3.65]}>
          <boxGeometry args={[2.2, 1.5, 0.1]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.1 : 0.35} />
        </mesh>
        <Html position={[0, 6.0, -3.2]} center distanceFactor={26}>
          <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/90 border border-amber-400 text-center whitespace-nowrap">
            <div className="text-[9px] font-mono font-black tracking-widest text-amber-400">CHILL VILLA</div>
            <div className="text-[10px] font-mono font-bold text-white">GAURAV&apos;S HOUSE</div>
          </div>
        </Html>
      </group>
      <group position={[-24, 0.03, 24]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.3, 36]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* 3B. NE 10-PIN BOWLING ALLEY [18, 0, -24] */}
      <group position={[18, 0.016, -24]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5.8, 14]} />
          <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.1} />
        </mesh>
        <Html position={[0, 3.0, -4.0]} center distanceFactor={24}>
          <div className="pointer-events-none px-2.5 py-1 rounded bg-slate-950/90 border border-amber-400 text-[9px] font-mono font-bold text-amber-300 whitespace-nowrap">
            10-PIN BOWLING
          </div>
        </Html>
      </group>

      {/* 4. 8-GATE RACE CIRCUIT CHECKPOINTS (R = 55m) */}
      {RACE_CHECKPOINTS.map((cp) => {
        const isNext = raceActive && currentCheckpoint === cp.id;
        const isStart = cp.id === 1;
        const ringColor = isNext ? "#22c55e" : isStart ? "#f59e0b" : "#38bdf8";
        return (
          <group key={`cp-${cp.id}`} position={cp.pos} rotation={[0, cp.rotY, 0]}>
            <mesh position={[-4.5, 2.0, 0]} castShadow>
              <boxGeometry args={[0.3, 4.0, 0.3]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isNext ? 0.9 : 0.3} />
            </mesh>
            <mesh position={[4.5, 2.0, 0]} castShadow>
              <boxGeometry args={[0.3, 4.0, 0.3]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isNext ? 0.9 : 0.3} />
            </mesh>
            <mesh position={[0, 4.0, 0]}>
              <boxGeometry args={[9.4, 0.35, 0.35]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isNext ? 0.95 : 0.35} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
              <planeGeometry args={[8.6, 1.4]} />
              <meshBasicMaterial color={ringColor} transparent opacity={isNext ? 0.65 : 0.22} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
