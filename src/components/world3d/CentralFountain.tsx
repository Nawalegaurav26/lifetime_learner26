"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const DROPLET_COUNT = 54;

/**
 * Multi-tiered Central Plaza Animated Water Fountain & Floating Golden Trophy Monument
 * Dead-center landmark at [0, 0, 0] (radius 4.0m, leaving wide drivable 13.5m plaza ring).
 */
export function CentralFountain({ isNight }: { isNight: boolean }) {
  const trophyRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const droplets = useMemo(
    () =>
      Array.from({ length: DROPLET_COUNT }, (_, i) => ({
        angle: (i / 18) * Math.PI * 2,
        phase: (i / DROPLET_COUNT) * Math.PI * 2,
        speed: 0.72 + (i % 3) * 0.16,
        radius: 0.9 + (i % 3) * 0.45,
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (trophyRef.current) {
      trophyRef.current.rotation.y += delta * 0.9;
      trophyRef.current.position.y = 3.55 + Math.sin(t * 2.2) * 0.16;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 1.1;
    }
    if (dropletsRef.current) {
      droplets.forEach((d, idx) => {
        const u = (t * d.speed + d.phase) % 1.0;
        const r = 0.25 + u * d.radius * 1.7;
        const y = 2.0 + Math.sin(u * Math.PI) * 1.65 - u * 1.25;
        dummy.position.set(Math.cos(d.angle) * r, Math.max(0.65, y), Math.sin(d.angle) * r);
        const s = 0.085 * (1 - Math.abs(u - 0.5) * 0.7);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        dropletsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Stepped Circular Stone Basin */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[4.2, 4.5, 0.4, 32]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.95, 4.05, 0.52, 32]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.78} />
      </mesh>
      {/* Basin Inner Water Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.76, 0]}>
        <circleGeometry args={[3.58, 32]} />
        <meshStandardMaterial
          color="#0ea5e9"
          emissive="#0284c7"
          emissiveIntensity={isNight ? 0.55 : 0.18}
          roughness={0.14}
          metalness={0.28}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* Glowing Underwater Fountain Rim Lights */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 2.5, 0.78, Math.sin(a) * 2.5]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshBasicMaterial color="#7dd3fc" />
          </mesh>
        );
      })}
      {/* Upper Carved Tier Pedestal */}
      <mesh position={[0, 1.35, 0]} castShadow>
        <cylinderGeometry args={[1.15, 1.55, 1.25, 20]} />
        <meshStandardMaterial color="#475569" roughness={0.65} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.98, 0]} castShadow>
        <cylinderGeometry args={[1.65, 1.15, 0.36, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
      </mesh>
      {/* Animated Water Jet Droplets */}
      <instancedMesh ref={dropletsRef} args={[undefined, undefined, DROPLET_COUNT]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.85} />
      </instancedMesh>

      {/* Levitating Golden Emblem & Rotating Cyan Halo Monument */}
      <group ref={trophyRef} position={[0, 3.55, 0]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.78, 0]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#f59e0b"
            emissiveIntensity={isNight ? 0.85 : 0.25}
            metalness={0.88}
            roughness={0.18}
          />
        </mesh>
        <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[1.18, 0.06, 10, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={isNight ? 1.4 : 0.55}
          />
        </mesh>
      </group>
    </group>
  );
}
