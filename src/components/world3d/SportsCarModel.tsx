"use client";

import React from "react";
import * as THREE from "three";

export const WheelMesh = React.forwardRef<THREE.Group>(function WheelMesh(_, ref) {
  return (
    <group ref={ref}>
      {/* Tire Tread */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.34, 24]} />
        <meshStandardMaterial color="#111827" roughness={0.85} metalness={0.1} />
      </mesh>
      {/* Outer Alloy Rim */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.27, 0.27, 0.355, 18]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.88} />
      </mesh>
      {/* Center Hub Cap */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, 0.37, 12]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.4} metalness={0.7} />
      </mesh>
      {/* 5-Spoke Alloy Accent */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          rotation={[(i * Math.PI) / 2.5, 0, 0]}
          position={[0, 0, 0]}
        >
          <boxGeometry args={[0.36, 0.48, 0.045]} />
          <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
});

export const SportsCarChassis = React.forwardRef<
  THREE.Group,
  { isBraking: boolean; isBoosting: boolean; isNight: boolean }
>(function SportsCarChassis({ isBraking, isBoosting, isNight }, ref) {
  const carPaint = "#0ea5e9"; // Vibrant metallic sky-blue
  const trimDark = "#0f172a";

  return (
    <group ref={ref}>
      {/* Main Lower Floor & Side Skirts */}
      <mesh position={[0, -0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.22, 3.8]} />
        <meshStandardMaterial color={trimDark} roughness={0.5} metalness={0.6} />
      </mesh>

      {/* Main Sculpted Body Shell (Front = -Z, Rear = +Z) */}
      <mesh position={[0, 0.16, 0.05]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.42, 3.65]} />
        <meshPhysicalMaterial
          color={carPaint}
          metalness={0.65}
          roughness={0.18}
          clearcoat={1.0}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Sloped Front Hood */}
      <mesh position={[0, 0.28, -1.15]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[1.76, 0.2, 1.35]} />
        <meshPhysicalMaterial
          color={carPaint}
          metalness={0.65}
          roughness={0.18}
          clearcoat={1.0}
          clearcoatRoughness={0.1}
        />
      </mesh>

      {/* Carbon Hood Vent */}
      <mesh position={[0, 0.37, -1.05]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[0.7, 0.06, 0.55]} />
        <meshStandardMaterial color="#090d16" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* Front Aerodynamic Splitter */}
      <mesh position={[0, -0.15, -1.86]} castShadow>
        <boxGeometry args={[1.98, 0.08, 0.36]} />
        <meshStandardMaterial color="#090d16" roughness={0.35} metalness={0.7} />
      </mesh>

      {/* Tinted Aerodynamic Glass Cabin */}
      <mesh position={[0, 0.56, 0.22]} castShadow>
        <boxGeometry args={[1.48, 0.42, 1.65]} />
        <meshPhysicalMaterial
          color="#020617"
          metalness={0.2}
          roughness={0.05}
          clearcoat={1.0}
          transparent
          opacity={0.92}
        />
      </mesh>

      {/* Roof Panel */}
      <mesh position={[0, 0.78, 0.32]} castShadow>
        <boxGeometry args={[1.38, 0.06, 1.15]} />
        <meshPhysicalMaterial
          color={carPaint}
          metalness={0.65}
          roughness={0.18}
          clearcoat={1.0}
        />
      </mesh>

      {/* Windshield Rake */}
      <mesh position={[0, 0.55, -0.62]} rotation={[0.65, 0, 0]}>
        <boxGeometry args={[1.42, 0.06, 0.72]} />
        <meshPhysicalMaterial color="#020617" roughness={0.05} metalness={0.3} clearcoat={1.0} />
      </mesh>

      {/* Side Mirrors */}
      {[-0.98, 0.98].map((x, idx) => (
        <mesh key={idx} position={[x, 0.44, -0.45]} castShadow>
          <boxGeometry args={[0.22, 0.11, 0.16]} />
          <meshPhysicalMaterial color={carPaint} metalness={0.6} roughness={0.2} clearcoat={1} />
        </mesh>
      ))}

      {/* Wheel Arch Flares */}
      {[
        [-0.96, 0.05, -1.22],
        [0.96, 0.05, -1.22],
        [-0.96, 0.05, 1.22],
        [0.96, 0.05, 1.22],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos as [number, number, number]}>
          <boxGeometry args={[0.16, 0.32, 0.98]} />
          <meshStandardMaterial color={trimDark} roughness={0.4} metalness={0.5} />
        </mesh>
      ))}

      {/* Rear Wing / Spoiler */}
      <mesh position={[-0.55, 0.62, 1.62]} castShadow>
        <boxGeometry args={[0.08, 0.45, 0.18]} />
        <meshStandardMaterial color={trimDark} metalness={0.7} />
      </mesh>
      <mesh position={[0.55, 0.62, 1.62]} castShadow>
        <boxGeometry args={[0.08, 0.45, 0.18]} />
        <meshStandardMaterial color={trimDark} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.85, 1.66]} rotation={[-0.1, 0, 0]} castShadow>
        <boxGeometry args={[1.82, 0.07, 0.34]} />
        <meshStandardMaterial color="#090d16" metalness={0.6} roughness={0.25} />
      </mesh>

      {/* Rear Diffuser & Dual Chrome Exhausts */}
      <mesh position={[0, -0.1, 1.86]}>
        <boxGeometry args={[1.7, 0.16, 0.18]} />
        <meshStandardMaterial color="#090d16" roughness={0.5} metalness={0.6} />
      </mesh>
      {[-0.52, 0.52].map((x, idx) => (
        <mesh key={idx} position={[x, -0.12, 1.94]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.22, 14]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
        </mesh>
      ))}

      {/* Front LED Headlights */}
      {[-0.65, 0.65].map((x, idx) => (
        <mesh key={idx} position={[x, 0.18, -1.84]}>
          <boxGeometry args={[0.42, 0.1, 0.06]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
      ))}
      {isNight && (
        <pointLight
          position={[0, 0.65, -3.4]}
          intensity={24}
          distance={26}
          color="#e0f2fe"
        />
      )}

      {/* Rear LED Tail Lights & Dynamic Brake Lights */}
      {[-0.64, 0.64].map((x, idx) => (
        <mesh key={idx} position={[x, 0.24, 1.88]}>
          <boxGeometry args={[0.46, 0.11, 0.05]} />
          <meshBasicMaterial color={isBraking ? "#ff1e42" : "#7f1d1d"} />
        </mesh>
      ))}
      <mesh position={[0, 0.24, 1.88]}>
        <boxGeometry args={[0.8, 0.04, 0.05]} />
        <meshBasicMaterial color={isBraking ? "#ff1e42" : "#450a0a"} />
      </mesh>

      {/* Boost Exhaust Flame */}
      {isBoosting && (
        <>
          <mesh position={[-0.52, -0.12, 2.25]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.14, 0.75, 10]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0.52, -0.12, 2.25]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.14, 0.75, 10]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
          </mesh>
        </>
      )}
    </group>
  );
});
