"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { type WorldThemeConfig } from "./worldThemes";

export interface LandmarkColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

export const LANDMARK_COLLIDERS: LandmarkColliderSpec[] = [
  { pos: [-132, 8.0, -132], halfExtents: [4.0, 8.0, 4.0] },  // NW Coastal Lighthouse
  { pos: [128, 7.0, -124], halfExtents: [2.2, 7.0, 2.2] },   // NE Eco Wind Turbine 1
  { pos: [140, 7.0, -136], halfExtents: [2.2, 7.0, 2.2] },   // NE Eco Wind Turbine 2
  { pos: [-134.4, 3.8, 134.4], halfExtents: [0.65, 3.8, 0.65] }, // SW Sakura Torii left pillar (drive-through!)
  { pos: [-129.6, 3.8, 129.6], halfExtents: [0.65, 3.8, 0.65] }, // SW Sakura Torii right pillar
  { pos: [132, 4.5, 132], halfExtents: [4.2, 4.5, 4.2] },    // SE Observation Tower
];

function Lighthouse({ pos, isNight }: { pos: [number, number, number]; isNight: boolean }) {
  const beamRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (beamRef.current) {
      beamRef.current.rotation.y += delta * 0.72;
    }
  });

  return (
    <group position={pos}>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.6, 5.8, 2.0, 10]} />
        <meshStandardMaterial color="#64748b" roughness={0.92} />
      </mesh>
      <mesh position={[0, 4.5, 0]} castShadow>
        <cylinderGeometry args={[2.8, 3.6, 5.2, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh position={[0, 9.0, 0]} castShadow>
        <cylinderGeometry args={[2.3, 2.8, 4.0, 16]} />
        <meshStandardMaterial color="#dc2626" roughness={0.55} />
      </mesh>
      <mesh position={[0, 13.0, 0]} castShadow>
        <cylinderGeometry args={[1.9, 2.3, 4.0, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh position={[0, 15.5, 0]}>
        <cylinderGeometry args={[2.5, 2.5, 0.5, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} />
      </mesh>
      <mesh position={[0, 16.9, 0]}>
        <cylinderGeometry args={[1.6, 1.6, 2.2, 16]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#facc15"
          emissiveIntensity={isNight ? 2.2 : 1.0}
        />
      </mesh>
      <mesh position={[0, 18.8, 0]} castShadow>
        <coneGeometry args={[2.1, 2.0, 16]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.5} />
      </mesh>
      <group ref={beamRef} position={[0, 16.9, 0]}>
        <mesh position={[0, 0, 13]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[4.5, 26, 16, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={isNight ? 0.22 : 0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0, -13]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[4.5, 26, 16, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={isNight ? 0.22 : 0.08}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

function WindTurbine({ pos, speed = 1.15 }: { pos: [number, number, number]; speed?: number }) {
  const rotorRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (rotorRef.current) {
      rotorRef.current.rotation.z -= delta * speed;
    }
  });

  return (
    <group position={pos} rotation={[0, -Math.PI / 4, 0]}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.0, 2.4, 1.0, 12]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>
      <mesh position={[0, 10.5, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.95, 20.0, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[0, 20.4, 0.55]} castShadow>
        <boxGeometry args={[1.3, 1.2, 2.6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} />
      </mesh>
      <group ref={rotorRef} position={[0, 20.4, 1.9]}>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
          <group key={idx} rotation={[0, 0, ang]}>
            <mesh position={[0, 4.4, 0]} castShadow>
              <boxGeometry args={[0.55, 8.8, 0.16]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.25} />
            </mesh>
          </group>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.55, 1.2, 12]} />
          <meshStandardMaterial color="#0ea5e9" metalness={0.4} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

function SakuraShrine({ pos, isNight }: { pos: [number, number, number]; isNight: boolean }) {
  return (
    <group position={pos} rotation={[0, Math.PI / 4, 0]}>
      {/* Stone Courtyard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
        <circleGeometry args={[12.5, 24]} />
        <meshStandardMaterial color={isNight ? "#334155" : "#d6d3d1"} roughness={0.9} />
      </mesh>
      {/* Crimson Torii Gate */}
      <mesh position={[-3.4, 3.8, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.48, 7.6, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} />
      </mesh>
      <mesh position={[3.4, 3.8, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.48, 7.6, 12]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} />
      </mesh>
      <mesh position={[0, 6.2, 0]} castShadow>
        <boxGeometry args={[8.8, 0.65, 0.65]} />
        <meshStandardMaterial color="#dc2626" roughness={0.45} />
      </mesh>
      <mesh position={[0, 7.6, 0]} castShadow>
        <boxGeometry args={[11.2, 0.85, 1.0]} />
        <meshStandardMaterial color="#991b1b" roughness={0.45} />
      </mesh>
      <mesh position={[0, 8.2, 0]} castShadow>
        <boxGeometry args={[11.8, 0.35, 1.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      {/* Warm Standing Stone Lanterns */}
      {[[-5.8, 3.2], [5.8, 3.2], [-5.8, -3.2], [5.8, -3.2]].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0, lz]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <boxGeometry args={[0.55, 1.3, 0.55]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[0.62, 0.5, 0.62]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#f59e0b"
              emissiveIntensity={isNight ? 1.8 : 0.6}
            />
          </mesh>
          <mesh position={[0, 2.0, 0]} castShadow>
            <coneGeometry args={[0.72, 0.6, 4]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ObservationTower({ pos, isNight }: { pos: [number, number, number]; isNight: boolean }) {
  return (
    <group position={pos}>
      {/* Steel Support Legs */}
      {[[-3.0, -3.0], [3.0, -3.0], [-3.0, 3.0], [3.0, 3.0]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 5.5, lz]} castShadow>
          <boxGeometry args={[0.65, 11.0, 0.65]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
        </mesh>
      ))}
      {/* Viewing Platform */}
      <mesh position={[0, 11.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[9.2, 0.7, 9.2]} />
        <meshStandardMaterial color="#b45309" roughness={0.75} />
      </mesh>
      {/* Safety Railing */}
      <mesh position={[0, 12.2, 4.3]}>
        <boxGeometry args={[9.2, 0.9, 0.2]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={isNight ? 0.6 : 0.15} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 12.2, -4.3]}>
        <boxGeometry args={[9.2, 0.9, 0.2]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={isNight ? 0.6 : 0.15} transparent opacity={0.75} />
      </mesh>
      {/* 4 Roof Support Columns anchoring black canopy onto viewing deck */}
      {[[-4.2, -4.2], [4.2, -4.2], [-4.2, 4.2], [4.2, 4.2]].map(([cx, cz], i) => (
        <mesh key={`rcol-${i}`} position={[cx, 13.2, cz]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 4.0, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {/* Rooftop Beacon Canopy */}
      <mesh position={[0, 15.2, 0]} castShadow>
        <boxGeometry args={[10.0, 0.45, 10.0]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} />
      </mesh>
      <mesh position={[0, 16.5, 0]}>
        <sphereGeometry args={[0.65, 14, 14]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={isNight ? 2.0 : 0.8} />
      </mesh>
    </group>
  );
}

export function WorldLandmarks({ theme }: { theme: WorldThemeConfig }) {
  return (
    <>
      <Lighthouse pos={[-132, 0, -132]} isNight={theme.isNight} />
      <WindTurbine pos={[128, 0, -124]} speed={1.1} />
      <WindTurbine pos={[140, 0, -136]} speed={0.88} />
      {/* Mini Solar Farm with steel stands positioned cleanly clear of Turbine 2 */}
      {[
        [114, -142], [122, -146], [130, -150],
      ].map(([sx, sz], i) => (
        <group key={`sol-${i}`} position={[sx, 0, sz]} rotation={[0, -Math.PI / 4, 0]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.24, 1.7, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.75, 0]} rotation={[0.45, 0, 0]} castShadow>
            <boxGeometry args={[4.4, 0.16, 2.7]} />
            <meshStandardMaterial color="#1e40af" metalness={0.7} roughness={0.22} />
          </mesh>
          <mesh position={[0, 1.85, 0.04]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[4.2, 0.04, 0.08]} />
            <meshBasicMaterial color="#93c5fd" />
          </mesh>
          <mesh position={[0, 1.85, 0.04]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[0.08, 0.04, 2.5]} />
            <meshBasicMaterial color="#93c5fd" />
          </mesh>
        </group>
      ))}
      <SakuraShrine pos={[-132, 0, 132]} isNight={theme.isNight} />
      <ObservationTower pos={[132, 0, 132]} isNight={theme.isNight} />
    </>
  );
}
