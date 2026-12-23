"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

export interface ActivityCollider {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// 8 Checkpoints along the R = 60.5m Outer Ring Road circuit
export const RACE_CHECKPOINTS: { id: number; pos: [number, number, number]; rotY: number }[] = [
  { id: 1, pos: [0, 0, -60.5], rotY: Math.PI / 2 },
  { id: 2, pos: [42.8, 0, -42.8], rotY: Math.PI / 4 },
  { id: 3, pos: [60.5, 0, 0], rotY: 0 },
  { id: 4, pos: [42.8, 0, 42.8], rotY: -Math.PI / 4 },
  { id: 5, pos: [0, 0, 60.5], rotY: Math.PI / 2 },
  { id: 6, pos: [-42.8, 0, 42.8], rotY: Math.PI / 4 },
  { id: 7, pos: [-60.5, 0, 0], rotY: 0 },
  { id: 8, pos: [-42.8, 0, -42.8], rotY: -Math.PI / 4 },
];

// Coordinates for interactive activity triggers
export const ACTIVITY_TRIGGERS = {
  computerLab: { pos: [74, 0, -74] as [number, number, number], radius: 7.5 },
  bonfire: { pos: [-74, 0, -74] as [number, number, number], radius: 7.0 },
  house: { pos: [-74, 0, 74] as [number, number, number], radius: 7.5 },
};

// Solid physics colliders for the new buildings & wooden dock
export const ACTIVITY_COLLIDERS: ActivityCollider[] = [
  // Computer Lab [82, 0, -82]
  { pos: [82, 3.0, -82], halfExtents: [7.2, 3.0, 5.2] },
  // Modern House [-82, 0, 82]
  { pos: [-82, 3.2, 82], halfExtents: [7.0, 3.2, 5.5] },
  // Bonfire log ring / firepit center [-78, 0, -78]
  { pos: [-78, 0.5, -78], halfExtents: [1.1, 0.6, 1.1] },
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
      lightRef.current.intensity = 22 + Math.sin(t * 13) * 5;
    }
  });

  return (
    <group position={position}>
      {/* Stone Firepit Ring */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 1.1, 0.22, Math.sin(a) * 1.1]} castShadow>
            <dodecahedronGeometry args={[0.32, 0]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} />
          </mesh>
        );
      })}
      {/* Charred Wood Logs */}
      <mesh position={[0, 0.28, 0]} rotation={[0.25, 0.4, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 1.7, 7]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.28, 0]} rotation={[-0.25, -0.5, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 1.7, 7]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} />
      </mesh>
      {/* Log Bench Seats */}
      {[
        { pos: [-2.6, 0.3, 0], rot: 0 },
        { pos: [2.6, 0.3, 0], rot: 0 },
        { pos: [0, 0.3, 2.6], rot: Math.PI / 2 },
      ].map((b, idx) => (
        <mesh key={idx} position={b.pos as [number, number, number]} rotation={[Math.PI / 2, 0, b.rot]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 2.2, 8]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} />
        </mesh>
      ))}
      {/* Flickering Flames */}
      <mesh ref={flame1Ref} position={[0, 0.95, 0]}>
        <coneGeometry args={[0.62, 1.4, 7]} />
        <meshBasicMaterial color="#f97316" transparent opacity={0.9} />
      </mesh>
      <mesh ref={flame2Ref} position={[0.1, 0.85, -0.05]}>
        <coneGeometry args={[0.4, 1.1, 6]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.92} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 1.8, 0]} distance={24} color="#fb923c" />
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
      {/* 1. NE COMPUTER LAB & CODING / TYPING ARENA [82, 0, -82] */}
      <group position={[82, 0, -82]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[15.2, 0.5, 11.2]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
        </mesh>
        <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[14.0, 5.2, 10.0]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.5} />
        </mesh>
        {/* Glowing Cyan Terminal Windows */}
        <mesh position={[-3.2, 3.1, 5.06]}>
          <boxGeometry args={[5.4, 2.8, 0.12]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={isNight ? 1.1 : 0.45} />
        </mesh>
        <mesh position={[3.2, 3.1, 5.06]}>
          <boxGeometry args={[5.4, 2.8, 0.12]} />
          <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={isNight ? 1.1 : 0.45} />
        </mesh>
        {/* Roof Overhang */}
        <mesh position={[0, 5.85, 0]} castShadow>
          <boxGeometry args={[15.0, 0.45, 11.0]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.35} />
        </mesh>
        <Html position={[0, 7.4, 4.8]} center distanceFactor={32}>
          <div className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border border-cyan-400 text-center whitespace-nowrap shadow-2xl">
            <div className="text-[10px] font-mono font-black tracking-widest text-cyan-400">MINI-GAME ZONE</div>
            <div className="text-xs font-mono font-bold text-white">COMPUTER LAB // TYPING &amp; CODE</div>
          </div>
        </Html>
      </group>
      {/* Computer Lab Trigger Pad [74, 0, -74] */}
      <group position={[74, 0.03, -74]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.0, 5.7, 40]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[5.0, 40]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.18} />
        </mesh>
      </group>

      {/* 2. NW LAKESIDE BONFIRE CAMP [-78, 0, -78] + BIG SCENIC LAKE [-92, 0, -64] */}
      <group position={[-90, 0, -66]}>
        {/* Big Scenic Lake */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
          <circleGeometry args={[16, 48]} />
          <meshPhysicalMaterial
            color="#0284c7"
            roughness={0.06}
            metalness={0.15}
            clearcoat={1}
            clearcoatRoughness={0.04}
          />
        </mesh>
        {/* Sandy Shore Rim */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[15.6, 17.5, 48]} />
          <meshStandardMaterial color="#d6b384" roughness={0.9} />
        </mesh>
        {/* Wooden Pier / Dock extending over the lake */}
        <mesh position={[12, 0.3, -4]} castShadow receiveShadow>
          <boxGeometry args={[8.5, 0.28, 3.2]} />
          <meshStandardMaterial color="#78350f" roughness={0.85} />
        </mesh>
      </group>
      <AnimatedBonfire position={[-78, 0, -78]} />
      <Html position={[-78, 3.0, -78]} center distanceFactor={28}>
        <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/90 border border-orange-400 text-[10px] font-mono font-bold text-orange-300 whitespace-nowrap">
          LAKESIDE BONFIRE CAMP
        </div>
      </Html>
      <group position={[-74, 0.03, -74]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.8, 5.4, 40]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* 3. SW MODERN HOUSE / VILLA [-82, 0, 82] */}
      <group position={[-82, 0, 82]}>
        {/* Concrete Patio */}
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[14.8, 0.44, 11.8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
        {/* Main House Body */}
        <mesh position={[0, 2.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[13.2, 4.6, 10.2]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
        {/* Pitched Terracotta Roof + Chimney */}
        <mesh position={[0, 6.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[10.4, 2.8, 4]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.75} />
        </mesh>
        <mesh position={[3.6, 6.6, 2.2]} castShadow>
          <boxGeometry args={[1.1, 2.4, 1.1]} />
          <meshStandardMaterial color="#78350f" roughness={0.85} />
        </mesh>
        {/* Warm Glowing Windows & Front Door */}
        <mesh position={[3.2, 2.7, -5.15]}>
          <boxGeometry args={[3.4, 2.2, 0.12]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.1 : 0.35} />
        </mesh>
        <mesh position={[-3.2, 2.7, -5.15]}>
          <boxGeometry args={[3.4, 2.2, 0.12]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.1 : 0.35} />
        </mesh>
        <mesh position={[0, 1.8, -5.15]}>
          <boxGeometry args={[1.8, 3.0, 0.14]} />
          <meshStandardMaterial color="#78350f" roughness={0.75} />
        </mesh>
        <Html position={[0, 8.2, -4.5]} center distanceFactor={32}>
          <div className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border border-amber-400 text-center whitespace-nowrap shadow-2xl">
            <div className="text-[10px] font-mono font-black tracking-widest text-amber-400">RESIDENTIAL VILLA</div>
            <div className="text-xs font-mono font-bold text-white">GAURAV&apos;S CHILL HOUSE</div>
          </div>
        </Html>
      </group>
      <group position={[-74, 0.03, 74]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.8, 5.4, 40]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* 3B. NE 10-PIN BOWLING ALLEY [44, 0, -44] */}
      <group position={[44, 0.016, -44]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[7.5, 22]} />
          <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.9, 0.01, 0]}>
          <planeGeometry args={[0.4, 22]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.9, 0.01, 0]}>
          <planeGeometry args={[0.4, 22]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <Html position={[0, 4.2, -5.5]} center distanceFactor={28}>
          <div className="pointer-events-none px-3 py-1 rounded-lg bg-slate-950/90 border border-amber-400 text-[10px] font-mono font-bold text-amber-300 whitespace-nowrap">
            10-PIN BOWLING ALLEY
          </div>
        </Html>
      </group>

      {/* 4. RING ROAD TIME-TRIAL RACE CHECKPOINTS */}
      {RACE_CHECKPOINTS.map((cp) => {
        const isNext = raceActive && currentCheckpoint === cp.id;
        const isStart = cp.id === 1;
        const ringColor = isNext ? "#22c55e" : isStart ? "#f59e0b" : "#38bdf8";
        return (
          <group key={`cp-${cp.id}`} position={cp.pos} rotation={[0, cp.rotY, 0]}>
            {/* Checkpoint Arch Pillars */}
            <mesh position={[-4.5, 2.2, 0]} castShadow>
              <boxGeometry args={[0.35, 4.4, 0.35]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isNext ? 0.9 : 0.3} />
            </mesh>
            <mesh position={[4.5, 2.2, 0]} castShadow>
              <boxGeometry args={[0.35, 4.4, 0.35]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isNext ? 0.9 : 0.3} />
            </mesh>
            <mesh position={[0, 4.4, 0]}>
              <boxGeometry args={[9.4, 0.4, 0.4]} />
              <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isNext ? 0.95 : 0.35} />
            </mesh>
            {/* Ground Gate Line */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
              <planeGeometry args={[8.5, 1.4]} />
              <meshBasicMaterial color={ringColor} transparent opacity={isNext ? 0.65 : 0.22} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}
