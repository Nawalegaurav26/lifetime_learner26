"use client";

import { useEffect, useMemo, useState } from "react";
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

function AboutStudioBuilding({
  signTex,
  portraitTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
  portraitTex?: THREE.Texture;
  isNight: boolean;
}) {
  return (
    <group position={[0, 0, -4.5]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.2, 0.4, 7.8]} />
        <meshStandardMaterial color="#f6eee3" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.2, 4.0, 6.8]} />
        <meshStandardMaterial color="#fff8f0" roughness={0.55} />
      </mesh>
      {/* Main Studio Window + Framed Gaurav Portrait */}
      <mesh position={[1.4, 2.5, 3.46]}>
        <boxGeometry args={[7.2, 2.5, 0.14]} />
        <meshPhysicalMaterial
          color={isNight ? "#0284c7" : "#38bdf8"}
          emissive={isNight ? "#0ea5e9" : "#0284c7"}
          emissiveIntensity={isNight ? 0.9 : 0.25}
          roughness={0.08}
          metalness={0.35}
          clearcoat={1}
        />
      </mesh>
      <group position={[-3.8, 2.4, 3.48]}>
        <mesh>
          <boxGeometry args={[2.5, 2.5, 0.14]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        {portraitTex && (
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[2.2, 2.2]} />
            <meshBasicMaterial map={portraitTex} />
          </mesh>
        )}
      </group>
      <mesh position={[0, 4.55, 0.4]} castShadow>
        <boxGeometry args={[13.4, 0.35, 8.0]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Rooftop Solar Panels & BCI Neural Wave Dish */}
      {[-3.2, 0].map((sx, idx) => (
        <mesh key={idx} position={[sx, 4.85, 0]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[2.4, 0.1, 1.8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.7} roughness={0.2} />
        </mesh>
      ))}
      <group position={[3.8, 4.75, 0]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.18, 1.3, 10]} />
          <meshStandardMaterial color="#64748b" metalness={0.7} />
        </mesh>
        <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 4, 0, 0]}>
          <torusGeometry args={[0.55, 0.07, 10, 24]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.1} />
        </mesh>
      </group>
      <mesh position={[0, 5.85, 3.2]} castShadow>
        <boxGeometry args={[7.4, 1.9, 0.32]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.85, 3.38]}>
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

    return { facadeMap, groundMap, socialMap, slabMap };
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
