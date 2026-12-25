"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TRACK_RADIUS } from "./RaceTrack";
import { createBannerTexture, createGroundLabelTexture } from "./signTextures";

export interface ActivityCollider {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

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
  computerLab: { pos: [47.0, 0, -42.0] as [number, number, number], radius: 4.5 },
  bonfire: { pos: [-32.0, 0, -32.0] as [number, number, number], radius: 4.5 },
  house: { pos: [-46.5, 0, 46.5] as [number, number, number], radius: 3.6 },
  explodePad: { pos: [33.0, 0, 31.0] as [number, number, number], radius: 2.4 },
  rebuildPad: { pos: [33.0, 0, 39.0] as [number, number, number], radius: 2.2 },
  resetPinsPad: { pos: [23.5, 0, -23.5] as [number, number, number], radius: 2.2 },
  corePad: { pos: [16.0, 0, -12.0] as [number, number, number], radius: 2.3 },
};

// Aerial Stunt Rings aligned cleanly with the 4 Stunt Ramps
export const AERIAL_HOOPS: { id: string; pos: [number, number, number]; rotY: number; color: string }[] = [
  { id: "hoop-1", pos: [20, 2.7, -39.8], rotY: 0, color: "#0ea5e9" },
  { id: "hoop-2", pos: [-20, 2.7, -39.8], rotY: 0, color: "#6366f1" },
  { id: "hoop-3", pos: [16.2, 2.7, 20], rotY: Math.PI / 2, color: "#10b981" },
  { id: "hoop-4", pos: [-22, 2.7, 25.5], rotY: 0, color: "#f59e0b" },
];

export const GOAL_BOX = {
  xMin: -52.0,
  xMax: -49.0,
  zCenter: 32.0,
  zHalf: 2.7,
};

export const ACTIVITY_COLLIDERS: ActivityCollider[] = [
  { pos: [54.0, 2.2, -48.0], halfExtents: [4.6, 2.2, 3.4] },
  { pos: [-54.0, 2.2, 52.0], halfExtents: [4.2, 2.2, 3.2] },
  { pos: [-36.0, 0.5, -36.0], halfExtents: [0.9, 0.5, 0.9] },
  { pos: [-49.5, 1.3, 29.4], halfExtents: [0.22, 1.3, 0.22] },
  { pos: [-49.5, 1.3, 34.6], halfExtents: [0.22, 1.3, 0.22] },
  { pos: [-51.0, 1.3, 32.0], halfExtents: [0.22, 1.3, 2.8] },
  { pos: [-15.5, 1.4, 14.5], halfExtents: [2.1, 1.4, 0.4] },
  { pos: [16.0, 1.5, -16.0], halfExtents: [1.1, 1.5, 1.1] }, // AI System Core Pedestal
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

function SystemCorePedestal({ pings, isNight }: { pings: number; isNight: boolean }) {
  const crystalRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 1.6;
      crystalRef.current.position.y = 2.15 + Math.sin(state.clock.elapsedTime * 3.2) * 0.16;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 1.1;
    }
  });

  const tex = useMemo(
    () => createGroundLabelTexture(`BCI & AI CORE // ${pings} PINGS`, "#22d3ee"),
    [pings]
  );

  return (
    <>
      <group position={[16.0, 0, -16.0]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.9, 1.15, 1.1, 14]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh ref={crystalRef} position={[0, 2.15, 0]} castShadow>
          <octahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#0ea5e9"
            emissiveIntensity={isNight ? 1.4 : 0.7}
            metalness={0.4}
            roughness={0.15}
          />
        </mesh>
        <mesh ref={ringRef} position={[0, 2.15, 0]} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.95, 0.05, 8, 28]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>
      <group position={ACTIVITY_TRIGGERS.corePad.pos}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.65, 1.95, 28]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 4]} position={[0, 0.008, 0]}>
          <planeGeometry args={[3.5, 0.88]} />
          <meshBasicMaterial map={tex} transparent />
        </mesh>
      </group>
    </>
  );
}

export function WorldActivities({
  isNight,
  raceActive,
  currentCheckpoint,
  explodeFlash = false,
  goalsScored = 0,
  corePings = 0,
}: {
  isNight: boolean;
  raceActive: boolean;
  currentCheckpoint: number;
  explodeFlash?: boolean;
  goalsScored?: number;
  corePings?: number;
}) {
  const textures = useMemo(() => {
    return {
      labSign: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#22d3ee",
        border: "#22d3ee",
        eyebrow: "NE // MINI-GAMES",
        title: "CODING & TYPING LAB",
      }),
      villaSign: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#f59e0b",
        border: "#f59e0b",
        eyebrow: "SW // RELAX ZONE",
        title: "GAURAV'S CHILL VILLA",
      }),
      bowlingLabel: createGroundLabelTexture("10-PIN BOWLING", "#f59e0b"),
      resetPinsPad: createGroundLabelTexture("RESET PINS", "#fbbf24"),
      explodePad: createGroundLabelTexture("EXPLODE !", "#ef4444"),
      rebuildPad: createGroundLabelTexture("REBUILD", "#0ea5e9"),
      whisperLabel: createGroundLabelTexture("WHISPERS CAMP", "#f97316"),
      behindScene: createBannerTexture({
        eyebrow: "GAURAV'S ENGINE // GNR_026",
        title: "LIFETIME LEARNER",
        lines: ["Next.js + Three.js + Rapier3D", "BCI Exploration • Pune ICEM"],
        footer: "BUILT BY GAURAV NAWALE",
        accent: "#22d3ee",
        border: "#22d3ee",
      }),
      pitchSign: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#10b981",
        border: "#10b981",
        eyebrow: "SW PLAYGROUND",
        title: `SOCCER PITCH (${goalsScored} GOALS)`,
      }),
    };
  }, [goalsScored]);

  return (
    <>
      <SystemCorePedestal pings={corePings} isNight={isNight} />

      {/* Aerial Neon Stunt Hoops */}
      {AERIAL_HOOPS.map((h) => (
        <group key={h.id} position={h.pos} rotation={[0, h.rotY, 0]}>
          <mesh>
            <torusGeometry args={[1.9, 0.12, 12, 32]} />
            <meshStandardMaterial color={h.color} emissive={h.color} emissiveIntensity={1.1} />
          </mesh>
        </group>
      ))}

      {/* 1. NE COMPUTER LAB [54, 0, -48] */}
      <group position={[54, 0, -48]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.6, 0.4, 7.2]} />
          <meshStandardMaterial color="#f6eee3" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.8, 3.8, 6.4]} />
          <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.5} />
        </mesh>
        <mesh position={[-2.0, 2.3, 3.25]}>
          <boxGeometry args={[3.4, 2.0, 0.1]} />
          <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={isNight ? 1.1 : 0.45} />
        </mesh>
        <mesh position={[2.0, 2.3, 3.25]}>
          <boxGeometry args={[3.4, 2.0, 0.1]} />
          <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={isNight ? 1.1 : 0.45} />
        </mesh>
        <mesh position={[0, 4.3, 0]} castShadow>
          <boxGeometry args={[9.4, 0.32, 7.0]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 5.4, 2.9]} castShadow>
          <boxGeometry args={[6.0, 1.6, 0.28]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 5.4, 3.06]}>
          <planeGeometry args={[5.7, 1.4]} />
          <meshStandardMaterial
            map={textures.labSign}
            emissive="#ffffff"
            emissiveMap={textures.labSign}
            emissiveIntensity={isNight ? 0.85 : 0.35}
          />
        </mesh>
      </group>
      <group position={[47, 0.03, -42]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.0, 3.5, 36]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.9} />
        </mesh>
      </group>

      {/* 2. NW LAKESIDE BONFIRE & WHISPERS CAMP [-36, 0, -36] */}
      <group position={[-48, 0, -45]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
          <circleGeometry args={[10.5, 48]} />
          <meshPhysicalMaterial color="#0284c7" roughness={0.06} metalness={0.15} clearcoat={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
          <ringGeometry args={[10.2, 11.6, 48]} />
          <meshStandardMaterial color="#d6b384" roughness={0.9} />
        </mesh>
        <mesh position={[8.2, 0.22, -2.5]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 0.22, 2.4]} />
          <meshStandardMaterial color="#78350f" roughness={0.85} />
        </mesh>
      </group>
      <AnimatedBonfire position={[-36, 0, -36]} />
      {[
        [-33.5, -38.0],
        [-38.8, -34.0],
        [-38.0, -39.0],
      ].map(([wx, wz], idx) => (
        <group key={`whisper-${idx}`} position={[wx, 0, wz]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.26, 0.5, 8]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <octahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
      <group position={[-32, 0.03, -32]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.3, 36]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.006, 0]}>
          <planeGeometry args={[4.4, 1.1]} />
          <meshBasicMaterial map={textures.whisperLabel} transparent />
        </mesh>
      </group>

      {/* 3. SW CHILL VILLA [-54, 0, 52] */}
      <group position={[-54, 0, 52]}>
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 0.36, 6.4]} />
          <meshStandardMaterial color="#f6eee3" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.8, 3.4, 5.8]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.7} />
        </mesh>
        <mesh position={[0, 4.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.0, 1.9, 4]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.75} />
        </mesh>
        <mesh position={[1.8, 2.0, -2.95]}>
          <boxGeometry args={[2.0, 1.4, 0.1]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.1 : 0.35} />
        </mesh>
        <mesh position={[-1.8, 2.0, -2.95]}>
          <boxGeometry args={[2.0, 1.4, 0.1]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.1 : 0.35} />
        </mesh>
        <mesh position={[0, 5.6, -2.7]} rotation={[0, Math.PI, 0]} castShadow>
          <boxGeometry args={[5.8, 1.5, 0.28]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 5.6, -2.86]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[5.5, 1.3]} />
          <meshStandardMaterial
            map={textures.villaSign}
            emissive="#ffffff"
            emissiveMap={textures.villaSign}
            emissiveIntensity={isNight ? 0.85 : 0.35}
          />
        </mesh>
      </group>
      <group position={[-46.5, 0.03, 46.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.6, 3.1, 36]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* 3A. SW MINI FOOTBALL PITCH & GOALPOST [-40, 0, 32] */}
      <group position={[-40, 0.015, 32]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[18.0, 11.6]} />
          <meshStandardMaterial color="#15803d" roughness={0.88} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <planeGeometry args={[0.18, 11.2]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
          <ringGeometry args={[1.9, 2.08, 32]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
      </group>
      <group position={[-49.5, 0, 32]}>
        <mesh position={[0, 1.3, -2.5]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 2.6, 10]} />
          <meshStandardMaterial color="#ffffff" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.3, 2.5]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 2.6, 10]} />
          <meshStandardMaterial color="#ffffff" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 2.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 5.2, 10]} />
          <meshStandardMaterial color="#ffffff" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[-1.4, 1.3, 0]}>
          <boxGeometry args={[0.12, 2.6, 5.0]} />
          <meshStandardMaterial color="#cbd5e1" wireframe transparent opacity={0.75} />
        </mesh>
        <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[4.8, 1.2, 0.24]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.13, 3.6, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[4.5, 1.05]} />
          <meshStandardMaterial map={textures.pitchSign} emissive="#ffffff" emissiveMap={textures.pitchSign} emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* 3B. NE 10-PIN BOWLING ALLEY [28, 0, -30] + RESET PAD [23.5, 0, -23.5] */}
      <group position={[28, 0.016, -30]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5.8, 14]} />
          <meshStandardMaterial color="#d97706" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 4.5]}>
          <planeGeometry args={[5.0, 1.25]} />
          <meshBasicMaterial map={textures.bowlingLabel} transparent />
        </mesh>
      </group>
      <group position={[23.5, 0.03, -23.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.6, 1.95, 28]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
          <planeGeometry args={[3.4, 0.85]} />
          <meshBasicMaterial map={textures.resetPinsPad} transparent />
        </mesh>
      </group>

      {/* 3C. SE EXPLODE & REBUILD PRESSURE PLATES */}
      <group position={[33, 0.04, 31]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[2.1, 2.3, 0.14, 24]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={explodeFlash ? 1.8 : 0.45}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
          <planeGeometry args={[3.8, 0.95]} />
          <meshBasicMaterial map={textures.explodePad} transparent />
        </mesh>
      </group>
      <group position={[33, 0.04, 39]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[1.8, 2.0, 0.14, 24]} />
          <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={0.4} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
          <planeGeometry args={[3.4, 0.85]} />
          <meshBasicMaterial map={textures.rebuildPad} transparent />
        </mesh>
      </group>

      {/* 3D. BEHIND THE BUILD STACK MONOLITH [-15.5, 0, 14.5] */}
      <group position={[-15.5, 0, 14.5]} rotation={[0, 0.72, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.4, 1.0]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, 1.65, 0]} castShadow>
          <boxGeometry args={[4.1, 2.5, 0.32]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.65, 0.18]}>
          <planeGeometry args={[3.8, 2.25]} />
          <meshStandardMaterial
            map={textures.behindScene}
            emissive="#ffffff"
            emissiveMap={textures.behindScene}
            emissiveIntensity={isNight ? 0.75 : 0.3}
          />
        </mesh>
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
