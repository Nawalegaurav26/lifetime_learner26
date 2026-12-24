"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { WORLD_ZONES, type WorldZone } from "./worldData";
import { createBannerTexture, createGroundLabelTexture } from "./signTextures";

export interface BuildingColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

interface ExhibitionSlabSpec {
  id: string;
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
    pos: [-8.5, 0.03, 29.5],
    color: "#6366f1",
    href: "https://github.com/Nawalegaurav26",
    external: true,
    subtitle: "Explore CertiOwn, portfolio & backend repos on GitHub",
  },
  {
    id: "linkedin",
    label: "LINKEDIN ↗",
    pos: [8.5, 0.03, 29.5],
    color: "#0ea5e9",
    href: "https://www.linkedin.com/in/nawalegaurav26/",
    external: true,
    subtitle: "View verified roles, IITB Techfest & Google GSA timeline",
  },
  {
    id: "resume",
    label: "RESUME PDF",
    pos: [10.5, 0.03, 35.5],
    color: "#10b981",
    href: "/Mr_Gaurav_Raju_Nawale.pdf",
    external: true,
    subtitle: "Open Gaurav Nawale's latest single-page resume PDF",
  },
  {
    id: "email",
    label: "EMAIL / PING",
    pos: [6.0, 0.03, 25.0],
    color: "#f43f5e",
    href: "/contact",
    external: false,
    subtitle: "Direct contact form, WhatsApp & collaboration uplink",
  },
];

const PROJECT_SLABS: ExhibitionSlabSpec[] = [
  {
    id: "proj-certiown",
    pos: [29.5, 0, -9.2],
    rotY: -0.6,
    eyebrow: "01 // SAAS PLATFORM",
    title: "CERTIOWN",
    lines: ["Flask • Celery • Redis", "Bulk PDF + Instant Verify"],
    footer: "CERTIOWN.GAURAVNAWALE.IN",
    accent: "#6366f1",
  },
  {
    id: "proj-sdetm",
    pos: [29.5, 0, 9.2],
    rotY: -2.4,
    eyebrow: "02 // INTL CONF",
    title: "SDETM 2026",
    lines: ["Next.js • Structured SEO", "Full Committee Workflows"],
    footer: "SDETM.INDIRAICEM.AC.IN",
    accent: "#38bdf8",
  },
  {
    id: "proj-uba",
    pos: [36.5, 0, 12.2],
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
    pos: [-29.5, 0, -9.2],
    rotY: 0.65,
    eyebrow: "MAY–DEC 2026 // RANK #5",
    title: "IITB TECHFEST",
    lines: ["5,955 Pts • Judge RoboReach", "Pune Zonals SPOC & MoU"],
    footer: "ALL-INDIA TOP 5 CA",
    accent: "#10b981",
  },
  {
    id: "car-gemini",
    pos: [-29.5, 0, 9.2],
    rotY: 2.35,
    eyebrow: "TEAM GEMINI // GID 7979",
    title: "GOOGLE GSA",
    lines: ["Campus AI Workflows", "Developer Community Lead"],
    footer: "MAHARASHTRA • HYBRID",
    accent: "#f59e0b",
  },
  {
    id: "car-council",
    pos: [-36.5, 0, -12.2],
    rotY: Math.PI / 2,
    eyebrow: "AY 2025–26 // SR. NO 17",
    title: "TECH SECRETARY",
    lines: ["ICEM Student Council", "TechFest Head & SDC Audit"],
    footer: "INSTITUTIONAL LEAD",
    accent: "#22d3ee",
  },
];

// Compact miniature-scale campus buildings + Achievements Vault + exhibition monoliths
export const BUILDING_COLLIDERS: BuildingColliderSpec[] = [
  { pos: [0, 2.4, -38.5], halfExtents: [6.2, 2.4, 3.6] },    // 01 About
  { pos: [38.5, 2.6, 0], halfExtents: [3.6, 2.6, 6.4] },     // 02 Projects
  { pos: [-38.5, 2.6, 0], halfExtents: [3.6, 2.6, 6.6] },    // 03 Experience
  { pos: [0, 2.6, 38.5], halfExtents: [5.8, 2.6, 3.5] },     // 04 Contact
  { pos: [-15, 2.1, 41.5], halfExtents: [4.2, 2.1, 2.6] },   // 05 Achievements Vault
  ...[...PROJECT_SLABS, ...CAREER_SLABS].map((s) => ({
    pos: [s.pos[0], 1.6, s.pos[2]] as [number, number, number],
    halfExtents: [1.6, 1.6, 1.6] as [number, number, number],
  })),
];

function ExhibitionMonolith({
  spec,
  tex,
  isNight,
}: {
  spec: ExhibitionSlabSpec;
  tex: THREE.CanvasTexture;
  isNight: boolean;
}) {
  return (
    <group position={spec.pos} rotation={[0, spec.rotY, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.4, 1.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.9, 0]} castShadow>
        <boxGeometry args={[4.1, 2.8, 0.34]} />
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.9, 0.19]}>
        <planeGeometry args={[3.8, 2.5]} />
        <meshStandardMaterial
          map={tex}
          emissive="#ffffff"
          emissiveMap={tex}
          emissiveIntensity={isNight ? 0.75 : 0.28}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, 1.9, -0.19]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.8, 2.5]} />
        <meshStandardMaterial
          map={tex}
          emissive="#ffffff"
          emissiveMap={tex}
          emissiveIntensity={isNight ? 0.75 : 0.28}
          roughness={0.4}
        />
      </mesh>
    </group>
  );
}

function AboutStudioBuilding({
  signTex,
  isNight,
}: {
  signTex: THREE.CanvasTexture;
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
      <mesh position={[0, 2.5, 3.46]}>
        <boxGeometry args={[9.8, 2.5, 0.14]} />
        <meshPhysicalMaterial
          color={isNight ? "#0284c7" : "#38bdf8"}
          emissive={isNight ? "#0ea5e9" : "#0284c7"}
          emissiveIntensity={isNight ? 0.9 : 0.25}
          roughness={0.08}
          metalness={0.35}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[0, 4.55, 0.4]} castShadow>
        <boxGeometry args={[13.4, 0.35, 8.0]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      {[-3.2, 0, 3.2].map((sx, idx) => (
        <mesh key={idx} position={[sx, 4.85, 0]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[2.4, 0.1, 1.8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.7} roughness={0.2} />
        </mesh>
      ))}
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
      {/* Terraced golden-marble vault plinth */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.8, 0.4, 5.4]} />
        <meshStandardMaterial color="#f6eee3" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.8, 3.2, 4.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
      </mesh>
      {/* 3 Golden Recognition Trophy Columns */}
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
  const textures = useMemo(() => {
    const facadeMap: Record<WorldZone["id"], THREE.CanvasTexture> = {
      about: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#38bdf8",
        border: "#38bdf8",
        eyebrow: "01 // ORIGIN STORY",
        title: "GAURAV STUDIO HQ",
      }),
      projects: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#6366f1",
        border: "#6366f1",
        eyebrow: "02 // PRODUCTION APPS",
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
        eyebrow: "04 // DIRECT CHANNELS",
        title: "CONNECT STATION",
      }),
      achievements: createBannerTexture({
        width: 512,
        height: 128,
        accent: "#f59e0b",
        border: "#f59e0b",
        eyebrow: "05 // VERIFIED HONORS",
        title: "ACHIEVEMENTS VAULT",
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
                <AboutStudioBuilding signTex={textures.facadeMap.about} isNight={isNight} />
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

      {/* Physical 3D Social Link Floor Buttons beside Comms Hub */}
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

      {/* Physical 3D Project & Career Exhibition Gallery Slabs */}
      {[...PROJECT_SLABS, ...CAREER_SLABS].map((slab) => (
        <ExhibitionMonolith
          key={slab.id}
          spec={slab}
          tex={textures.slabMap[slab.id]}
          isNight={isNight}
        />
      ))}
    </>
  );
}
