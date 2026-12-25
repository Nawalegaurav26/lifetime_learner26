"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

const CAR_SCALE = 1.45;

export const CAR_COLORS = [
  { id: "crimson", label: "Techfest Crimson", hex: "#ef4444" },
  { id: "cyan", label: "Gaurav Cyber Blue", hex: "#0ea5e9" },
  { id: "gold", label: "Pune Terracotta Gold", hex: "#f59e0b" },
  { id: "emerald", label: "UBA Nitro Emerald", hex: "#10b981" },
  { id: "violet", label: "CertiOwn Indigo", hex: "#8b5cf6" },
  { id: "stealth", label: "Stealth GNR_026", hex: "#334155" },
] as const;

function createLicensePlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 256, 64);

  // Left IND blue band
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(0, 0, 26, 64);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px monospace";
  ctx.textAlign = "center";
  ctx.fillText("IND", 13, 46);

  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = "#0f172a";
  ctx.font = "900 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("MH12 GNR", 142, 42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export type CarColorId = (typeof CAR_COLORS)[number]["id"];

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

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
  {
    isBraking: boolean;
    isReversing?: boolean;
    isBoosting: boolean;
    isNight: boolean;
    paintHex: string;
    steerAngle?: number;
  }
>(function SportsCarChassis(
  { isBraking, isReversing = false, isBoosting, isNight, paintHex, steerAngle = 0 },
  ref
) {
  const { nodes } = useGLTF("/models/car.glb");
  const [baseImage, setBaseImage] = useState<HTMLImageElement | null>(null);
  const antennaRef = useRef<THREE.Group>(null);
  const antennaPitchRef = useRef(0);
  const antennaRollRef = useRef(0);

  useFrame((state, delta) => {
    if (!antennaRef.current) return;
    const dt = Math.min(delta, 0.05);
    const targetPitch = isBoosting ? 0.36 : isBraking ? -0.26 : 0.08;
    const targetRoll = -steerAngle * 0.45 + Math.sin(state.clock.elapsedTime * 5) * 0.03;
    antennaPitchRef.current += (targetPitch - antennaPitchRef.current) * Math.min(1, dt * 10);
    antennaRollRef.current += (targetRoll - antennaRollRef.current) * Math.min(1, dt * 10);
    antennaRef.current.rotation.x = antennaPitchRef.current;
    antennaRef.current.rotation.z = antennaRollRef.current;
  });

  // Load colormap.png once for pixel-accurate paint swatch customization
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = "/models/Textures/colormap.png";
    img.onload = () => setBaseImage(img);
  }, []);

  const customMaterial = useMemo(() => {
    if (!baseImage) return null;
    const canvas = document.createElement("canvas");
    canvas.width = baseImage.width || 512;
    canvas.height = baseImage.height || 512;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(baseImage, 0, 0, canvas.width, canvas.height);

    // UV cell (6, 1) in 8x4 colormap grid controls the body & spoiler paint
    const cellW = canvas.width / 8;
    const cellH = canvas.height / 4;
    const grad = ctx.createLinearGradient(cellW * 6, 0, cellW * 7, 0);
    grad.addColorStop(0, shadeHex(paintHex, 0.88));
    grad.addColorStop(0.5, paintHex);
    grad.addColorStop(1, shadeHex(paintHex, 1.12));
    ctx.fillStyle = grad;
    ctx.fillRect(cellW * 6, cellH * 1, cellW, cellH);

    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    return new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
  }, [baseImage, paintHex]);

  const plateTex = useMemo(() => createLicensePlateTexture(), []);
  const headlightPoolTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, "rgba(254, 243, 199, 0.42)");
    grad.addColorStop(0.5, "rgba(254, 240, 138, 0.14)");
    grad.addColorStop(1, "rgba(254, 240, 138, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const bodyClone = useMemo(() => {
    const cloned = nodes["body"].clone();
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (customMaterial) {
          (obj as THREE.Mesh).material = customMaterial;
        }
      }
    });
    return cloned;
  }, [nodes, customMaterial]);

  return (
    <group ref={ref}>
      {/* CC0 Sports Car GLB Body + Spoiler with Live Custom Paint */}
      <primitive
        object={bodyClone}
        position={[0, -0.56, 0.03]}
        rotation={[0, Math.PI, 0]}
        scale={[CAR_SCALE, CAR_SCALE, CAR_SCALE]}
      />

      {/* Personalized Pune MH12 GNR Rear License Plate & Hood Emblem */}
      <mesh position={[0, 0.08, 1.88]}>
        <planeGeometry args={[0.72, 0.18]} />
        <meshStandardMaterial map={plateTex} roughness={0.35} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.34, -1.58]} rotation={[-0.22, 0, 0]}>
        <boxGeometry args={[0.18, 0.03, 0.12]} />
        <meshStandardMaterial color="#facc15" metalness={0.8} roughness={0.2} />
      </mesh>

      {/* Ground Contact Shadow under Chassis */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.44, 0]}>
        <planeGeometry args={[2.1, 3.8]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.32} depthWrite={false} />
      </mesh>

      {/* Spring-Whip Carbon Antenna + Cyan Roof Beacon (VisualVehicle inspired) */}
      <group ref={antennaRef} position={[0.48, 0.46, 1.38]}>
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[0.014, 0.028, 0.92, 6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.94, 0]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshBasicMaterial color={isBoosting ? "#facc15" : "#22d3ee"} />
        </mesh>
      </group>

      {/* Dynamic Brake & White Reverse Lights */}
      {[-0.64, 0.64].map((x, idx) => (
        <mesh key={idx} position={[x, 0.24, 1.85]}>
          <boxGeometry args={[0.38, 0.1, 0.05]} />
          <meshBasicMaterial color={isBraking ? "#ff1e42" : "#7f1d1d"} />
        </mesh>
      ))}
      {[-0.36, 0.36].map((x, idx) => (
        <mesh key={`rev-${idx}`} position={[x, 0.24, 1.85]}>
          <boxGeometry args={[0.16, 0.09, 0.05]} />
          <meshBasicMaterial color={isReversing ? "#ffffff" : "#334155"} />
        </mesh>
      ))}

      {/* Night Headlights & Single Seamless Radial Glow Pool */}
      {isNight && (
        <>
          <pointLight
            position={[0, 0.55, -3.5]}
            intensity={14}
            distance={26}
            color="#fef3c7"
          />
          <mesh position={[0, 0.03, -4.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[5.4, 7.6]} />
            <meshBasicMaterial map={headlightPoolTex} transparent depthWrite={false} />
          </mesh>
        </>
      )}

      {/* Dual-Layer Boost Plasma Flames & Nitro Halo */}
      {isBoosting && (
        <>
          {[-0.42, 0.42].map((x, idx) => (
            <group key={`flame-${idx}`} position={[x, -0.15, 2.08]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.16, 0.92, 12]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
              </mesh>
              <mesh position={[0, 0, -0.08]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.08, 0.56, 10]} />
                <meshBasicMaterial color="#fef08a" transparent opacity={0.95} />
              </mesh>
            </group>
          ))}
          <pointLight position={[0, 0.1, 2.5]} intensity={14} distance={10} color="#38bdf8" />
        </>
      )}
    </group>
  );
});

useGLTF.preload("/models/car.glb");
