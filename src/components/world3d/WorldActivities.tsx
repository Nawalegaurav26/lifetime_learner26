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
  computerLab: { pos: [66.0, 0, -49.0] as [number, number, number], radius: 4.6 },
  bonfire: { pos: [-31.0, 0, -49.0] as [number, number, number], radius: 4.5 },
  house: { pos: [-46.0, 0, 67.0] as [number, number, number], radius: 3.8 },
  explodePad: { pos: [64.0, 0, 40.0] as [number, number, number], radius: 2.5 },
  rebuildPad: { pos: [64.0, 0, 48.0] as [number, number, number], radius: 2.3 },
  resetPinsPad: { pos: [41.0, 0, -55.0] as [number, number, number], radius: 2.3 },
  corePad: { pos: [18.0, 0, -13.5] as [number, number, number], radius: 2.4 },
};

// Aerial Stunt Rings aligned cleanly with the 4 Stunt Ramps
export const AERIAL_HOOPS: { id: string; pos: [number, number, number]; rotY: number; color: string }[] = [
  { id: "hoop-1", pos: [24, 2.7, -55.8], rotY: 0, color: "#0ea5e9" },
  { id: "hoop-2", pos: [-24, 2.7, -55.8], rotY: 0, color: "#6366f1" },
  { id: "hoop-3", pos: [38.2, 2.7, 24], rotY: Math.PI / 2, color: "#10b981" },
  { id: "hoop-4", pos: [-24, 2.7, 57.5], rotY: 0, color: "#f59e0b" },
];

export const GOAL_BOX = {
  xMin: -90.0,
  xMax: -87.0,
  zCenter: 42.0,
  zHalf: 2.7,
};

export const ACTIVITY_COLLIDERS: ActivityCollider[] = [
  { pos: [74.0, 2.2, -56.0], halfExtents: [4.6, 2.2, 3.4] },
  { pos: [-54.0, 2.2, 74.0], halfExtents: [4.2, 2.2, 3.2] },
  { pos: [-35.0, 0.5, -54.0], halfExtents: [0.9, 0.5, 0.9] },
  { pos: [-87.5, 1.3, 39.4], halfExtents: [0.22, 1.3, 0.22] },
  { pos: [-87.5, 1.3, 44.6], halfExtents: [0.22, 1.3, 0.22] },
  { pos: [-89.0, 1.3, 42.0], halfExtents: [0.22, 1.3, 2.8] },
  { pos: [-18.0, 1.4, 17.0], halfExtents: [2.1, 1.4, 0.4] },
  { pos: [18.0, 1.5, -18.0], halfExtents: [1.1, 1.5, 1.1] }, // AI System Core Pedestal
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
      <group position={[18.0, 0, -18.0]}>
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

function createBowlingScoreboardTexture(pinsDown: number, strikes: number, bestPins: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#080d1a";
  ctx.fillRect(0, 0, 768, 256);
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 752, 240);

  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(8, 8, 752, 62);
  ctx.fillStyle = "#020617";
  ctx.font = "900 30px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText("10-PIN BOWLING • LIVE SCOREBOARD", 384, 50);

  ctx.fillStyle = "#fde047";
  ctx.font = "900 68px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${pinsDown} / 10`, 165, 168);
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`${strikes}`, 435, 168);
  ctx.fillStyle = "#4ade80";
  ctx.fillText(`${bestPins}`, 635, 168);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("PINS DOWN", 165, 218);
  ctx.fillText("STRIKES", 435, 218);
  ctx.fillText("BEST", 635, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function WorldActivities({
  isNight,
  raceActive,
  currentCheckpoint,
  explodeFlash = false,
  goalsScored = 0,
  corePings = 0,
  pinsDown = 0,
  bestPinsDown = 0,
  strikesCount = 0,
}: {
  isNight: boolean;
  raceActive: boolean;
  currentCheckpoint: number;
  explodeFlash?: boolean;
  goalsScored?: number;
  corePings?: number;
  pinsDown?: number;
  bestPinsDown?: number;
  strikesCount?: number;
}) {
  const bowlingScoreTex = useMemo(
    () => createBowlingScoreboardTexture(pinsDown, strikesCount, bestPinsDown),
    [pinsDown, strikesCount, bestPinsDown]
  );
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
      labLabel: createGroundLabelTexture("CODING & QUIZ", "#06b6d4"),
      whisperLabel: createGroundLabelTexture("WHISPER CAMP", "#f97316"),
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

      {/* 1. NE COMPUTER LAB [74, 0, -56] — Upgraded Architectural Detail */}
      <group position={[74, 0, -56]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 0.4, 8.0]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.78} />
        </mesh>
        <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.2, 3.9, 6.8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.52} />
        </mesh>
        {/* Recessed Cyan/Indigo Framed Curtain Windows + Interior Glow */}
        {[-2.1, 2.1].map((wx, i) => (
          <group key={i} position={[wx, 2.35, 3.42]}>
            <mesh>
              <boxGeometry args={[3.5, 2.2, 0.16]} />
              <meshStandardMaterial color="#334155" metalness={0.7} />
            </mesh>
            <mesh position={[0, 0, 0.09]}>
              <boxGeometry args={[3.15, 1.85, 0.04]} />
              <meshStandardMaterial
                color={i === 0 ? "#06b6d4" : "#6366f1"}
                emissive={i === 0 ? "#06b6d4" : "#6366f1"}
                emissiveIntensity={isNight ? 1.15 : 0.45}
              />
            </mesh>
            <mesh position={[0, 0, 0.12]}>
              <boxGeometry args={[0.08, 1.85, 0.04]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
          </group>
        ))}
        {/* Vertical Server Fins on East Side + AC Rooftop Units */}
        {[-1.8, -0.6, 0.6, 1.8].map((sz, i) => (
          <mesh key={i} position={[4.66, 2.25, sz]}>
            <boxGeometry args={[0.14, 3.0, 0.36]} />
            <meshStandardMaterial color="#22d3ee" emissive="#0ea5e9" emissiveIntensity={isNight ? 1.0 : 0.35} />
          </mesh>
        ))}
        <mesh position={[2.4, 4.75, -1.6]} castShadow>
          <boxGeometry args={[2.0, 0.7, 1.6]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.45} />
        </mesh>
        <mesh position={[-2.6, 4.7, -1.2]} castShadow>
          <boxGeometry args={[2.4, 0.12, 1.8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.75} roughness={0.22} />
        </mesh>
        <mesh position={[0, 4.32, 0]} castShadow>
          <boxGeometry args={[9.9, 0.36, 7.5]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 5.45, 3.05]} castShadow>
          <boxGeometry args={[6.2, 1.65, 0.3]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 5.45, 3.22]}>
          <planeGeometry args={[5.9, 1.45]} />
          <meshStandardMaterial
            map={textures.labSign}
            emissive="#ffffff"
            emissiveMap={textures.labSign}
            emissiveIntensity={isNight ? 0.85 : 0.35}
          />
        </mesh>
      </group>
      <group position={[66, 0.03, -49]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.0, 3.5, 36]} />
          <meshBasicMaterial color="#06b6d4" transparent opacity={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 4]} position={[0, 0.008, 0]}>
          <planeGeometry args={[4.4, 1.1]} />
          <meshBasicMaterial map={textures.labLabel} transparent />
        </mesh>
      </group>

      {/* 2. NW LAKESIDE BONFIRE & WHISPER CAMP [-35, 0, -54] (Water rendered by WorldWater.tsx!) */}
      <AnimatedBonfire position={[-35, 0, -54]} />
      {[
        [-32.2, -56.2],
        [-38.2, -51.6],
        [-37.5, -57.0],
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
      <group position={[-31, 0.03, -49]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.8, 3.3, 36]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]} position={[0, 0.006, 0]}>
          <planeGeometry args={[4.4, 1.1]} />
          <meshBasicMaterial map={textures.whisperLabel} transparent />
        </mesh>
      </group>

      {/* 3. SW CHILL VILLA [-54, 0, 74] — Reworked Detailed Architectural House! */}
      <group position={[-54, 0, 74]}>
        {/* Raised Stone Foundation & Wrap-Around Timber Porch + Steps */}
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.4, 0.36, 7.4]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.42, -3.7]} castShadow receiveShadow>
          <boxGeometry args={[8.8, 0.22, 2.2]} />
          <meshStandardMaterial color="#92400e" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.18, -5.0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.24, 0.7]} />
          <meshStandardMaterial color="#78716c" roughness={0.85} />
        </mesh>
        {/* Main Stucco Walls + Corner Timber Quoins */}
        <mesh position={[0, 2.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[8.2, 3.6, 6.2]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.78} />
        </mesh>
        {[[-4.1, -3.1], [4.1, -3.1], [-4.1, 3.1], [4.1, 3.1]].map(([cx, cz], i) => (
          <mesh key={i} position={[cx, 2.15, cz]} castShadow>
            <boxGeometry args={[0.38, 3.65, 0.38]} />
            <meshStandardMaterial color="#78350f" roughness={0.82} />
          </mesh>
        ))}
        {/* Porch Roof Columns + Sloped Entry Awning */}
        {[-3.4, -1.5, 1.5, 3.4].map((px, i) => (
          <mesh key={`pcol-${i}`} position={[px, 1.7, -4.5]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 2.5, 8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 3.0, -3.9]} rotation={[0.24, 0, 0]} castShadow>
          <boxGeometry args={[8.8, 0.18, 2.2]} />
          <meshStandardMaterial color="#991b1b" roughness={0.72} />
        </mesh>
        {/* Paneled Front Door w/ Brass Handle & Warm Porch Lanterns */}
        <mesh position={[0, 1.45, -3.14]}>
          <boxGeometry args={[1.3, 2.25, 0.12]} />
          <meshStandardMaterial color="#451a03" roughness={0.7} />
        </mesh>
        <mesh position={[0.42, 1.4, -3.22]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
        </mesh>
        {[-0.95, 0.95].map((lx, i) => (
          <mesh key={`lan-${i}`} position={[lx, 2.0, -3.24]}>
            <boxGeometry args={[0.22, 0.34, 0.22]} />
            <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 2.0 : 0.7} />
          </mesh>
        ))}
        {/* Framed Mullion Windows w/ Window Sills on Front & Sides */}
        {[-2.45, 2.45].map((wx, i) => (
          <group key={`win-${i}`} position={[wx, 2.1, -3.14]}>
            <mesh>
              <boxGeometry args={[1.85, 1.38, 0.14]} />
              <meshStandardMaterial color="#475569" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, -0.08]}>
              <boxGeometry args={[1.55, 1.12, 0.04]} />
              <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={isNight ? 1.2 : 0.35} />
            </mesh>
            <mesh position={[0, -0.74, -0.14]}>
              <boxGeometry args={[2.0, 0.14, 0.26]} />
              <meshStandardMaterial color="#78716c" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0, -0.11]}>
              <boxGeometry args={[0.07, 1.12, 0.04]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 0, -0.11]}>
              <boxGeometry args={[1.55, 0.07, 0.04]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
          </group>
        ))}
        {/* Terracotta Pitched Roof + Fascia Trim + Brick Chimney */}
        <mesh position={[0, 4.95, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[6.6, 2.35, 4]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.78} />
        </mesh>
        <mesh position={[0, 3.88, 0]} castShadow>
          <boxGeometry args={[9.0, 0.22, 7.0]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.65} />
        </mesh>
        <mesh position={[2.2, 5.4, 1.5]} castShadow>
          <boxGeometry args={[0.85, 2.2, 0.85]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.9} />
        </mesh>
        <mesh position={[2.2, 6.55, 1.5]}>
          <boxGeometry args={[1.05, 0.22, 1.05]} />
          <meshStandardMaterial color="#44403c" roughness={0.85} />
        </mesh>
        {/* Front Villa Sign */}
        <mesh position={[0, 6.1, -2.7]} rotation={[0, Math.PI, 0]} castShadow>
          <boxGeometry args={[5.8, 1.5, 0.28]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 6.1, -2.86]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[5.5, 1.3]} />
          <meshStandardMaterial
            map={textures.villaSign}
            emissive="#ffffff"
            emissiveMap={textures.villaSign}
            emissiveIntensity={isNight ? 0.85 : 0.35}
          />
        </mesh>
      </group>
      <group position={[-46, 0.03, 67]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.6, 3.1, 36]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.85} />
        </mesh>
      </group>

      {/* 3A. SW MINI FOOTBALL PITCH & GOALPOST [-78, 0, 42] */}
      <group position={[-78, 0.015, 42]}>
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
      <group position={[-87.5, 0, 42]}>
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

      {/* 3B. NE EXTENDED 22m 10-PIN BOWLING ALLEY [46, 0, -62] + LIVE SCOREBOARD */}
      <group position={[46, 0.018, -62]}>
        {/* Extended Polished Maple Hardwood Lane Platform (22m length: z -51..-73) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[6.2, 22.0]} />
          <meshStandardMaterial color="#d97706" roughness={0.32} metalness={0.08} />
        </mesh>
        {/* Side Gutters & Foul Line */}
        {[-3.28, 3.28].map((gx, i) => (
          <mesh key={i} position={[gx, 0.06, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.42, 0.14, 22.0]} />
            <meshStandardMaterial color="#1e293b" roughness={0.55} />
          </mesh>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 5.0]}>
          <planeGeometry args={[6.2, 0.28]} />
          <meshBasicMaterial color="#ef4444" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 8.2]}>
          <planeGeometry args={[5.2, 1.3]} />
          <meshBasicMaterial map={textures.bowlingLabel} transparent />
        </mesh>
        {/* Live Digital Overhead Scoreboard Gantry behind pins */}
        <group position={[0, 0, -11.4]}>
          <mesh position={[-2.9, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 4.4, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[2.9, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 4.4, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[0, 3.8, 0]} castShadow>
            <boxGeometry args={[6.8, 2.3, 0.34]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} />
          </mesh>
          <mesh position={[0, 3.8, 0.19]}>
            <planeGeometry args={[6.4, 2.1]} />
            <meshStandardMaterial
              map={bowlingScoreTex}
              emissive="#ffffff"
              emissiveMap={bowlingScoreTex}
              emissiveIntensity={isNight ? 0.92 : 0.4}
            />
          </mesh>
        </group>
      </group>
      <group position={[41, 0.03, -55]}>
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
      <group position={[64, 0.04, 40]}>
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
      <group position={[64, 0.04, 48]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[1.8, 2.0, 0.14, 24]} />
          <meshStandardMaterial color="#0284c7" emissive="#0ea5e9" emissiveIntensity={0.4} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
          <planeGeometry args={[3.4, 0.85]} />
          <meshBasicMaterial map={textures.rebuildPad} transparent />
        </mesh>
      </group>

      {/* 3D. BEHIND THE BUILD STACK MONOLITH [-18, 0, 17] */}
      <group position={[-18, 0, 17]} rotation={[0, 0.72, 0]}>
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
