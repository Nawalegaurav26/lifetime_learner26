"use client";

import { useMemo } from "react";
import * as THREE from "three";

export interface GuestbookMsg {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

export interface VisitorRankRow {
  id: string;
  name: string;
  xp: number;
  distanceM: number;
  bestAirSec: number;
}

export interface BillboardColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

interface HonourBoardSpec {
  id: string;
  pos: [number, number, number];
  rotY: number;
  badge: string;
  headline: string;
  detail: string;
  subline: string;
  accent: string;
  bg: string;
}

// 6 HUGE Roadside & Trackside Achievement / Honours Billboards (readable from 60m+!)
export const HONOUR_BILLBOARDS: HonourBoardSpec[] = [
  {
    id: "hb-iitb-rank5",
    pos: [-46, 0, -135],
    rotY: 0,
    badge: "NATIONAL RECOGNITION • TECHFEST 2026",
    headline: "IIT BOMBAY RANK #5",
    detail: "5,955 Points • All-India College Ambassador",
    subline: "RoboReach Judge • ThetaShift Evaluator • CA-052915150550",
    accent: "#facc15",
    bg: "#111827",
  },
  {
    id: "hb-mou",
    pos: [136, 0, -44],
    rotY: -Math.PI / 2,
    badge: "INSTITUTIONAL MILESTONE • 2026",
    headline: "IITB × ICEM PUNE MoU",
    detail: "Single Point of Contact — First-Ever Pune Zonals",
    subline: "Facilitated Official Collaboration & Student Operations",
    accent: "#38bdf8",
    bg: "#0f172a",
  },
  {
    id: "hb-gemini",
    pos: [48, 0, -16],
    rotY: -0.45,
    badge: "GOOGLE DEVELOPER ECOSYSTEM • GID 7979",
    headline: "TEAM GEMINI AMBASSADOR",
    detail: "Google Student Ambassador 2026 — India Cohort",
    subline: "Campus AI Workflows, Demos & Developer Outreach",
    accent: "#34d399",
    bg: "#06221c",
  },
  {
    id: "hb-certiown",
    pos: [48, 0, 135],
    rotY: Math.PI,
    badge: "OFFICIAL LETTERS OF APPRECIATION",
    headline: "CERTIOWN SAAS FOUNDER",
    detail: "Commended by Dr. Nilesh Uke & Dr. Poorna Shankar",
    subline: "Flask • Celery • Docker • Automated Bulk Certificates",
    accent: "#818cf8",
    bg: "#131333",
  },
  {
    id: "hb-council",
    pos: [-136, 0, 44],
    rotY: Math.PI / 2,
    badge: "ICEM PUNE • AY 2025–26 • SR. NO. 17",
    headline: "TECHNICAL SECRETARY",
    detail: "Student Chairperson — SDETM 2026 Conference",
    subline: "TechFest 2026 Managing Head & Full-Stack Portal Lead",
    accent: "#fb923c",
    bg: "#1f120b",
  },
  {
    id: "hb-sppu",
    pos: [-48, 0, 16],
    rotY: 2.65,
    badge: "HONORS & GOVERNANCE • SPPU PUNE",
    headline: "SDC AUDITOR & AWARD",
    detail: "Assistant Internal Auditor — Student Dev Cell",
    subline: "ICEM Best Library User Institutional Recognition",
    accent: "#f472b6",
    bg: "#1e1021",
  },
];

export const GUESTBOOK_BOARD_POS: [number, number, number] = [-23, 0, -84];
export const CENTRAL_XP_BOARD_POS: [number, number, number] = [-12.8, 0, -7.8];

export const BILLBOARD_COLLIDERS: BillboardColliderSpec[] = [
  ...HONOUR_BILLBOARDS.map((b) => ({
    pos: [b.pos[0], 2.5, b.pos[2]] as [number, number, number],
    halfExtents: [0.9, 2.5, 0.9] as [number, number, number],
  })),
  { pos: [GUESTBOOK_BOARD_POS[0], 2.8, GUESTBOOK_BOARD_POS[2]], halfExtents: [4.6, 2.8, 0.65] },
  { pos: [CENTRAL_XP_BOARD_POS[0], 2.2, CENTRAL_XP_BOARD_POS[2]], halfExtents: [2.8, 2.2, 0.55] },
];

function createHonourTexture(spec: HonourBoardSpec): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, spec.bg);
  grad.addColorStop(1, "#020617");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = spec.accent;
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Top accent ribbon
  ctx.fillStyle = spec.accent;
  ctx.fillRect(14, 14, w - 28, 80);
  ctx.fillStyle = "#020617";
  ctx.font = "900 30px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText(spec.badge, w / 2, 66);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 66px system-ui, -apple-system, sans-serif";
  ctx.fillText(spec.headline, w / 2, 232);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 34px system-ui, -apple-system, sans-serif";
  ctx.fillText(spec.detail, w / 2, 326);

  ctx.fillStyle = spec.accent;
  ctx.font = "600 26px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(spec.subline, w / 2, 412);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createGuestbookScreenTexture(messages: GuestbookMsg[]): THREE.CanvasTexture {
  const w = 1024;
  const h = 576;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#060b18";
  ctx.fillRect(0, 0, w, h);

  // Subtle LED matrix scanlines
  ctx.fillStyle = "rgba(56, 189, 248, 0.04)";
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 2);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(10, 10, w - 20, 82);
  ctx.fillStyle = "#020617";
  ctx.font = "900 36px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("LIVE VISITOR GUESTBOOK • PUBLIC WALL", 36, 62);

  const list = messages.slice(0, 4);
  if (list.length === 0) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 30px system-ui, sans-serif";
    ctx.fillText("Be the first visitor to leave a remark!", 46, 220);
  } else {
    list.forEach((m, i) => {
      const y = 122 + i * 102;
      ctx.fillStyle = i === 0 ? "rgba(14, 165, 233, 0.16)" : "rgba(30, 41, 59, 0.55)";
      ctx.fillRect(32, y, w - 64, 86);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 24px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(`@${m.author.slice(0, 24)}`, 50, y + 32);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 25px system-ui, sans-serif";
      const snippet = m.message.length > 56 ? `${m.message.slice(0, 56)}…` : m.message;
      ctx.fillText(`"${snippet}"`, 50, y + 68);
    });
  }

  ctx.fillStyle = "#fde047";
  ctx.font = "800 22px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("PRESS 'G' OR OPEN MENU → GUESTBOOK TO POST TO THIS SCREEN!", 36, h - 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCentralXpTexture(entries: VisitorRankRow[], currentXp: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 640;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#080d1a";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(10, 10, w - 20, 88);
  ctx.fillStyle = "#020617";
  ctx.font = "900 38px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("ISLAND EXPLORER LEADERBOARD (XP)", 38, 66);

  const top = entries.slice(0, 5);
  top.forEach((row, idx) => {
    const ry = 124 + idx * 78;
    ctx.fillStyle = idx === 0 ? "rgba(250, 204, 21, 0.16)" : "rgba(30, 41, 59, 0.55)";
    ctx.fillRect(32, ry, w - 64, 66);
    ctx.fillStyle = idx === 0 ? "#fde047" : "#94a3b8";
    ctx.font = "900 32px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`#${idx + 1}`, 50, ry + 44);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 30px system-ui, sans-serif";
    ctx.fillText(row.name.slice(0, 20), 130, ry + 44);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 24px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`${row.distanceM}m • ${row.bestAirSec.toFixed(1)}s air`, 530, ry + 44);

    ctx.fillStyle = "#4ade80";
    ctx.textAlign = "right";
    ctx.font = "900 32px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`${row.xp} XP`, w - 52, ry + 44);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(32, 536, w - 64, 66);
  ctx.fillStyle = "#020617";
  ctx.font = "900 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`YOUR SESSION: ${currentXp} XP  •  SUBMIT IN MENU → RANKINGS`, 54, 580);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function WorldBillboards({
  isNight,
  guestbookMessages,
  visitorScores,
  currentXp,
}: {
  isNight: boolean;
  guestbookMessages: GuestbookMsg[];
  visitorScores: VisitorRankRow[];
  currentXp: number;
}) {
  const honourTextures = useMemo(() => HONOUR_BILLBOARDS.map((b) => createHonourTexture(b)), []);
  const guestbookTex = useMemo(() => createGuestbookScreenTexture(guestbookMessages), [guestbookMessages]);
  const xpBoardTex = useMemo(
    () => createCentralXpTexture(visitorScores, currentXp),
    [visitorScores, currentXp]
  );

  return (
    <>
      {/* 6 Huge Double-Sided Achievement / Honours Billboards */}
      {HONOUR_BILLBOARDS.map((b, i) => (
        <group key={b.id} position={b.pos} rotation={[0, b.rotY, 0]}>
          <mesh position={[-3.6, 3.0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.34, 6.0, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[3.6, 3.0, 0]} castShadow>
            <cylinderGeometry args={[0.26, 0.34, 6.0, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 7.6, 0]} castShadow>
            <boxGeometry args={[10.8, 5.6, 0.48]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.38} />
          </mesh>
          <mesh position={[0, 7.6, 0.26]}>
            <planeGeometry args={[10.3, 5.15]} />
            <meshStandardMaterial
              map={honourTextures[i]}
              emissive="#ffffff"
              emissiveMap={honourTextures[i]}
              emissiveIntensity={isNight ? 0.85 : 0.32}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0, 7.6, -0.26]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[10.3, 5.15]} />
            <meshStandardMaterial
              map={honourTextures[i]}
              emissive="#ffffff"
              emissiveMap={honourTextures[i]}
              emissiveIntensity={isNight ? 0.85 : 0.32}
              roughness={0.5}
            />
          </mesh>
        </group>
      ))}

      {/* Huge Public Digital Guestbook LED Screen overlooking Grand Whisper Lagoon */}
      <group position={GUESTBOOK_BOARD_POS} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[13.2, 0.44, 2.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.65} />
        </mesh>
        <mesh position={[-5.2, 3.0, 0]} castShadow>
          <boxGeometry args={[0.7, 5.6, 0.8]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[5.2, 3.0, 0]} castShadow>
          <boxGeometry args={[0.7, 5.6, 0.8]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 5.6, 0]} castShadow>
          <boxGeometry args={[12.8, 7.2, 0.56]} />
          <meshStandardMaterial color="#0b1120" metalness={0.6} roughness={0.32} />
        </mesh>
        <mesh position={[0, 5.6, 0.3]}>
          <planeGeometry args={[12.1, 6.75]} />
          <meshStandardMaterial
            map={guestbookTex}
            emissive="#ffffff"
            emissiveMap={guestbookTex}
            emissiveIntensity={isNight ? 0.95 : 0.45}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 5.6, -0.3]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[12.1, 6.75]} />
          <meshStandardMaterial
            map={guestbookTex}
            emissive="#ffffff"
            emissiveMap={guestbookTex}
            emissiveIntensity={isNight ? 0.95 : 0.45}
            roughness={0.35}
          />
        </mesh>
      </group>

      {/* Central Plaza Visitor XP Leaderboard Monolith */}
      <group position={CENTRAL_XP_BOARD_POS} rotation={[0, 0.55, 0]}>
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 0.4, 1.5]} />
          <meshStandardMaterial color="#1e293b" roughness={0.65} />
        </mesh>
        <mesh position={[0, 2.7, 0]} castShadow>
          <boxGeometry args={[5.8, 3.8, 0.38]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.7, 0.21]}>
          <planeGeometry args={[5.45, 3.45]} />
          <meshStandardMaterial
            map={xpBoardTex}
            emissive="#ffffff"
            emissiveMap={xpBoardTex}
            emissiveIntensity={isNight ? 0.92 : 0.42}
            roughness={0.35}
          />
        </mesh>
        <mesh position={[0, 2.7, -0.21]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[5.45, 3.45]} />
          <meshStandardMaterial
            map={xpBoardTex}
            emissive="#ffffff"
            emissiveMap={xpBoardTex}
            emissiveIntensity={isNight ? 0.92 : 0.42}
            roughness={0.35}
          />
        </mesh>
      </group>
    </>
  );
}
