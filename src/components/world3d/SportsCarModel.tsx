"use client";

import React, { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

const CAR_SCALE = 1.45;

export const WheelMesh = React.forwardRef<
  THREE.Group,
  { side: "left" | "right" }
>(function WheelMesh({ side }, ref) {
  const { nodes } = useGLTF("/models/car.glb");

  const wheelClone = useMemo(() => {
    const source = side === "left" ? nodes["wheel-front-left"] : nodes["wheel-front-right"];
    const cloned = source.clone();
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return cloned;
  }, [nodes, side]);

  // Keep original GLB hub orientation so outer alloy face points outward when rotated 180deg
  return (
    <group ref={ref}>
      <primitive
        object={wheelClone}
        position={[0, 0, 0]}
        rotation={[0, Math.PI, 0]}
        scale={[CAR_SCALE, CAR_SCALE, CAR_SCALE]}
      />
    </group>
  );
});

export const SportsCarChassis = React.forwardRef<
  THREE.Group,
  { isBraking: boolean; isBoosting: boolean; isNight: boolean }
>(function SportsCarChassis({ isBraking, isBoosting, isNight }, ref) {
  const { nodes } = useGLTF("/models/car.glb");

  const bodyClone = useMemo(() => {
    const cloned = nodes["body"].clone();
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return cloned;
  }, [nodes]);

  return (
    <group ref={ref}>
      {/* Downloaded CC0 Sports Car GLB Body + Spoiler (rotated so +Z faces -Z forward) */}
      <primitive
        object={bodyClone}
        position={[0, -0.56, 0.03]}
        rotation={[0, Math.PI, 0]}
        scale={[CAR_SCALE, CAR_SCALE, CAR_SCALE]}
      />

      {/* Dynamic Brake Lights */}
      {[-0.64, 0.64].map((x, idx) => (
        <mesh key={idx} position={[x, 0.24, 1.85]}>
          <boxGeometry args={[0.38, 0.1, 0.05]} />
          <meshBasicMaterial color={isBraking ? "#ff1e42" : "#7f1d1d"} />
        </mesh>
      ))}

      {/* Night Headlights */}
      {isNight && (
        <pointLight
          position={[0, 0.6, -3.2]}
          intensity={26}
          distance={30}
          color="#fef3c7"
        />
      )}

      {/* Boost Exhaust Flames */}
      {isBoosting && (
        <>
          <mesh position={[-0.42, -0.15, 2.05]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.13, 0.75, 10]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
          </mesh>
          <mesh position={[0.42, -0.15, 2.05]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.13, 0.75, 10]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.9} />
          </mesh>
        </>
      )}
    </group>
  );
});

useGLTF.preload("/models/car.glb");
