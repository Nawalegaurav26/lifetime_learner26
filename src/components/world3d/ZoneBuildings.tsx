"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { WORLD_ZONES, type WorldZone } from "./worldData";
import { createBannerTexture, createGroundLabelTexture } from "./signTextures";

export interface BuildingColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

interface ExhibitionSlabSpec {
  id: string;
  imageKey?: "certiown" | "sdetm" | "uba";
  pos: [number, number, number];
  rotY: number;
  eyebrow: string;
  title: string;
  lines: string[];
  footer: string;
  accent: string;
}

export interface SocialPadSpec {
  id: "github" | "linkedin" | "resume" | "email";
  label: string;
  pos: [number, number, number];
  color: string;
  href: string;
  external: boolean;
  subtitle: string;
}

export const SOCIAL_PADS: SocialPadSpec[] = [
  {
    id: "github",
    label: "GITHUB ↗",
    pos: [-14.0, 0.03, 68.0],
    color: "#6366f1",
    href: "https://github.com/Nawalegaurav26",
    external: true,
    subtitle: "github.com/Nawalegaurav26 — CertiOwn, SDETM, UBA & 3D World source",
  },
  {
    id: "linkedin",
    label: "LINKEDIN ↗",
    pos: [14.0, 0.03, 68.0],
    color: "#0ea5e9",
    href: "https://www.linkedin.com/in/nawalegaurav26/",
    external: true,
    subtitle: "Techfest IIT Bombay Rank 5, Pune Zonals SPOC & Google Student Ambassador",
  },
  {
    id: "resume",
    label: "RESUME PDF",
    pos: [18.0, 0.03, 76.0],
    color: "#10b981",
    href: "/Mr_Gaurav_Raju_Nawale.pdf",
    external: true,
    subtitle: "Download Gaurav Raju Nawale's latest CV (Mr_Gaurav_Raju_Nawale.pdf)",
  },
  {
    id: "email",
    label: "EMAIL / PING",
    pos: [14.0, 0.03, 56.0],
    color: "#f43f5e",
    href: "/contact",
    external: false,
    subtitle: "nawalegaurav26@gmail.com — ICEM Pune • Collaborations & Engineering Roles",
  },
];

const PROJECT_SLABS: ExhibitionSlabSpec[] = [
  {
    id: "proj-certiown",
    imageKey: "certiown",
    pos: [66.0, 0, -18.0],
    rotY: -0.6,
    eyebrow: "01 // SAAS PLATFORM",
    title: "CERTIOWN",
    lines: ["Flask • Celery • Redis • Docker", "Bulk PDF + Instant Verify"],
    footer: "CERTIOWN.GAURAVNAWALE.IN",
    accent: "#6366f1",
  },
  {
    id: "proj-sdetm",
    imageKey: "sdetm",
    pos: [66.0, 0, 18.0],
    rotY: -2.4,
    eyebrow: "02 // INTL CONF",
    title: "SDETM 2026",
    lines: ["Next.js • Structured SEO", "ICEM Pune Conference Portal"],
    footer: "SDETM.INDIRAICEM.AC.IN",
    accent: "#38bdf8",
  },
  {
    id: "proj-uba",
    imageKey: "uba",
    pos: [76.0, 0, 23.0],
    rotY: -Math.PI / 2,
    eyebrow: "03 // GOVT INITIATIVE",
    title: "UBA ICEM",
    lines: ["IIT Bombay Aligned Cell", "Village Outreach Portal"],
    footer: "PRODUCTION LIVE",
    accent: "#10b981",
  },
];

const CAREER_SLABS: ExhibitionSlabSpec[] = [
  {
    id: "car-iitb",
    pos: [-66.0, 0, -18.0],
    rotY: 0.65,
    eyebrow: "MAY–DEC 2026 // CA-052915150550",
    title: "IITB TECHFEST #5",
    lines: ["5,955 Pts • RoboReach Judge", "Pune Zonals SPOC & ICEM MoU"],
    footer: "ALL-INDIA TOP 5 CA",
    accent: "#10b981",
  },
  {
    id: "car-gemini",
    pos: [-66.0, 0, 18.0],
    rotY: 2.35,
    eyebrow: "TEAM GEMINI // GID 7979",
    title: "GOOGLE GSA",
    lines: ["Campus AI Workflows", "Developer Community Lead"],
    footer: "MAHARASHTRA • HYBRID",
    accent: "#f59e0b",
  },
  {
    id: "car-council",
    pos: [-76.0, 0, -23.0],
    rotY: Math.PI / 2,
    eyebrow: "AY 2025–26 // SR. NO 17",
    title: "TECH SECRETARY",
    lines: ["ICEM Student Council", "TechFest Head & SDC Audit"],
    footer: "SAVITRIBAI PHULE PUNE UNIV",
    accent: "#22d3ee",
  },
];

export const BUILDING_COLLIDERS: BuildingColliderSpec[] = [
  { pos: [0, 2.4, -82.5], halfExtents: [6.2, 2.4, 3.6] },
  { pos: [82.5, 2.6, 0], halfExtents: [3.6, 2.6, 6.4] },
  { pos: [-82.5, 2.6, 0], halfExtents: [3.6, 2.6, 6.6] },
  { pos: [0, 2.6, 82.5], halfExtents: [5.8, 2.6, 3.5] },
  { pos: [-34, 2.1, 87.5], halfExtents: [4.2, 2.1, 2.6] },
  ...[...PROJECT_SLABS, ...CAREER_SLABS].map((s) => ({
    pos: [s.pos[0], 1.6, s.pos[2]] as [number, number, number],
    halfExtents: [1.6, 1.6, 1.6] as [number, number, number],
  })),
];

function ExhibitionMonolith({
  spec,
  tex,
  screenshotTex,
  isNight,
}: {
  spec: ExhibitionSlabSpec;
  tex: THREE.CanvasTexture;
  screenshotTex?: THREE.Texture;
  isNight: boolean;
}) {
  const showScreenshot = Boolean(screenshotTex);
  return (
    <group position={spec.pos} rotation={[0, spec.rotY, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.4, 1.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[4.2, 3.5, 0.34]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
      </mesh>
      {showScreenshot && screenshotTex ? (
        <>
          <mesh position={[0, 2.95, 0.19]}>
            <planeGeometry args={[3.8, 1.85]} />
            <meshBasicMaterial map={screenshotTex} />
          </mesh>
          <mesh position={[0, 2.95, -0.19]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[3.8, 1.85]} />
            <meshBasicMaterial map={screenshotTex} />
          </mesh>
          <mesh position={[0, 1.25, 0.19]}>
            <planeGeometry args={[3.8, 1.3]} />
            <meshStandardMaterial
              map={tex}
              emissive="#ffffff"
              emissiveMap={tex}
              emissiveIntensity={isNight ? 0.75 : 0.28}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 1.25, -0.19]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[3.8, 1.3]} />
            <meshStandardMaterial
              map={tex}
              emissive="#ffffff"
              emissiveMap={tex}
              emissiveIntensity={isNight ? 0.75 : 0.28}
              roughness={0.4}
            />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[0, 2.25, 0.19]}>
            <planeGeometry args={[3.85, 3.0]} />
            <meshStandardMaterial
              map={tex}
              emissive="#ffffff"
              emissiveMap={tex}
              emissiveIntensity={isNight ? 0.75 : 0.28}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 2.25, -0.19]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[3.85, 3.0]} />
            <meshStandardMaterial
              map={tex}
              emissive="#ffffff"
              emissiveMap={tex}
              emissiveIntensity={isNight ? 0.75 : 0.28}
              roughness={0.4}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

function createStudioBioTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, "#050d1e");
  grad.addColorStop(1, "#0b1e3b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 488);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "900 30px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("SYSTEM ARCHITECT • FOUNDER • LIFETIME LEARNER", 48, 72);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 62px system-ui, -apple-system, sans-serif";
  ctx.fillText("GAURAV RAJU NAWALE", 48, 152);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "600 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  const rows = [
    "• B.E. Computer Engineering — ICEM, Pune (SPPU)",
    "• Founder: CertiOwn SaaS (Flask • Celery • Redis • Docker)",
    "• Techfest, IIT Bombay — All-India CA Rank #5 (5,955 Pts)",
    "• Pune Zonals SPOC & IITB × ICEM MoU Coordinator",
    "• Google Student Ambassador 2026 — Team Gemini (#7979)",
    "• Interests: Scalable Systems, AI Automation & BCI",
  ];
  rows.forEach((r, idx) => ctx.fillText(r, 48, 224 + idx * 44));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function AboutStudioBuilding({
  signTex,
  portraitTex,
  bioTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
  portraitTex?: THREE.Texture;
  bioTex: THREE.CanvasTexture;
  isNight: boolean;
}) {
  const haloRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (haloRef.current) {
      haloRef.current.rotation.z += delta * 0.55;
      haloRef.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <group position={[0, 0, -4.5]}>
      {/* Stepped Futuristic Titanium Plinth & Entry Steps */}
      <mesh position={[0, 0.16, 0.6]} castShadow receiveShadow>
        <boxGeometry args={[14.8, 0.32, 9.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.62} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.6, 0.22, 8.2]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.55} metalness={0.2} />
      </mesh>
      {/* Glowing Neon Perimeter Strip */}
      <mesh position={[0, 0.32, 5.25]}>
        <boxGeometry args={[14.4, 0.08, 0.12]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>

      {/* Main Sci-Fi HQ Lower Core + Upper Cantilevered Command Deck */}
      <mesh position={[0, 2.3, -0.2]} castShadow receiveShadow>
        <boxGeometry args={[12.6, 3.8, 6.8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.36} metalness={0.58} />
      </mesh>
      <mesh position={[0, 4.95, 0.55]} castShadow receiveShadow>
        <boxGeometry args={[11.2, 2.1, 7.6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.42} metalness={0.22} />
      </mesh>

      {/* Vertical Futuristic Fin Buttresses */}
      {[-6.2, -3.1, 3.1, 6.2].map((fx, i) => (
        <mesh key={i} position={[fx, 2.8, 3.3]} castShadow>
          <boxGeometry args={[0.38, 5.0, 0.72]} />
          <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.28} />
        </mesh>
      ))}
      {[-6.2, 6.2].map((fx, i) => (
        <mesh key={`glow-${i}`} position={[fx, 2.8, 3.68]}>
          <boxGeometry args={[0.12, 4.6, 0.08]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
      ))}

      {/* Lower Facade Mounted Bio Screen Board (Info about Gaurav right on HQ!) */}
      <mesh position={[1.7, 2.35, 3.26]}>
        <boxGeometry args={[6.9, 3.15, 0.16]} />
        <meshStandardMaterial color="#020617" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[1.7, 2.35, 3.36]}>
        <planeGeometry args={[6.6, 2.9]} />
        <meshStandardMaterial
          map={bioTex}
          emissive="#ffffff"
          emissiveMap={bioTex}
          emissiveIntensity={isNight ? 0.88 : 0.42}
          roughness={0.32}
        />
      </mesh>

      {/* Framed High-Res Gaurav Portrait Wing */}
      <group position={[-4.2, 2.35, 3.28]}>
        <mesh castShadow>
          <boxGeometry args={[2.9, 2.9, 0.2]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.45} metalness={0.5} />
        </mesh>
        {portraitTex && (
          <mesh position={[0, 0, 0.12]}>
            <planeGeometry args={[2.55, 2.55]} />
            <meshBasicMaterial map={portraitTex} />
          </mesh>
        )}
      </group>

      {/* Upper Command Deck Wrap-Around Cyan Glass */}
      <mesh position={[0, 4.95, 4.38]}>
        <boxGeometry args={[9.8, 1.35, 0.12]} />
        <meshPhysicalMaterial
          color={isNight ? "#0ea5e9" : "#38bdf8"}
          emissive="#0284c7"
          emissiveIntensity={isNight ? 1.15 : 0.35}
          roughness={0.1}
          metalness={0.4}
          clearcoat={1}
        />
      </mesh>
      {/* Glowing Sci-Fi Entry Canopy */}
      <mesh position={[0, 0.9, 3.65]}>
        <boxGeometry args={[3.4, 0.16, 1.3]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.55} />
      </mesh>

      {/* Rooftop Solar Arrays + Dual Twin Arches + Rotating BCI Hologram Halo */}
      <mesh position={[0, 6.18, 0.4]} castShadow>
        <boxGeometry args={[12.0, 0.36, 8.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.65} />
      </mesh>
      {[-3.8, 3.8].map((sx, idx) => (
        <mesh key={idx} position={[sx, 6.45, -1.2]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[2.6, 0.12, 2.0]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.75} roughness={0.22} />
        </mesh>
      ))}
      <group position={[0, 7.65, 0.2]}>
        <mesh ref={haloRef}>
          <torusGeometry args={[1.45, 0.09, 12, 36]} />
          <meshStandardMaterial color="#38bdf8" emissive="#a855f7" emissiveIntensity={isNight ? 2.0 : 0.9} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.58, 0]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0ea5e9" emissiveIntensity={1.2} metalness={0.5} />
        </mesh>
      </group>

      {/* HQ Fascia Title Banner */}
      <mesh position={[0, 6.95, 4.1]} castShadow>
        <boxGeometry args={[8.0, 2.0, 0.34]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 6.95, 4.29]}>
        <planeGeometry args={[7.6, 1.75]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#ffffff"
          emissiveMap={signTex}
          emissiveIntensity={isNight ? 0.9 : 0.4}
        />
      </mesh>
    </group>
  );
}

function EngineeringLabBuilding({
  signTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
  isNight: boolean;
}) {
  return (
    <group position={[4.5, 0, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.8, 0.4, 13.6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 4.2, 12.6]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      {[-3.6, 0, 3.6].map((zOff, i) => (
        <mesh key={i} position={[-3.56, 2.6, zOff]}>
          <boxGeometry args={[0.14, 2.4, 2.4]} />
          <meshStandardMaterial
            color="#6366f1"
            emissive="#6366f1"
            emissiveIntensity={isNight ? 1.1 : 0.45}
          />
        </mesh>
      ))}
      <mesh position={[0, 4.9, -2.8]} castShadow>
        <boxGeometry args={[3.6, 0.7, 3.6]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.65, 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.4, 28]} />
        <meshBasicMaterial color="#facc15" />
      </mesh>
      <mesh position={[-3.4, 5.85, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[7.4, 1.9, 0.32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} />
      </mesh>
      <mesh position={[-3.58, 5.85, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[7.0, 1.65]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#ffffff"
          emissiveMap={signTex}
          emissiveIntensity={isNight ? 0.85 : 0.35}
        />
      </mesh>
    </group>
  );
}

function LeadershipHallBuilding({
  signTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
  isNight: boolean;
}) {
  return (
    <group position={[-4.5, 0, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.0, 0.5, 14.0]} />
        <meshStandardMaterial color="#f6eee3" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 4.4, 12.8]} />
        <meshStandardMaterial color="#fff8f0" roughness={0.5} />
      </mesh>
      {[-4.4, -1.5, 1.5, 4.4].map((cz, i) => (
        <mesh key={i} position={[3.6, 2.6, cz]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 4.4, 12]} />
          <meshStandardMaterial color="#10b981" metalness={0.4} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 5.0, 0]} castShadow>
        <boxGeometry args={[7.6, 0.45, 13.4]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={isNight ? 0.5 : 0.15}
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[3.4, 6.2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
        <boxGeometry args={[7.4, 1.9, 0.32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} />
      </mesh>
      <mesh position={[3.58, 6.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[7.0, 1.65]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#ffffff"
          emissiveMap={signTex}
          emissiveIntensity={isNight ? 0.85 : 0.35}
        />
      </mesh>
    </group>
  );
}

function CommsHubBuilding({
  signTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
  isNight: boolean;
}) {
  return (
    <group position={[0, 0, 4.5]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 0.4, 7.6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.4, 4.2, 6.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      <mesh position={[0, 2.5, -3.45]}>
        <boxGeometry args={[9.0, 2.0, 0.14]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#f43f5e"
          emissiveIntensity={isNight ? 0.95 : 0.35}
        />
      </mesh>
      <mesh position={[0, 6.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.34, 4.4, 12]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 9.1, 0]}>
        <sphereGeometry args={[0.32, 14, 14]} />
        <meshBasicMaterial color="#f43f5e" />
      </mesh>
      <mesh position={[0, 5.8, -3.3]} castShadow>
        <boxGeometry args={[7.4, 1.9, 0.32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.8, -3.48]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[7.0, 1.65]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#ffffff"
          emissiveMap={signTex}
          emissiveIntensity={isNight ? 0.85 : 0.35}
        />
      </mesh>
    </group>
  );
}

function AchievementsVaultBuilding({
  signTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
  isNight: boolean;
}) {
  return (
    <group position={[0, 0, 1.5]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.8, 0.4, 5.4]} />
        <meshStandardMaterial color="#f6eee3" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.8, 3.2, 4.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
      </mesh>
      {[-2.3, 0, 2.3].map((x, idx) => (
        <group key={idx} position={[x, 3.8, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.36, 0.2, 0.9, 14]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#f59e0b"
              emissiveIntensity={isNight ? 0.65 : 0.25}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 5.1, -2.1]} rotation={[0, Math.PI, 0]} castShadow>
        <boxGeometry args={[6.8, 1.65, 0.28]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 5.1, -2.26]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[6.4, 1.45]} />
        <meshStandardMaterial
          map={signTex}
          emissive="#ffffff"
          emissiveMap={signTex}
          emissiveIntensity={isNight ? 0.85 : 0.35}
        />
      </mesh>
    </group>
  );
}

export function ZoneBuildings({ isNight }: { isNight: boolean }) {
  const [photoTextures, setPhotoTextures] = useState<Record<string, THREE.Texture>>({});

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    const assets: [string, string][] = [
      ["profile", "/profile.jpg"],
      ["certiown", "/certiown.png"],
      ["sdetm", "/sdetm.png"],
      ["uba", "/uba.png"],
    ];
    assets.forEach(([key, url]) => {
      loader.load(url, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        setPhotoTextures((prev) => ({ ...prev, [key]: tex }));
      });
    });
  }, []);

  const textures = useMemo(() => {
    const facadeMap: Record<WorldZone["id"], THREE.CanvasTexture> = {
      about: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#38bdf8",
        border: "#38bdf8",
        eyebrow: "LIFETIME LEARNER • ID GNR_026",
        title: "GAURAV STUDIO HQ",
      }),
      projects: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#6366f1",
        border: "#6366f1",
        eyebrow: "02 // PRODUCTION SYSTEMS",
        title: "CERTIOWN • SDETM • UBA",
      }),
      experience: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#10b981",
        border: "#10b981",
        eyebrow: "03 // LEADERSHIP LOG",
        title: "IITB #5 • GEMINI • ICEM",
      }),
      contact: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#f43f5e",
        border: "#f43f5e",
        eyebrow: "04 // PUNE • MH-12 UPLINK",
        title: "CONNECT STATION",
      }),
      achievements: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#f59e0b",
        border: "#f59e0b",
        eyebrow: "05 // DR. UKE & DR. SHANKAR",
        title: "VERIFIED HONORS",
      }),
    };

    const groundMap: Record<WorldZone["id"], THREE.CanvasTexture> = {
      about: createGroundLabelTexture("01 // ABOUT", "#38bdf8"),
      projects: createGroundLabelTexture("02 // PROJECTS", "#6366f1"),
      experience: createGroundLabelTexture("03 // EXPERIENCE", "#10b981"),
      contact: createGroundLabelTexture("04 // CONTACT", "#f43f5e"),
      achievements: createGroundLabelTexture("05 // HONORS", "#f59e0b"),
    };

    const socialMap: Record<string, THREE.CanvasTexture> = {};
    SOCIAL_PADS.forEach((p) => {
      socialMap[p.id] = createGroundLabelTexture(p.label, p.color);
    });

    const slabMap: Record<string, THREE.CanvasTexture> = {};
    [...PROJECT_SLABS, ...CAREER_SLABS].forEach((s) => {
      slabMap[s.id] = createBannerTexture({
        eyebrow: s.eyebrow,
        title: s.title,
        lines: s.lines,
        footer: s.footer,
        accent: s.accent,
        border: s.accent,
      });
    });

    const bioTex = createStudioBioTexture();
    return { facadeMap, groundMap, socialMap, slabMap, bioTex };
  }, []);

  return (
    <>
      {WORLD_ZONES.map((zone) => {
        const triggerPos: [number, number, number] = [
          zone.position[0] + zone.triggerOffset[0],
          0.03,
          zone.position[2] + zone.triggerOffset[2],
        ];
        const isEastWest = Math.abs(zone.triggerOffset[0]) > 0;
        return (
          <group key={zone.id}>
            <group position={zone.position}>
              {zone.id === "about" && (
                <AboutStudioBuilding
                  signTex={textures.facadeMap.about}
                  portraitTex={photoTextures.profile}
                  bioTex={textures.bioTex}
                  isNight={isNight}
                />
              )}
              {zone.id === "projects" && (
                <EngineeringLabBuilding signTex={textures.facadeMap.projects} isNight={isNight} />
              )}
              {zone.id === "experience" && (
                <LeadershipHallBuilding signTex={textures.facadeMap.experience} isNight={isNight} />
              )}
              {zone.id === "contact" && (
                <CommsHubBuilding signTex={textures.facadeMap.contact} isNight={isNight} />
              )}
              {zone.id === "achievements" && (
                <AchievementsVaultBuilding signTex={textures.facadeMap.achievements} isNight={isNight} />
              )}
            </group>

            <group position={triggerPos}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[3.2, 3.7, 40]} />
                <meshBasicMaterial color={zone.color} transparent opacity={0.9} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                <circleGeometry args={[3.2, 40]} />
                <meshBasicMaterial color={zone.color} transparent opacity={0.18} />
              </mesh>
              <mesh
                rotation={[-Math.PI / 2, 0, isEastWest ? Math.PI / 2 : 0]}
                position={[0, 0.008, 0]}
              >
                <planeGeometry args={[5.0, 1.25]} />
                <meshBasicMaterial map={textures.groundMap[zone.id]} transparent />
              </mesh>
            </group>
          </group>
        );
      })}

      {SOCIAL_PADS.map((pad) => (
        <group key={pad.id} position={pad.pos}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.65, 1.95, 28]} />
            <meshBasicMaterial color={pad.color} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
            <planeGeometry args={[3.5, 0.88]} />
            <meshBasicMaterial map={textures.socialMap[pad.id]} transparent />
          </mesh>
        </group>
      ))}

      {[...PROJECT_SLABS, ...CAREER_SLABS].map((slab) => (
        <ExhibitionMonolith
          key={slab.id}
          spec={slab}
          tex={textures.slabMap[slab.id]}
          screenshotTex={slab.imageKey ? photoTextures[slab.imageKey] : undefined}
          isNight={isNight}
        />
      ))}
    </>
  );
}
