"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Zap,
  ExternalLink,
  Gamepad2,
  Volume2,
  VolumeX,
  Trophy,
  OctagonAlert,
  Flag,
  Map as MapIcon,
  Menu,
  X,
} from "lucide-react";
import { WORLD_ZONES, type WorldZone } from "./worldData";
import {
  createAsphaltPBR,
  createCrateTexture,
  createMeadowPBR,
  createPlazaTileTexture,
} from "./proceduralTextures";
import {
  CAR_COLORS,
  SportsCarChassis,
  WheelMesh,
} from "./SportsCarModel";
import {
  BUILDING_COLLIDERS,
  SOCIAL_PADS,
  ZoneBuildings,
  type SocialPadSpec,
} from "./ZoneBuildings";
import { PARK_TREES, SCENERY_COLLIDERS, WorldScenery } from "./WorldScenery";
import {
  ACTIVITY_COLLIDERS,
  ACTIVITY_TRIGGERS,
  AERIAL_HOOPS,
  GOAL_BOX,
  RACE_CHECKPOINTS,
  WorldActivities,
} from "./WorldActivities";
import {
  CampfireOrHouseCard,
  ComputerLabModal,
  type LeaderboardEntry,
  type MissionItem,
} from "./MiniGameModals";
import { GameMenuModal, WorldMapModal } from "./WorldOverlays";
import { BOOST_PADS, RaceTrack, TRACK_COLLIDERS, TRACK_RADIUS } from "./RaceTrack";
import { WorldWater } from "./WorldWater";
import { WorldGrass } from "./WorldGrass";
import { getIslandCoastRatio, getTerrainHeight, getWaterDepthAt } from "./waterPhysics";
import { LANDMARK_COLLIDERS, WorldLandmarks } from "./WorldLandmarks";
import { CentralFountain } from "./CentralFountain";
import {
  BILLBOARD_COLLIDERS,
  WorldBillboards,
  type GuestbookMsg,
  type VisitorRankRow,
} from "./WorldBillboards";
import { WorldVFX, type WorldVfxHandle } from "./WorldVFX";
import {
  THEME_ORDER,
  WEATHER_MODES,
  WORLD_THEMES,
  type WeatherType,
  type WorldThemeConfig,
  type WorldThemeId,
} from "./worldThemes";
import { soundEngine } from "./soundEngine";

export interface ControlState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
  brake: boolean;
}

interface DynamicPropSpec {
  id: string;
  type: "crate" | "cone" | "pin" | "letter" | "domino" | "bomb" | "barrel" | "fence" | "brick";
  position: [number, number, number];
  rotY?: number;
  color: string;
  label?: string;
}

interface TeleportSpec {
  pos: [number, number, number];
  yaw?: number;
}

// Car spawns elevated slightly (y = 3.2m) so it drops briskly onto suspension springs on launch!
const SPAWN_POS: [number, number, number] = [0, 3.2, 13.0];
const RESET_POS: [number, number, number] = [0, 1.2, 13.0];
const SOCCER_START: [number, number, number] = [-76.0, 0.9, 42.0];

const COLLECTIBLE_ORBS: { id: string; position: [number, number, number] }[] = [
  { id: "orb-1", position: [0, 1.3, -36] },
  { id: "orb-2", position: [36, 1.3, 0] },
  { id: "orb-3", position: [-36, 1.3, 0] },
  { id: "orb-4", position: [0, 1.3, 36] },
  { id: "orb-5", position: [56, 1.3, -44] },
  { id: "orb-6", position: [-34, 1.3, -58] },
  { id: "orb-7", position: [TRACK_RADIUS, 1.3, 0] },
  { id: "orb-8", position: [-TRACK_RADIUS, 1.3, 0] },
];

const BOWLING_PINS: DynamicPropSpec[] = [
  { id: "pin-1", type: "pin", position: [46.0, 0.65, -68.2], color: "#f8fafc" },
  { id: "pin-2", type: "pin", position: [45.4, 0.65, -69.35], color: "#f8fafc" },
  { id: "pin-3", type: "pin", position: [46.6, 0.65, -69.35], color: "#f8fafc" },
  { id: "pin-4", type: "pin", position: [44.8, 0.65, -70.5], color: "#f8fafc" },
  { id: "pin-5", type: "pin", position: [46.0, 0.65, -70.5], color: "#f8fafc" },
  { id: "pin-6", type: "pin", position: [47.2, 0.65, -70.5], color: "#f8fafc" },
  { id: "pin-7", type: "pin", position: [44.2, 0.65, -71.65], color: "#f8fafc" },
  { id: "pin-8", type: "pin", position: [45.4, 0.65, -71.65], color: "#f8fafc" },
  { id: "pin-9", type: "pin", position: [46.6, 0.65, -71.65], color: "#f8fafc" },
  { id: "pin-10", type: "pin", position: [47.8, 0.65, -71.65], color: "#f8fafc" },
];

const LETTER_BLOCKS: DynamicPropSpec[] = [
  { id: "let-1", type: "letter", position: [-4.75, 0.6, -24.0], color: "#0ea5e9", label: "G" },
  { id: "let-2", type: "letter", position: [-2.85, 0.6, -24.0], color: "#22d3ee", label: "A" },
  { id: "let-3", type: "letter", position: [-0.95, 0.6, -24.0], color: "#6366f1", label: "U" },
  { id: "let-4", type: "letter", position: [0.95, 0.6, -24.0], color: "#8b5cf6", label: "R" },
  { id: "let-5", type: "letter", position: [2.85, 0.6, -24.0], color: "#10b981", label: "A" },
  { id: "let-6", type: "letter", position: [4.75, 0.6, -24.0], color: "#f59e0b", label: "V" },
];

const DOMINO_BLOCKS: DynamicPropSpec[] = Array.from({ length: 6 }, (_, i) => ({
  id: `dom-${i + 1}`,
  type: "domino" as const,
  position: [14.0 + i * 1.4, 0.9, 14.5 + i * 1.4] as [number, number, number],
  rotY: -Math.PI / 4,
  color: i % 2 === 0 ? "#38bdf8" : "#f8fafc",
}));

const DEMOLITION_PROPS: DynamicPropSpec[] = [
  { id: "bomb-1", type: "bomb", position: [72.8, 0.55, 44.0], color: "#f59e0b" },
  { id: "bomb-2", type: "bomb", position: [74.0, 0.55, 44.0], color: "#22d3ee" },
  { id: "bomb-3", type: "bomb", position: [75.2, 0.55, 44.0], color: "#f59e0b" },
  { id: "bomb-4", type: "bomb", position: [73.4, 1.65, 44.0], color: "#6366f1" },
  { id: "bomb-5", type: "bomb", position: [74.6, 1.65, 44.0], color: "#f43f5e" },
  { id: "bomb-6", type: "bomb", position: [74.0, 2.75, 44.0], color: "#facc15" },
  { id: "bomb-7", type: "bomb", position: [73.4, 0.55, 45.8], color: "#22d3ee" },
  { id: "bomb-8", type: "bomb", position: [74.6, 0.55, 45.8], color: "#f59e0b" },
  { id: "barrel-1", type: "barrel", position: [71.2, 0.6, 41.8], color: "#ef4444" },
  { id: "barrel-2", type: "barrel", position: [74.0, 0.6, 41.5], color: "#ef4444" },
  { id: "barrel-3", type: "barrel", position: [76.8, 0.6, 42.0], color: "#ef4444" },
];

// Knockable terracotta Brick Walls (folio-2025 Bricks.js inspired!)
const BRICK_WALLS: DynamicPropSpec[] = [
  ...Array.from({ length: 12 }, (_, idx) => {
    const row = Math.floor(idx / 4);
    const col = idx % 4;
    return {
      id: `brick-se-${idx}`,
      type: "brick" as const,
      position: [58.0, 0.36 + row * 0.72, 23.0 + col * 1.75 + (row % 2) * 0.45] as [number, number, number],
      color: row % 2 === 0 ? "#c2410c" : "#ea580c",
    };
  }),
  ...Array.from({ length: 9 }, (_, idx) => {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    return {
      id: `brick-tower-${idx}`,
      type: "brick" as const,
      position: [121.0, 0.36 + row * 0.72, 123.0 + col * 1.75 + (row % 2) * 0.4] as [number, number, number],
      color: row % 2 === 0 ? "#b45309" : "#d97706",
    };
  }),
];

// Knockable light park fence panels framing SW Pitch [-78, 42] (folio-2025 Fences inspired)
const PARK_FENCES: DynamicPropSpec[] = [
  { id: "fence-1", type: "fence", position: [-73.5, 0.4, 35.5], color: "#f8fafc" },
  { id: "fence-2", type: "fence", position: [-78.0, 0.4, 35.5], color: "#f8fafc" },
  { id: "fence-3", type: "fence", position: [-82.5, 0.4, 35.5], color: "#f8fafc" },
  { id: "fence-4", type: "fence", position: [-73.5, 0.4, 48.5], color: "#f8fafc" },
  { id: "fence-5", type: "fence", position: [-78.0, 0.4, 48.5], color: "#f8fafc" },
  { id: "fence-6", type: "fence", position: [-82.5, 0.4, 48.5], color: "#f8fafc" },
];

const DYNAMIC_PROPS: DynamicPropSpec[] = [
  ...BOWLING_PINS,
  ...LETTER_BLOCKS,
  ...DOMINO_BLOCKS,
  ...DEMOLITION_PROPS,
  ...BRICK_WALLS,
  ...PARK_FENCES,
  { id: "c1", type: "crate", position: [14.0, 0.55, -24.0], color: "#22d3ee" },
  { id: "c2", type: "crate", position: [15.2, 0.55, -24.0], color: "#6366f1" },
  { id: "c3", type: "crate", position: [14.6, 1.65, -24.0], color: "#22d3ee" },
  { id: "c4", type: "crate", position: [-14.0, 0.55, 22.0], color: "#f43f5e" },
  { id: "c5", type: "crate", position: [-15.2, 0.55, 22.0], color: "#22d3ee" },
  { id: "c6", type: "crate", position: [-14.6, 1.65, 22.0], color: "#f43f5e" },
  { id: "k1", type: "cone", position: [-5.5, 0.45, -44.0], color: "#f97316" },
  { id: "k2", type: "cone", position: [5.5, 0.45, -44.0], color: "#f97316" },
  { id: "k3", type: "cone", position: [-5.5, 0.45, 44.0], color: "#f97316" },
  { id: "k4", type: "cone", position: [5.5, 0.45, 44.0], color: "#f97316" },
  { id: "k5", type: "cone", position: [44.0, 0.45, -5.5], color: "#f97316" },
  { id: "k6", type: "cone", position: [44.0, 0.45, 5.5], color: "#f97316" },
  { id: "k7", type: "cone", position: [-44.0, 0.45, -5.5], color: "#f97316" },
  { id: "k8", type: "cone", position: [-44.0, 0.45, 5.5], color: "#f97316" },
];

const TOTAL_SMASHABLE = DYNAMIC_PROPS.filter(
  (p) => p.type === "crate" || p.type === "pin" || p.type === "letter" || p.type === "bomb" || p.type === "domino" || p.type === "fence" || p.type === "brick"
).length;

const BOULDERS: { pos: [number, number]; radius: number }[] = [
  { pos: [-26, -42], radius: 1.3 },
  { pos: [26, 44], radius: 1.25 },
  { pos: [-92, -32], radius: 1.55 },
  { pos: [92, 68], radius: 1.55 },
  { pos: [-98, 18], radius: 1.6 },
  { pos: [98, -18], radius: 1.6 },
  { pos: [-146, -126], radius: 2.2 },
  { pos: [146, 126], radius: 2.2 },
];

const STREET_LAMPS: [number, number][] = [
  [-6.0, -30], [6.0, -98],
  [-6.0, 30], [6.0, 98],
  [30, -6.0], [98, 6.0],
  [-30, 6.0], [-98, -6.0],
];

const RAMPS: {
  pos: [number, number, number];
  rot: [number, number, number];
  size: [number, number, number];
  color: string;
}[] = [
  { pos: [24, 0.44, -62], rot: [0.13, 0, 0], size: [5.8, 0.34, 9.8], color: "#0ea5e9" },
  { pos: [-24, 0.44, -62], rot: [0.13, 0, 0], size: [5.8, 0.34, 9.8], color: "#6366f1" },
  { pos: [44, 0.44, 24], rot: [0, 0, -0.13], size: [8.8, 0.34, 5.5], color: "#10b981" },
  { pos: [-24, 0.44, 52], rot: [0.13, 0, 0], size: [5.5, 0.34, 8.4], color: "#f59e0b" },
];

const WHEEL_COORDS: [number, number, number][] = [
  [-0.64, -0.11, -0.96],
  [0.64, -0.11, -0.96],
  [-0.64, -0.11, 0.96],
  [0.64, -0.11, 0.96],
];

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const FIXED_DT = 1 / 60;

function createLetterTexture(letter: string, bg: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 116, 116);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 72px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function StreetLamp({ position, isNight }: { position: [number, number]; isNight: boolean }) {
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.44, 10]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.35, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.13, 4.3, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 4.6, 0]}>
        <sphereGeometry args={[0.26, 14, 14]} />
        <meshBasicMaterial color={isNight ? "#fef08a" : "#f8fafc"} />
      </mesh>
      {isNight && (
        <pointLight position={[0, 4.4, 0]} intensity={14} distance={22} color="#fde047" />
      )}
    </group>
  );
}

export type CameraMode = "iso" | "chase" | "action";

function RapierPhysicsScene({
  controlsRef,
  pointerSteerRef,
  targetZoomRef,
  teleportTarget,
  onTeleportHandled,
  resetSignal,
  resetBlocksSignal,
  explodeSignal,
  hornSignal,
  hopSignal,
  raceCountdown,
  onTriggerExplosion,
  onTriggerRebuild,
  onCorePing,
  onZoneChange,
  onSocialPadChange,
  onActivityChange,
  onSpeedChange,
  onNitroChange,
  onGearChange,
  onPositionChange,
  onBlocksSmashedChange,
  onPinsDownChange,
  onPinsCurrentChange,
  onStrikeScored,
  onGoalScored,
  onTrapSpeed,
  onHoopCleared,
  onStuntAir,
  onStuntFlip,
  onDistanceDelta,
  onSeaReset,
  onFirstDrive,
  collectedOrbs,
  onCollectOrb,
  raceActive,
  currentCheckpoint,
  onCheckpointHit,
  leaderboard,
  guestbookMessages,
  visitorScores,
  currentXp,
  bestWpm,
  bestTrapSpeed,
  pinsCurrent,
  strikesCount,
  bestPinsDown,
  trapFlash,
  explodeFlash,
  goalsScored,
  corePings,
  theme,
  weather,
  paintHex,
  cameraMode,
}: {
  controlsRef: React.MutableRefObject<ControlState>;
  pointerSteerRef: React.MutableRefObject<{ active: boolean; ndc: THREE.Vector2 }>;
  targetZoomRef: React.MutableRefObject<number>;
  teleportTarget: TeleportSpec | null;
  onTeleportHandled: () => void;
  resetSignal: number;
  resetBlocksSignal: number;
  explodeSignal: number;
  hornSignal: number;
  hopSignal: number;
  raceCountdown: number | null;
  onTriggerExplosion: () => void;
  onTriggerRebuild: () => void;
  onCorePing: () => void;
  onZoneChange: (zone: WorldZone | null) => void;
  onSocialPadChange: (pad: SocialPadSpec | null) => void;
  onActivityChange: (act: "computerLab" | "bonfire" | "house" | null) => void;
  onSpeedChange: (speed: number) => void;
  onNitroChange: (pct: number) => void;
  onGearChange: (gear: "D" | "R" | "N" | "BRK") => void;
  onPositionChange: (pos: [number, number], yaw: number) => void;
  onBlocksSmashedChange: (count: number) => void;
  onPinsDownChange: (count: number) => void;
  onPinsCurrentChange: (count: number) => void;
  onStrikeScored: () => void;
  onGoalScored: () => void;
  onTrapSpeed: (kmh: number) => void;
  onHoopCleared: (id: string) => void;
  onStuntAir: (sec: number) => void;
  onStuntFlip: () => void;
  onDistanceDelta: (meters: number) => void;
  onSeaReset: () => void;
  onFirstDrive: () => void;
  collectedOrbs: Set<string>;
  onCollectOrb: (id: string) => void;
  raceActive: boolean;
  currentCheckpoint: number;
  onCheckpointHit: (cpId: number) => void;
  leaderboard: LeaderboardEntry[];
  guestbookMessages: GuestbookMsg[];
  visitorScores: VisitorRankRow[];
  currentXp: number;
  bestWpm: number;
  bestTrapSpeed: number;
  pinsCurrent: number;
  strikesCount: number;
  bestPinsDown: number;
  trapFlash: boolean;
  explodeFlash: boolean;
  goalsScored: number;
  corePings: number;
  theme: WorldThemeConfig;
  weather: WeatherType;
  paintHex: string;
  cameraMode: CameraMode;
}) {
  const { camera } = useThree();
  const vfxRef = useRef<WorldVfxHandle>(null);
  const chassisGroupRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const wheelSmoothYRef = useRef<number[]>([-0.53, -0.53, -0.53, -0.53]);
  const propMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const soccerMeshRef = useRef<THREE.Mesh>(null);
  const orbMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const dustMeshRef = useRef<THREE.InstancedMesh>(null);
  const dustPool = useMemo(
    () =>
      Array.from({ length: 36 }, () => ({
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
      })),
    []
  );
  const dustIndexRef = useRef(0);
  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const accumulatorRef = useRef(0);
  const lastZoneIdRef = useRef<string | null>(null);
  const lastSocialIdRef = useRef<string | null>(null);
  const lastActivityRef = useRef<string | null>(null);
  const lastSpeedRef = useRef<number>(-1);
  const lastGearRef = useRef<string>("N");
  const lastSmashedRef = useRef<number>(-1);
  const lastPinsRef = useRef<number>(-1);
  const lastMiniMapUpdateRef = useRef<number>(0);
  const currentSteerRef = useRef(0);
  const [visualSteer, setVisualSteer] = useState(0);
  const boostPadTimerRef = useRef(0);
  const nitroRef = useRef(100);
  const lastReportedNitroRef = useRef(100);
  const prevVelRef = useRef(new THREE.Vector3());
  const lastHitTimeRef = useRef(0);
  const explodeCooldownRef = useRef(0);
  const rebuildCooldownRef = useRef(0);
  const resetPinsCooldownRef = useRef(0);
  const coreCooldownRef = useRef(0);
  const hoopCooldownRef = useRef(0);
  const trapCooldownRef = useRef(0);
  const goalResetTimerRef = useRef(0);
  const shakeTraumaRef = useRef(0);
  const lastSkidTimeRef = useRef(0);
  const airStartRef = useRef<number | null>(null);
  const airRotAccumRef = useRef(0);
  const lastAirEulerXRef = useRef(0);
  const introRevealedRef = useRef(false);
  const introZoomRef = useRef(0.55); // Pulls back smoothly from close-up on reveal!
  const smoothedZoomRef = useRef(1.0);
  const firstDrivenRef = useRef(false);

  const [isBoosting, setIsBoosting] = useState(false);
  const [isBraking, setIsBraking] = useState(false);
  const [isReversing, setIsReversing] = useState(false);

  const asphaltPbr = useMemo(() => createAsphaltPBR(1, 38), []);
  const asphaltCrossPbr = useMemo(() => createAsphaltPBR(38, 1), []);
  const meadowPbr = useMemo(() => createMeadowPBR(46), []);
  const plazaTex = useMemo(() => createPlazaTileTexture(), []);

  // Curved LatheGeometry bowling pin shape + painted red double neck stripe texture!
  const pinGeometry = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, -0.58),
      new THREE.Vector2(0.14, -0.58),
      new THREE.Vector2(0.22, -0.34),
      new THREE.Vector2(0.23, -0.14),
      new THREE.Vector2(0.16, 0.08),
      new THREE.Vector2(0.095, 0.25),
      new THREE.Vector2(0.135, 0.42),
      new THREE.Vector2(0.125, 0.54),
      new THREE.Vector2(0.0, 0.62),
    ];
    return new THREE.LatheGeometry(pts, 18);
  }, []);
  const pinTexture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(0, 62, 128, 14);
    ctx.fillRect(0, 88, 128, 12);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const lastDistSampleRef = useRef<{ x: number; z: number } | null>(null);
  const distAccumRef = useRef(0);
  const lastSeaResetMsRef = useRef(0);
  const crateTextures = useMemo(
    () => ({
      "#22d3ee": createCrateTexture("#22d3ee"),
      "#6366f1": createCrateTexture("#6366f1"),
      "#f43f5e": createCrateTexture("#f43f5e"),
      "#f59e0b": createCrateTexture("#f59e0b"),
      "#facc15": createCrateTexture("#facc15"),
    }),
    []
  );
  const letterTextures = useMemo(() => {
    const m: Record<string, THREE.CanvasTexture> = {};
    LETTER_BLOCKS.forEach((b) => {
      m[b.id] = createLetterTexture(b.label || "G", b.color);
    });
    return m;
  }, []);

  const lastSplashTimeRef = useRef(0);
  const carPosRef = useRef(new THREE.Vector3(...SPAWN_POS));

  // Dipped heightfield island geometry + lush meadow/hill/beach vertexColors matching Rapier3D verbatim!
  const terrainGeometry = useMemo(() => {
    const subdiv = 144;
    const geo = new THREE.PlaneGeometry(320, 320, subdiv, subdiv);
    geo.rotateX(-Math.PI / 2);
    const posAttr = geo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);

    const meadowLow = new THREE.Color(
      theme.id === "sunset" ? "#8a6829" : theme.isNight ? "#0d262b" : theme.id === "alpine" ? "#2f754c" : "#447a20"
    );
    const meadowHigh = new THREE.Color(
      theme.id === "sunset" ? "#c28734" : theme.isNight ? "#123b40" : theme.id === "alpine" ? "#4a9966" : "#6ca633"
    );
    const hillCrown = new THREE.Color(
      theme.id === "sunset" ? "#d9a043" : theme.isNight ? "#1a5659" : theme.id === "alpine" ? "#6eb87f" : "#8dbd3e"
    );
    const sandDry = new THREE.Color(
      theme.id === "sunset" ? "#d49b6a" : theme.isNight ? "#1e2e3d" : theme.id === "alpine" ? "#b8b099" : "#d9b77c"
    );
    const sandWet = new THREE.Color(
      theme.id === "sunset" ? "#855e3d" : theme.isNight ? "#11202e" : theme.id === "alpine" ? "#68706e" : "#8d7850"
    );
    const seabed = new THREE.Color(
      theme.isNight ? "#081c28" : "#1f4e59"
    );
    const tmpCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const h = getTerrainHeight(vx, vz);
      posAttr.setY(i, h);

      const coast = getIslandCoastRatio(vx, vz);
      const organicNoise = Math.sin(vx * 0.085) * Math.cos(vz * 0.085) * 0.5 + 0.5;
      const fineNoise = Math.sin(vx * 0.23 + vz * 0.17) * 0.5 + 0.5;

      if (h < -0.52) {
        const t = THREE.MathUtils.clamp((-h - 0.52) / 1.2, 0, 1);
        tmpCol.copy(sandWet).lerp(seabed, t);
      } else if (h < -0.02 || coast > 0.915) {
        const beachT = THREE.MathUtils.clamp(
          Math.max(coast > 0.915 ? (coast - 0.915) / 0.08 : 0, h < -0.02 ? (-h - 0.02) / 0.5 : 0),
          0,
          1
        );
        const rimBlend = coast > 0.915 ? THREE.MathUtils.smoothstep(coast, 0.905, 0.935) : THREE.MathUtils.smoothstep(-h, -0.02, 0.08);
        tmpCol.copy(meadowLow).lerp(sandDry, Math.max(0.55, rimBlend)).lerp(sandWet, beachT * 0.65);
      } else {
        tmpCol.copy(meadowLow).lerp(meadowHigh, organicNoise * 0.72 + fineNoise * 0.28);
        if (h > 0.35) {
          tmpCol.lerp(hillCrown, THREE.MathUtils.clamp((h - 0.35) / 3.2, 0, 0.85));
        }
      }

      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [theme.id, theme.isNight]);

  const physics = useMemo(() => {
    const world = new RAPIER.World({ x: 0, y: -20, z: 0 });
    world.timestep = FIXED_DT;

    // Real Rapier3D heightfield collider dipping smoothly into all 4 lakes & rising into natural hills + sloping island beach!
    const subdiv = 144;
    const rows = subdiv + 1;
    const heights = new Float32Array(rows * rows);
    for (let ix = 0; ix < rows; ix++) {
      const wx = (ix / subdiv - 0.5) * 320;
      for (let iz = 0; iz < rows; iz++) {
        const wz = (iz / subdiv - 0.5) * 320;
        heights[iz + ix * rows] = getTerrainHeight(wx, wz);
      }
    }
    world.createCollider(
      RAPIER.ColliderDesc.heightfield(subdiv, subdiv, heights, { x: 320, y: 1, z: 320 })
        .setFriction(0.0)
        .setRestitution(0.05)
    );

    // NO hard border seawall boxes! Island slopes organically into endless ocean with surf drag & gentle return current.

    [
      [-9.5, -9.5],
      [9.5, -9.5],
      [-9.5, 9.5],
      [9.5, 9.5],
    ].forEach(([bx, bz]) => {
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(0.65, 0.35).setTranslation(bx, 0.65, bz)
      );
    });

    // Central Plaza Fountain solid cylinder collider
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(2.2, 4.1).setTranslation(0, 2.2, 0)
    );

    [
      ...BUILDING_COLLIDERS,
      ...SCENERY_COLLIDERS,
      ...ACTIVITY_COLLIDERS,
      ...TRACK_COLLIDERS,
      ...LANDMARK_COLLIDERS,
      ...BILLBOARD_COLLIDERS,
    ].forEach((bc) => {
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(
            bc.halfExtents[0],
            bc.halfExtents[1],
            bc.halfExtents[2]
          ).setTranslation(bc.pos[0], bc.pos[1], bc.pos[2])
        );
      }
    );

    const tmpEuler = new THREE.Euler();
    const tmpQuat = new THREE.Quaternion();
    RAMPS.forEach((r) => {
      tmpEuler.set(...r.rot);
      tmpQuat.setFromEuler(tmpEuler);
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(r.size[0] / 2, r.size[1] / 2, r.size[2] / 2)
          .setTranslation(r.pos[0], r.pos[1], r.pos[2])
          .setRotation({ x: tmpQuat.x, y: tmpQuat.y, z: tmpQuat.z, w: tmpQuat.w })
          .setFriction(0.0)
      );
    });

    PARK_TREES.forEach((t) => {
      const ty = getTerrainHeight(t.pos[0], t.pos[1]);
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(1.4, 0.4 * t.scale).setTranslation(t.pos[0], ty + 1.4, t.pos[1])
      );
    });

    STREET_LAMPS.forEach(([lx, lz]) => {
      const ly = getTerrainHeight(lx, lz);
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(2.2, 0.3).setTranslation(lx, ly + 2.2, lz)
      );
    });

    BOULDERS.forEach((rock) => {
      const ry = getTerrainHeight(rock.pos[0], rock.pos[1]);
      world.createCollider(
        RAPIER.ColliderDesc.ball(rock.radius).setTranslation(
          rock.pos[0],
          ry + rock.radius * 0.6,
          rock.pos[1]
        )
      );
    });

    const chassisBody = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...SPAWN_POS)
        .setLinearDamping(0.24)
        .setAngularDamping(0.55)
        .setCanSleep(false)
    );
    // Low COM collider offsets weight toward the ground for Bruno-style planted cornering
    const chassisCollider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.85, 0.28, 1.5)
        .setTranslation(0, -0.08, 0)
        .setDensity(200)
        .setFriction(0.0)
        .setRestitution(0.05),
      chassisBody
    );

    const vehicle = world.createVehicleController(chassisBody);
    vehicle.setIndexForwardAxis = 2;
    vehicle.indexUpAxis = 1;

    WHEEL_COORDS.forEach(([x, y, z], idx) => {
      vehicle.addWheel(
        { x, y, z },
        { x: 0, y: -1, z: 0 },
        { x: -1, y: 0, z: 0 },
        0.42,
        0.435
      );
      vehicle.setWheelSuspensionStiffness(idx, 48);
      vehicle.setWheelSuspensionCompression(idx, 4.8);
      vehicle.setWheelSuspensionRelaxation(idx, 3.2);
      vehicle.setWheelMaxSuspensionForce(idx, 100000);
      vehicle.setWheelMaxSuspensionTravel(idx, 0.3);
      vehicle.setWheelFrictionSlip(idx, 3.5);
      vehicle.setWheelSideFrictionStiffness(idx, 1.45);
    });

    const soccerBody = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...SOCCER_START)
        .setLinearDamping(0.32)
        .setAngularDamping(0.4)
        .setCanSleep(false)
    );
    world.createCollider(
      RAPIER.ColliderDesc.ball(0.85).setDensity(1.5).setRestitution(0.82).setFriction(0.35),
      soccerBody
    );

    const propBodies: Record<string, RAPIER.RigidBody> = {};
    const qRot = new THREE.Quaternion();
    DYNAMIC_PROPS.forEach((p) => {
      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...p.position)
        .setLinearDamping(0.25)
        .setAngularDamping(0.35);
      if (p.rotY) {
        qRot.setFromAxisAngle(Y_AXIS, p.rotY);
        rbDesc.setRotation({ x: qRot.x, y: qRot.y, z: qRot.z, w: qRot.w });
      }
      const rb = world.createRigidBody(rbDesc);
      const colDesc =
        p.type === "crate" || p.type === "bomb"
          ? RAPIER.ColliderDesc.cuboid(0.5, 0.5, 0.5).setDensity(p.type === "bomb" ? 9 : 14)
          : p.type === "letter"
          ? RAPIER.ColliderDesc.cuboid(0.58, 0.58, 0.58).setDensity(8)
          : p.type === "domino"
          ? RAPIER.ColliderDesc.cuboid(0.15, 0.9, 0.48).setDensity(6)
          : p.type === "brick"
          ? RAPIER.ColliderDesc.cuboid(0.55, 0.35, 0.85).setDensity(3.2)
          : p.type === "fence"
          ? RAPIER.ColliderDesc.cuboid(0.9, 0.4, 0.1).setDensity(2.2)
          : p.type === "pin"
          ? RAPIER.ColliderDesc.cylinder(0.6, 0.2).setDensity(4)
          : p.type === "barrel"
          ? RAPIER.ColliderDesc.cylinder(0.56, 0.4).setDensity(7)
          : RAPIER.ColliderDesc.cylinder(0.45, 0.32).setDensity(5);
      world.createCollider(colDesc.setFriction(0.45).setRestitution(0.15), rb);
      propBodies[p.id] = rb;
    });

    const filterChassis = (collider: RAPIER.Collider) => collider.handle !== chassisCollider.handle;

    return { world, vehicle, chassisBody, soccerBody, filterChassis, propBodies };
  }, []);

  useEffect(() => {
    return () => {
      try {
        physics.world.free();
      } catch {
        // Ignore strict mode teardown
      }
    };
  }, [physics]);

  const yawQuatTmp = useMemo(() => new THREE.Quaternion(), []);

  const resetPropsByType = (types: DynamicPropSpec["type"][]) => {
    const { propBodies } = physics;
    DYNAMIC_PROPS.filter((p) => types.includes(p.type)).forEach((p) => {
      const b = propBodies[p.id];
      if (!b) return;
      b.setTranslation({ x: p.position[0], y: p.position[1], z: p.position[2] }, true);
      b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      b.setAngvel({ x: 0, y: 0, z: 0 }, true);
      if (p.rotY) {
        yawQuatTmp.setFromAxisAngle(Y_AXIS, p.rotY);
        b.setRotation({ x: yawQuatTmp.x, y: yawQuatTmp.y, z: yawQuatTmp.z, w: yawQuatTmp.w }, true);
      } else {
        b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      }
    });
  };

  const applyRadialBlast = () => {
    const { propBodies } = physics;
    const epicX = 74.0;
    const epicZ = 44.0;
    DYNAMIC_PROPS.forEach((p) => {
      if (
        p.type === "bomb" ||
        p.type === "barrel" ||
        p.type === "crate" ||
        p.type === "domino" ||
        p.type === "fence" ||
        p.type === "brick"
      ) {
        const b = propBodies[p.id];
        if (!b) return;
        const t = b.translation();
        const dist = Math.hypot(t.x - epicX, t.z - epicZ);
        if (dist < 14 || p.type === "bomb" || p.type === "barrel") {
          const dx = t.x - epicX || (Math.random() - 0.5);
          const dz = t.z - epicZ || (Math.random() - 0.5);
          const len = Math.max(0.6, Math.hypot(dx, dz));
          const power = p.type === "barrel" ? 36 : 28;
          b.wakeUp();
          b.applyImpulse(
            {
              x: (dx / len) * power + (Math.random() - 0.5) * 10,
              y: power * 0.95 + Math.random() * 14,
              z: (dz / len) * power + (Math.random() - 0.5) * 10,
            },
            true
          );
          b.applyTorqueImpulse(
            {
              x: (Math.random() - 0.5) * 20,
              y: (Math.random() - 0.5) * 20,
              z: (Math.random() - 0.5) * 20,
            },
            true
          );
        }
      }
    });

    shakeTraumaRef.current = 0.85;
    vfxRef.current?.triggerExplosion([epicX, 0.35, epicZ]);
    vfxRef.current?.triggerConfetti([epicX, 1.8, epicZ], 35);
  };

  useEffect(() => {
    if (hornSignal === 0) return;
    const cp = physics.chassisBody.translation();
    vfxRef.current?.triggerHornPulse([cp.x, 0.28, cp.z]);
    DYNAMIC_PROPS.forEach((p) => {
      if (p.type === "cone" || p.type === "pin" || p.type === "fence") {
        const b = physics.propBodies[p.id];
        if (!b) return;
        const bp = b.translation();
        const dist = Math.hypot(bp.x - cp.x, bp.z - cp.z);
        if (dist < 5.0 && dist > 0.2) {
          b.wakeUp();
          b.applyImpulse(
            { x: ((bp.x - cp.x) / dist) * 5.5, y: 4.5, z: ((bp.z - cp.z) / dist) * 5.5 },
            true
          );
        }
      }
    });
  }, [hornSignal, physics]);

  // Hydraulic Car Bunny-Hop / Flip (F key) inspired by PhysicsVehicle.flip.jump()
  useEffect(() => {
    if (hopSignal === 0) return;
    const { chassisBody } = physics;
    const m = chassisBody.mass();
    chassisBody.wakeUp();
    chassisBody.applyImpulse({ x: 0, y: 6.8 * m, z: 0 }, true);
    soundEngine.playSuspensionTap();
  }, [hopSignal, physics]);

  useEffect(() => {
    if (resetSignal === 0) return;
    const { chassisBody } = physics;
    chassisBody.setTranslation({ x: RESET_POS[0], y: RESET_POS[1], z: RESET_POS[2] }, true);
    chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    chassisBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    nitroRef.current = 100;
    onNitroChange(100);
    prevVelRef.current.set(0, 0, 0);
  }, [resetSignal, physics, onNitroChange]);

  useEffect(() => {
    if (resetBlocksSignal === 0) return;
    resetPropsByType(["crate", "cone", "pin", "letter", "domino", "bomb", "barrel", "fence", "brick"]);
    const { soccerBody } = physics;
    soccerBody.setTranslation({ x: SOCCER_START[0], y: SOCCER_START[1], z: SOCCER_START[2] }, true);
    soccerBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    soccerBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetBlocksSignal]);

  useEffect(() => {
    if (explodeSignal === 0) return;
    applyRadialBlast();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [explodeSignal]);

  useEffect(() => {
    if (!teleportTarget) return;
    const { chassisBody } = physics;
    // Clear any held/sticky driving inputs immediately on fast travel
    controlsRef.current = { forward: false, backward: false, left: false, right: false, boost: false, brake: false };
    pointerSteerRef.current.active = false;
    yawQuatTmp.setFromAxisAngle(Y_AXIS, teleportTarget.yaw ?? 0);
    chassisBody.setTranslation(
      { x: teleportTarget.pos[0], y: teleportTarget.pos[1], z: teleportTarget.pos[2] },
      true
    );
    chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    chassisBody.setRotation(
      { x: yawQuatTmp.x, y: yawQuatTmp.y, z: yawQuatTmp.z, w: yawQuatTmp.w },
      true
    );
    prevVelRef.current.set(0, 0, 0);
    onTeleportHandled();
  }, [teleportTarget, physics, onTeleportHandled, yawQuatTmp, controlsRef, pointerSteerRef]);

  const cameraTargetPos = useMemo(() => new THREE.Vector3(), []);
  const cameraLookAt = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new THREE.Vector3(), []);
  const localUpVec = useMemo(() => new THREE.Vector3(), []);
  const velVec = useMemo(() => new THREE.Vector3(), []);
  const chassisPosVec = useMemo(() => new THREE.Vector3(), []);
  const chassisQuat = useMemo(() => new THREE.Quaternion(), []);
  const wheelLocalPos = useMemo(() => new THREE.Vector3(), []);
  const qSteer = useMemo(() => new THREE.Quaternion(), []);
  const qSpin = useMemo(() => new THREE.Quaternion(), []);
  const eulerTmp = useMemo(() => new THREE.Euler(), []);
  const pointerRay = useMemo(() => new THREE.Raycaster(), []);
  const pointerGroundPt = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { world, vehicle, chassisBody, soccerBody, filterChassis, propBodies } = physics;
    const ctrl = controlsRef.current;

    if (explodeCooldownRef.current > 0) explodeCooldownRef.current -= dt;
    if (rebuildCooldownRef.current > 0) rebuildCooldownRef.current -= dt;
    if (resetPinsCooldownRef.current > 0) resetPinsCooldownRef.current -= dt;
    if (coreCooldownRef.current > 0) coreCooldownRef.current -= dt;
    if (hoopCooldownRef.current > 0) hoopCooldownRef.current -= dt;
    if (trapCooldownRef.current > 0) trapCooldownRef.current -= dt;
    if (shakeTraumaRef.current > 0) shakeTraumaRef.current = Math.max(0, shakeTraumaRef.current - dt * 1.9);

    introZoomRef.current += (1.0 - introZoomRef.current) * Math.min(1, dt * 2.2);
    smoothedZoomRef.current += (targetZoomRef.current - smoothedZoomRef.current) * Math.min(1, dt * 8);

    const rot = chassisBody.rotation();
    chassisQuat.set(rot.x, rot.y, rot.z, rot.w);

    localUpVec.set(0, 1, 0).applyQuaternion(chassisQuat);
    if (localUpVec.y < 0.2) {
      const p = chassisBody.translation();
      chassisBody.setTranslation({ x: p.x, y: p.y + 1.0, z: p.z }, true);
      chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      chassisBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    }

    const pos = chassisBody.translation();
    if (boostPadTimerRef.current > 0) boostPadTimerRef.current -= dt;
    for (const bp of BOOST_PADS) {
      if (Math.hypot(pos.x - bp.pos[0], pos.z - bp.pos[2]) < 3.4) {
        if (boostPadTimerRef.current <= 0) {
          soundEngine.playBoostPad();
          vfxRef.current?.triggerConfetti([bp.pos[0], 0.8, bp.pos[2]], 18);
          nitroRef.current = Math.min(100, nitroRef.current + 35);
        }
        boostPadTimerRef.current = 1.5;
      }
    }
    const padBoostActive = boostPadTimerRef.current > 0;

    forwardVec.set(0, 0, -1).applyQuaternion(chassisQuat);
    const linVel = chassisBody.linvel();
    velVec.set(linVel.x, linVel.y, linVel.z);

    const speedDelta = prevVelRef.current.distanceTo(velVec);
    const nowMs = performance.now();
    if (speedDelta > 2.8 && nowMs - lastHitTimeRef.current > 190) {
      lastHitTimeRef.current = nowMs;
      if (speedDelta > 4.2) {
        soundEngine.playCrashSound(speedDelta);
      } else {
        soundEngine.playImpact(speedDelta);
      }
      shakeTraumaRef.current = Math.max(shakeTraumaRef.current, Math.min(0.58, speedDelta * 0.05));
    }
    prevVelRef.current.copy(velVec);

    const signedForwardSpeed = forwardVec.dot(velVec);
    const absSpeed = Math.abs(signedForwardSpeed);
    const kmh = Math.round(absSpeed * 3.6);

    if (!firstDrivenRef.current && (ctrl.forward || ctrl.backward || pointerSteerRef.current.active || kmh > 3)) {
      firstDrivenRef.current = true;
      onFirstDrive();
    }

    // Blend Keyboard + Bruno-style Click & Drag Ground Pointer Steering
    let ptrForward = false;
    let ptrBackward = false;
    let ptrSteer = 0;
    if (pointerSteerRef.current.active) {
      pointerRay.setFromCamera(pointerSteerRef.current.ndc, camera);
      if (pointerRay.ray.intersectPlane(GROUND_PLANE, pointerGroundPt)) {
        const dx = pointerGroundPt.x - pos.x;
        const dz = pointerGroundPt.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 1.8) {
          const dirX = dx / dist;
          const dirZ = dz / dist;
          const fwdDot = forwardVec.x * dirX + forwardVec.z * dirZ;
          const crossY = forwardVec.z * dirX - forwardVec.x * dirZ;
          if (fwdDot < -0.55 && dist < 8) {
            ptrBackward = true;
            ptrSteer = THREE.MathUtils.clamp(-crossY * 1.4, -1, 1);
          } else {
            ptrForward = true;
            ptrSteer = THREE.MathUtils.clamp(crossY * 1.8, -1, 1);
          }
        }
      }
    }

    const countdownLocked = raceCountdown !== null && raceCountdown > 0;
    const throttleForward = !countdownLocked && (ctrl.forward || ptrForward || padBoostActive);
    const throttleBackward = !countdownLocked && (ctrl.backward || ptrBackward);

    const maxSteer = kmh > 48 ? 0.22 : kmh > 25 ? 0.3 : 0.38;
    const keySteer = (ctrl.left ? 1 : 0) - (ctrl.right ? 1 : 0);
    const combinedSteer = keySteer !== 0 ? keySteer : ptrSteer;
    const targetSteer = combinedSteer * maxSteer;
    currentSteerRef.current += (targetSteer - currentSteerRef.current) * Math.min(1, dt * 6.5);
    vehicle.setWheelSteering(0, currentSteerRef.current);
    vehicle.setWheelSteering(1, currentSteerRef.current);
    if (Math.abs(currentSteerRef.current - visualSteer) > 0.03) {
      setVisualSteer(currentSteerRef.current);
    }

    const canManualBoost = ctrl.boost && nitroRef.current > 2 && (throttleForward || absSpeed > 2);
    const isBoost = !countdownLocked && (padBoostActive || canManualBoost);
    if (canManualBoost && !padBoostActive) {
      nitroRef.current = Math.max(0, nitroRef.current - dt * 15);
    } else {
      const recharge = ctrl.brake && absSpeed > 3 ? 22 : 12;
      nitroRef.current = Math.min(100, nitroRef.current + dt * recharge);
    }
    const roundedNitro = Math.round(nitroRef.current);
    if (Math.abs(roundedNitro - lastReportedNitroRef.current) >= 2) {
      lastReportedNitroRef.current = roundedNitro;
      onNitroChange(roundedNitro);
    }

    // Bruno PhysicsVehicle overflow-speed smooth force curve (80 km/h norm, 98 km/h boost)
    const maxEngine = isBoost ? -1360 : -960;
    const speedLimit = isBoost ? 27.2 : 22.22;
    const overflowSpeed = Math.max(0, absSpeed - speedLimit);
    let brakeForce = 0;
    let engineForce = 0;
    let nextGear: "D" | "R" | "N" | "BRK" = "N";
    let brakingVisual = false;

    if (ctrl.brake || countdownLocked) {
      brakingVisual = true;
      nextGear = "BRK";
      vehicle.setWheelBrake(0, 44);
      vehicle.setWheelBrake(1, 44);
      vehicle.setWheelBrake(2, 54);
      vehicle.setWheelBrake(3, 54);
      vehicle.setWheelFrictionSlip(2, weather === "rain" ? 1.3 : 1.7);
      vehicle.setWheelFrictionSlip(3, weather === "rain" ? 1.3 : 1.7);
      for (let i = 0; i < 4; i++) vehicle.setWheelEngineForce(i, 0);
    } else {
      const drySlip = weather === "rain" ? 2.9 : 3.5;
      vehicle.setWheelFrictionSlip(2, drySlip);
      vehicle.setWheelFrictionSlip(3, drySlip);

      if (throttleForward) {
        if (signedForwardSpeed < -0.6) {
          brakeForce = 46;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = maxEngine / (1 + overflowSpeed * 1.45);
          nextGear = "D";
        }
      } else if (throttleBackward) {
        if (signedForwardSpeed > 0.6) {
          brakeForce = 46;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < 8.5 ? 760 : 0;
          nextGear = "R";
        }
      } else {
        // Real-world brisk engine braking / coast deceleration when releasing throttle
        brakeForce = 14.5;
        nextGear = absSpeed < 0.4 ? "N" : signedForwardSpeed > 0 ? "D" : "R";
      }

      for (let i = 0; i < 4; i++) {
        vehicle.setWheelEngineForce(i, engineForce);
        vehicle.setWheelBrake(i, brakeForce);
      }
    }

    const activeBoostVisual = isBoost && throttleForward;
    if (activeBoostVisual !== isBoosting) setIsBoosting(activeBoostVisual);
    if (brakingVisual !== isBraking) setIsBraking(brakingVisual);
    if ((nextGear === "R") !== isReversing) setIsReversing(nextGear === "R");
    if (nextGear !== lastGearRef.current) {
      lastGearRef.current = nextGear;
      onGearChange(nextGear);
    }

    accumulatorRef.current = Math.min(accumulatorRef.current + dt, FIXED_DT * 4);
    while (accumulatorRef.current >= FIXED_DT) {
      vehicle.updateVehicle(FIXED_DT, undefined, undefined, filterChassis);
      world.step();
      accumulatorRef.current -= FIXED_DT;
    }

    const finalPos = chassisBody.translation();
    const finalRot = chassisBody.rotation();
    chassisPosVec.set(finalPos.x, finalPos.y, finalPos.z);
    chassisQuat.set(finalRot.x, finalRot.y, finalRot.z, finalRot.w);
    forwardVec.set(0, 0, -1).applyQuaternion(chassisQuat);
    eulerTmp.setFromQuaternion(chassisQuat, "YXZ");

    if (chassisGroupRef.current) {
      chassisGroupRef.current.position.copy(chassisPosVec);
      chassisGroupRef.current.quaternion.copy(chassisQuat);
    }

    let inContact = false;
    for (let i = 0; i < 4; i++) {
      if (vehicle.wheelIsInContact(i)) inContact = true;
      const wheelGroup = wheelRefs.current[i];
      if (!wheelGroup) continue;
      const suspLen = vehicle.wheelSuspensionLength(i) ?? 0.42;
      const [wx, wy, wz] = WHEEL_COORDS[i];
      const targetWheelY = wy - suspLen;
      wheelSmoothYRef.current[i] +=
        (targetWheelY - wheelSmoothYRef.current[i]) * Math.min(1, dt * 26);

      wheelLocalPos
        .set(wx, wheelSmoothYRef.current[i], wz)
        .applyQuaternion(chassisQuat)
        .add(chassisPosVec);
      wheelGroup.position.copy(wheelLocalPos);

      const steerAngle = vehicle.wheelSteering(i) ?? 0;
      const spinAngle = vehicle.wheelRotation(i) ?? 0;
      qSteer.setFromAxisAngle(Y_AXIS, steerAngle);
      qSpin.setFromAxisAngle(X_AXIS, spinAngle);
      wheelGroup.quaternion.copy(chassisQuat).multiply(qSteer).multiply(qSpin);
    }

    // Trigger Bruno Intro Ground Reveal Wave once car lands on spawn springs!
    if (!introRevealedRef.current && inContact) {
      introRevealedRef.current = true;
      soundEngine.playSuspensionTap();
      vfxRef.current?.triggerReveal([finalPos.x, 0.06, finalPos.z]);
    }

    // Track Air Time, 360° Flip Bonus & Aerial Stunt Hoops
    if (!inContact && finalPos.y > 1.32) {
      if (airStartRef.current === null) {
        airStartRef.current = nowMs;
        airRotAccumRef.current = 0;
        lastAirEulerXRef.current = eulerTmp.x;
      } else {
        let dPitch = eulerTmp.x - lastAirEulerXRef.current;
        if (dPitch > Math.PI) dPitch -= Math.PI * 2;
        if (dPitch < -Math.PI) dPitch += Math.PI * 2;
        airRotAccumRef.current += Math.abs(dPitch);
        lastAirEulerXRef.current = eulerTmp.x;
      }
    } else if (inContact && airStartRef.current !== null) {
      const airSec = (nowMs - airStartRef.current) / 1000;
      const rotTotal = airRotAccumRef.current;
      airStartRef.current = null;
      airRotAccumRef.current = 0;
      if (rotTotal > 4.6) {
        soundEngine.playFanfare();
        vfxRef.current?.triggerConfetti([finalPos.x, 1.4, finalPos.z], 45);
        onStuntFlip();
      } else if (airSec > 0.36) {
        soundEngine.playOrb();
        vfxRef.current?.triggerConfetti([finalPos.x, 1.0, finalPos.z], 26);
        onStuntAir(airSec);
      }
    }

    if (hoopCooldownRef.current <= 0) {
      for (const h of AERIAL_HOOPS) {
        if (Math.hypot(finalPos.x - h.pos[0], finalPos.z - h.pos[2]) < 2.2 && Math.abs(finalPos.y - h.pos[1]) < 1.8) {
          hoopCooldownRef.current = 1.4;
          soundEngine.playFanfare();
          vfxRef.current?.triggerConfetti(h.pos, 48);
          onHoopCleared(h.id);
          break;
        }
      }
    }

    // Soccer Ball & Goal Sensor
    const sp = soccerBody.translation();
    const sr = soccerBody.rotation();
    if (soccerMeshRef.current) {
      soccerMeshRef.current.position.set(sp.x, sp.y, sp.z);
      soccerMeshRef.current.quaternion.set(sr.x, sr.y, sr.z, sr.w);
    }
    if (goalResetTimerRef.current > 0) {
      goalResetTimerRef.current -= dt;
      if (goalResetTimerRef.current <= 0) {
        soccerBody.setTranslation({ x: SOCCER_START[0], y: 1.2, z: SOCCER_START[2] }, true);
        soccerBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
        soccerBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
    } else if (
      sp.x < GOAL_BOX.xMax &&
      sp.x > GOAL_BOX.xMin &&
      Math.abs(sp.z - GOAL_BOX.zCenter) < GOAL_BOX.zHalf
    ) {
      goalResetTimerRef.current = 1.6;
      soundEngine.playGoal();
      soundEngine.playConfettiPop();
      vfxRef.current?.triggerConfetti([-87.5, 2.0, 42.0], 60);
      onGoalScored();
    }

    // Interactive Floor Pads
    if (
      explodeCooldownRef.current <= 0 &&
      Math.hypot(finalPos.x - ACTIVITY_TRIGGERS.explodePad.pos[0], finalPos.z - ACTIVITY_TRIGGERS.explodePad.pos[2]) <
        ACTIVITY_TRIGGERS.explodePad.radius
    ) {
      explodeCooldownRef.current = 1.5;
      onTriggerExplosion();
    }
    if (
      rebuildCooldownRef.current <= 0 &&
      Math.hypot(finalPos.x - ACTIVITY_TRIGGERS.rebuildPad.pos[0], finalPos.z - ACTIVITY_TRIGGERS.rebuildPad.pos[2]) <
        ACTIVITY_TRIGGERS.rebuildPad.radius
    ) {
      rebuildCooldownRef.current = 1.5;
      soundEngine.playZoneDiscover();
      onTriggerRebuild();
    }
    if (
      resetPinsCooldownRef.current <= 0 &&
      Math.hypot(finalPos.x - ACTIVITY_TRIGGERS.resetPinsPad.pos[0], finalPos.z - ACTIVITY_TRIGGERS.resetPinsPad.pos[2]) <
        ACTIVITY_TRIGGERS.resetPinsPad.radius
    ) {
      resetPinsCooldownRef.current = 1.5;
      soundEngine.playOrb();
      resetPropsByType(["pin"]);
    }
    if (
      coreCooldownRef.current <= 0 &&
      Math.hypot(finalPos.x - ACTIVITY_TRIGGERS.corePad.pos[0], finalPos.z - ACTIVITY_TRIGGERS.corePad.pos[2]) <
        ACTIVITY_TRIGGERS.corePad.radius
    ) {
      coreCooldownRef.current = 1.5;
      soundEngine.playZoneDiscover();
      vfxRef.current?.triggerConfetti([18.0, 2.4, -18.0], 24);
      onCorePing();
    }
    if (
      trapCooldownRef.current <= 0 &&
      kmh > 10 &&
      finalPos.x > 114 &&
      finalPos.x < 130 &&
      Math.abs(finalPos.z + 8) < 5.0
    ) {
      trapCooldownRef.current = 2.0;
      soundEngine.playSpeedTrap();
      vfxRef.current?.triggerConfetti([132.0, 2.8, -8.0], 25);
      onTrapSpeed(kmh);
    }

    let smashedCount = 0;
    let pinsDownCount = 0;
    for (const prop of DYNAMIC_PROPS) {
      const body = propBodies[prop.id];
      const mesh = propMeshRefs.current[prop.id];
      if (body && mesh) {
        const bp = body.translation();
        const br = body.rotation();
        mesh.position.set(bp.x, bp.y, bp.z);
        mesh.quaternion.set(br.x, br.y, br.z, br.w);
        const moved = Math.hypot(bp.x - prop.position[0], bp.z - prop.position[2]);
        if (
          prop.type === "crate" ||
          prop.type === "letter" ||
          prop.type === "pin" ||
          prop.type === "bomb" ||
          prop.type === "domino" ||
          prop.type === "fence"
        ) {
          if (moved > 0.65 || bp.y < prop.position[1] - 0.3) {
            smashedCount++;
            if (prop.type === "pin") pinsDownCount++;
          }
        }
      }
    }
    if (smashedCount !== lastSmashedRef.current) {
      lastSmashedRef.current = smashedCount;
      onBlocksSmashedChange(smashedCount);
    }
    if (pinsDownCount !== lastPinsRef.current) {
      if (pinsDownCount > lastPinsRef.current && lastPinsRef.current >= 0) {
        if (pinsDownCount === 10) {
          soundEngine.playStrike();
          soundEngine.playConfettiPop();
          vfxRef.current?.triggerConfetti([46, 1.5, -70], 65);
          onStrikeScored();
        } else {
          soundEngine.playWoodTap(pinsDownCount);
        }
      }
      lastPinsRef.current = pinsDownCount;
      onPinsDownChange(pinsDownCount);
      onPinsCurrentChange(pinsDownCount);
    }

    // Track cumulative distance driven (meters -> +1 XP / meter!)
    if (!lastDistSampleRef.current) {
      lastDistSampleRef.current = { x: finalPos.x, z: finalPos.z };
    } else {
      const stepD = Math.hypot(finalPos.x - lastDistSampleRef.current.x, finalPos.z - lastDistSampleRef.current.z);
      lastDistSampleRef.current.x = finalPos.x;
      lastDistSampleRef.current.z = finalPos.z;
      if (stepD > 0.01 && stepD < 8.0) {
        distAccumRef.current += stepD;
        if (distAccumRef.current >= 2.0) {
          const whole = Math.floor(distAccumRef.current);
          distAccumRef.current -= whole;
          onDistanceDelta(whole);
        }
      }
    }

    // Update shared carPosRef for Bruno-style reactive grass flattening & island-wide weather field
    carPosRef.current.set(finalPos.x, finalPos.y, finalPos.z);
    vfxRef.current?.updateWeatherCenter(finalPos.x, finalPos.z);

    // Real Water Physics: drag, gentle buoyancy & splashes in ALL 4 lakes + coastal ocean surf return current (no hard walls!)
    const waterDepth = getWaterDepthAt(finalPos.x, finalPos.z);
    const coastRatio = getIslandCoastRatio(finalPos.x, finalPos.z);
    if (waterDepth > 0.08 && finalPos.y < 1.15) {
      const lv = chassisBody.linvel();
      const drag = Math.max(0.25, 1.0 - dt * (1.7 + waterDepth * 1.45));
      chassisBody.setLinvel({ x: lv.x * drag, y: lv.y, z: lv.z * drag }, true);
      if (finalPos.y < 0.25) {
        chassisBody.applyImpulse(
          { x: 0, y: chassisBody.mass() * 8.5 * dt * Math.min(1, waterDepth), z: 0 },
          true
        );
      }
      if (absSpeed > 1.6 && state.clock.elapsedTime - lastSplashTimeRef.current > 0.16) {
        lastSplashTimeRef.current = state.clock.elapsedTime;
        const surfY = coastRatio > 0.96 ? -0.45 : -0.02;
        vfxRef.current?.triggerWaterSplash([finalPos.x, surfY, finalPos.z], Math.min(1.6, absSpeed / 8));
        soundEngine.playWaterSplash();
      }
    }
    // Universal safety net: recover immediately if car ever slips beneath terrain or off the +-160m heightfield!
    if (finalPos.y < -3.5) {
      chassisBody.setTranslation({ x: RESET_POS[0], y: 3.2, z: RESET_POS[2] }, true);
      chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      chassisBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      controlsRef.current = { forward: false, backward: false, left: false, right: false, boost: false, brake: false };
      pointerSteerRef.current.active = false;
      prevVelRef.current.set(0, 0, 0);
      lastDistSampleRef.current = { x: RESET_POS[0], z: RESET_POS[2] };
      onSeaReset();
    }

    // Natural ocean tide pushback + full restart respawn BEFORE reaching +-160m heightfield edge!
    const nearEdge = Math.abs(finalPos.x) > 153 || Math.abs(finalPos.z) > 153;
    if ((coastRatio > 1.055 || nearEdge) && nowMs - lastSeaResetMsRef.current > 1800) {
      lastSeaResetMsRef.current = nowMs;
      chassisBody.setTranslation({ x: RESET_POS[0], y: 3.2, z: RESET_POS[2] }, true);
      chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      chassisBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      controlsRef.current = { forward: false, backward: false, left: false, right: false, boost: false, brake: false };
      pointerSteerRef.current.active = false;
      prevVelRef.current.set(0, 0, 0);
      lastDistSampleRef.current = { x: RESET_POS[0], z: RESET_POS[2] };
      soundEngine.playWaterSplash();
      soundEngine.playError();
      onSeaReset();
    } else if (coastRatio > 1.015) {
      const distC = Math.max(1, Math.hypot(finalPos.x, finalPos.z));
      const strength = Math.min(28, (coastRatio - 1.015) * 240);
      chassisBody.applyImpulse(
        {
          x: (-finalPos.x / distC) * chassisBody.mass() * strength * dt,
          y: 0,
          z: (-finalPos.z / distC) * chassisBody.mass() * strength * dt,
        },
        true
      );
    }

    const rDist = Math.hypot(finalPos.x, finalPos.z);
    const onInnerRing = rDist >= 33.0 && rDist <= 39.0;
    const isOffRoad =
      Math.abs(finalPos.x) > 5.0 &&
      Math.abs(finalPos.z) > 5.0 &&
      !onInnerRing &&
      (rDist < 114.5 || rDist > 129.5);
    const isDrifting =
      inContact &&
      ((ctrl.brake && absSpeed > 3) || (Math.abs(currentSteerRef.current) > 0.24 && absSpeed > 9));

    if ((isDrifting || isBoost) && inContact && state.clock.elapsedTime - lastSkidTimeRef.current > 0.045) {
      lastSkidTimeRef.current = state.clock.elapsedTime;
      const rearL = wheelRefs.current[2]?.position;
      const rearR = wheelRefs.current[3]?.position;
      if (rearL) vfxRef.current?.addSkidMark([rearL.x, 0.024, rearL.z], eulerTmp.y, isOffRoad);
      if (rearR) vfxRef.current?.addSkidMark([rearR.x, 0.024, rearR.z], eulerTmp.y, isOffRoad);
    }

    // 3D Camera Speed Lines when Boosting / Fast Driving
    const speedStreakIntensity = isBoost || kmh > 55 ? Math.min(1, (kmh - 30) / 55) : 0;
    vfxRef.current?.updateSpeedStreaks(
      [finalPos.x, finalPos.y, finalPos.z],
      [forwardVec.x, forwardVec.y, forwardVec.z],
      speedStreakIntensity
    );

    soundEngine.updateDrivingAudio(
      kmh,
      throttleForward || throttleBackward,
      isBoost,
      isDrifting,
      isOffRoad
    );

    for (const orb of COLLECTIBLE_ORBS) {
      if (collectedOrbs.has(orb.id)) continue;
      const mesh = orbMeshRefs.current[orb.id];
      if (mesh) {
        mesh.rotation.y += dt * 2.4;
        mesh.position.y =
          orb.position[1] + Math.sin(state.clock.elapsedTime * 3 + orb.position[0]) * 0.22;
      }
      if (Math.hypot(finalPos.x - orb.position[0], finalPos.z - orb.position[2]) < 2.6) {
        vfxRef.current?.triggerConfetti([orb.position[0], 1.5, orb.position[2]], 22);
        onCollectOrb(orb.id);
      }
    }

    if (dustMeshRef.current) {
      if ((absSpeed > 3.5 || isDrifting || isBoost || isOffRoad) && Math.random() < (isBoost ? 0.92 : 0.4)) {
        const p = dustPool[dustIndexRef.current % dustPool.length];
        dustIndexRef.current++;
        p.pos.set(
          finalPos.x - forwardVec.x * 1.3 + (Math.random() - 0.5) * 1.0,
          Math.max(0.18, finalPos.y - 0.35),
          finalPos.z - forwardVec.z * 1.3 + (Math.random() - 0.5) * 1.0
        );
        p.vel.set((Math.random() - 0.5) * 1.3, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 1.3);
        p.life = 1.0;
      }

      for (let i = 0; i < dustPool.length; i++) {
        const p = dustPool[i];
        if (p.life > 0) {
          p.life -= dt * 2.2;
          p.pos.addScaledVector(p.vel, dt);
          const s = Math.max(0.01, p.life * (isBoost ? 0.36 : 0.24));
          dummyObj.position.copy(p.pos);
          dummyObj.scale.set(s, s, s);
        } else {
          dummyObj.position.set(0, -25, 0);
          dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        dummyObj.updateMatrix();
        dustMeshRef.current.setMatrixAt(i, dummyObj.matrix);
      }
      dustMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Smooth Intro Reveal Pull-Back + Mouse Wheel Zoom + Dynamic Velocity Pull-Back
    const zoomFactor = introZoomRef.current * smoothedZoomRef.current * (1 + Math.min(0.24, absSpeed * 0.009));
    const shakeMag = shakeTraumaRef.current * shakeTraumaRef.current * 0.65;
    const shakeX = Math.sin(state.clock.elapsedTime * 44) * shakeMag;
    const shakeY = Math.cos(state.clock.elapsedTime * 38) * shakeMag;

    if (cameraMode === "iso") {
      cameraTargetPos.set(
        finalPos.x + 14.5 * zoomFactor + shakeX,
        finalPos.y + 15.0 * zoomFactor + shakeY,
        finalPos.z + 14.5 * zoomFactor
      );
      camera.position.lerp(cameraTargetPos, 0.09);
      cameraLookAt.set(
        finalPos.x + forwardVec.x * 1.8,
        finalPos.y + 0.4,
        finalPos.z + forwardVec.z * 1.8
      );
    } else if (cameraMode === "action") {
      cameraTargetPos.set(
        finalPos.x - forwardVec.x * (6.8 * zoomFactor) + shakeX,
        finalPos.y + 3.2 * zoomFactor + shakeY,
        finalPos.z - forwardVec.z * (6.8 * zoomFactor)
      );
      camera.position.lerp(cameraTargetPos, 0.14);
      cameraLookAt.set(
        finalPos.x + forwardVec.x * 5.5,
        finalPos.y + 0.75,
        finalPos.z + forwardVec.z * 5.5
      );
    } else {
      const camDist = (10.2 + Math.min(3.0, absSpeed * 0.12)) * zoomFactor;
      cameraTargetPos.set(
        finalPos.x - forwardVec.x * camDist + 2.2 * zoomFactor + shakeX,
        finalPos.y + 5.6 * zoomFactor + shakeY,
        finalPos.z - forwardVec.z * camDist + 2.2 * zoomFactor
      );
      camera.position.lerp(cameraTargetPos, 0.09);
      cameraLookAt.set(
        finalPos.x + forwardVec.x * 3.0,
        finalPos.y + 0.65,
        finalPos.z + forwardVec.z * 3.0
      );
    }
    camera.lookAt(cameraLookAt);

    if (kmh !== lastSpeedRef.current) {
      lastSpeedRef.current = kmh;
      onSpeedChange(kmh);
    }

    if (state.clock.elapsedTime - lastMiniMapUpdateRef.current > 0.1) {
      lastMiniMapUpdateRef.current = state.clock.elapsedTime;
      onPositionChange([finalPos.x, finalPos.z], eulerTmp.y);
    }

    let activeZone: WorldZone | null = null;
    for (const z of WORLD_ZONES) {
      const tx = z.position[0] + z.triggerOffset[0];
      const tz = z.position[2] + z.triggerOffset[2];
      if (Math.hypot(finalPos.x - tx, finalPos.z - tz) < 5.2) {
        activeZone = z;
        break;
      }
    }
    const nextId = activeZone?.id ?? null;
    if (nextId !== lastZoneIdRef.current) {
      if (activeZone) {
        vfxRef.current?.triggerConfetti([finalPos.x, 1.4, finalPos.z], 24);
      }
      lastZoneIdRef.current = nextId;
      onZoneChange(activeZone);
    }

    let activePad: SocialPadSpec | null = null;
    for (const spPad of SOCIAL_PADS) {
      if (Math.hypot(finalPos.x - spPad.pos[0], finalPos.z - spPad.pos[2]) < 2.2) {
        activePad = spPad;
        break;
      }
    }
    const nextSocialId = activePad?.id ?? null;
    if (nextSocialId !== lastSocialIdRef.current) {
      lastSocialIdRef.current = nextSocialId;
      if (activePad) soundEngine.playClick();
      onSocialPadChange(activePad);
    }

    let act: "computerLab" | "bonfire" | "house" | null = null;
    for (const key of ["computerLab", "bonfire", "house"] as const) {
      const cfg = ACTIVITY_TRIGGERS[key];
      if (Math.hypot(finalPos.x - cfg.pos[0], finalPos.z - cfg.pos[2]) < cfg.radius) {
        act = key;
        break;
      }
    }
    if (act !== lastActivityRef.current) {
      lastActivityRef.current = act;
      onActivityChange(act);
    }

    const targetCpId = raceActive ? currentCheckpoint : 1;
    const cp = RACE_CHECKPOINTS.find((c) => c.id === targetCpId);
    if (cp && Math.hypot(finalPos.x - cp.pos[0], finalPos.z - cp.pos[2]) < 6.8) {
      if (raceActive && cp.id === RACE_CHECKPOINTS.length) {
        vfxRef.current?.triggerConfetti([cp.pos[0], 2.2, cp.pos[2]], 70);
      }
      onCheckpointHit(cp.id);
    }
  });

  const isRain = weather === "rain";

  return (
    <>
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color={theme.isNight ? "#1e3a8a" : theme.dirColor}
          scale={[40, 12, 1]}
          position={[0, 20, -16]}
          rotation={[Math.PI / 4, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#38bdf8"
          scale={[24, 9, 1]}
          position={[-24, 8, 12]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.4}
          color={theme.isNight ? "#6366f1" : "#fed7aa"}
          scale={[24, 9, 1]}
          position={[24, 8, 12]}
          rotation={[0, -Math.PI / 2, 0]}
        />
      </Environment>

      {theme.isNight ? (
        <>
          <color attach="background" args={[theme.bgColor]} />
          <fog attach="fog" args={[theme.fogColor, theme.fogNear, theme.fogFar]} />
          <Stars radius={290} depth={90} count={3600} factor={4.2} fade />
          <hemisphereLight args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]} />
          <directionalLight position={theme.sunPos} intensity={theme.dirIntensity} color={theme.dirColor} castShadow />
        </>
      ) : (
        <>
          <Sky
            sunPosition={theme.sunPos}
            turbidity={theme.id === "sunset" ? 8 : isRain ? 10 : 3.5}
            rayleigh={theme.id === "sunset" ? 2.4 : 0.9}
            mieCoefficient={0.005}
            mieDirectionalG={0.82}
          />
          <fog attach="fog" args={[isRain ? "#94a3b8" : theme.fogColor, theme.fogNear, theme.fogFar]} />
          <hemisphereLight args={[theme.hemiSky, theme.hemiGround, isRain ? 0.72 : theme.hemiIntensity]} />
          <directionalLight
            position={theme.sunPos}
            intensity={isRain ? theme.dirIntensity * 0.65 : theme.dirIntensity}
            color={theme.dirColor}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-168}
            shadow-camera-right={168}
            shadow-camera-top={168}
            shadow-camera-bottom={-168}
            shadow-camera-far={440}
          />
        </>
      )}

      {/* Heightfield island terrain with matte PBR turf/soil texture + lush meadow vertexColors (zero glare!) */}
      <mesh geometry={terrainGeometry} position={[0, -0.015, 0]} receiveShadow>
        <meshStandardMaterial
          map={meadowPbr.map}
          bumpMap={meadowPbr.bumpMap}
          bumpScale={0.055}
          roughnessMap={meadowPbr.roughnessMap}
          vertexColors
          roughness={isRain ? 0.88 : 0.99}
          metalness={0.0}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow>
        <planeGeometry args={[8.5, 232]} />
        <meshStandardMaterial
          map={asphaltPbr.map}
          bumpMap={asphaltPbr.bumpMap}
          bumpScale={0.045}
          roughnessMap={asphaltPbr.roughnessMap}
          roughness={isRain ? 0.62 : 0.95}
          metalness={0.0}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[232, 8.5]} />
        <meshStandardMaterial
          map={asphaltCrossPbr.map}
          bumpMap={asphaltCrossPbr.bumpMap}
          bumpScale={0.045}
          roughnessMap={asphaltCrossPbr.roughnessMap}
          roughness={isRain ? 0.62 : 0.95}
          metalness={0.0}
        />
      </mesh>

      <RaceTrack
        isNight={theme.isNight}
        leaderboard={leaderboard}
        bestWpm={bestWpm}
        bestTrapSpeed={bestTrapSpeed}
        trapFlash={trapFlash}
        raceCountdown={raceCountdown}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <circleGeometry args={[13.5, 48]} />
        <meshStandardMaterial
          map={plazaTex}
          bumpMap={plazaTex}
          bumpScale={0.025}
          roughness={isRain ? 0.3 : 0.8}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <ringGeometry args={[5.8, 6.2, 48]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.65} />
      </mesh>

      {[
        [-9.5, -9.5],
        [9.5, -9.5],
        [-9.5, 9.5],
        [9.5, 9.5],
      ].map(([bx, bz], idx) => (
        <group key={`bollard-${idx}`} position={[bx, 0, bz]}>
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.35, 1.2, 14]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.32, 0]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.6} />
          </mesh>
        </group>
      ))}

      {[-96, -72, -52, -32, 32, 52, 72, 96].map((z) => (
        <mesh key={`rz-${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, z]}>
          <planeGeometry args={[0.24, 3.8]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}
      {[-96, -72, -52, -32, 32, 52, 72, 96].map((x) => (
        <mesh key={`rx-${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.016, 0]}>
          <planeGeometry args={[3.2, 0.24]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}

      {RAMPS.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={r.rot} castShadow receiveShadow>
          <boxGeometry args={r.size} />
          <meshStandardMaterial color="#334155" emissive={r.color} emissiveIntensity={0.28} metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {BOULDERS.map((rock, i) => (
        <mesh
          key={`rock-${i}`}
          position={[rock.pos[0], getTerrainHeight(rock.pos[0], rock.pos[1]) + rock.radius * 0.55, rock.pos[1]]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[rock.radius, 0]} />
          <meshStandardMaterial color="#64748b" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}

      {STREET_LAMPS.map((pos, i) => (
        <group key={i} position={[0, getTerrainHeight(pos[0], pos[1]), 0]}>
          <StreetLamp position={pos} isNight={theme.isNight} />
        </group>
      ))}

      {COLLECTIBLE_ORBS.map((orb) =>
        collectedOrbs.has(orb.id) ? null : (
          <mesh
            key={orb.id}
            ref={(el) => {
              orbMeshRefs.current[orb.id] = el;
            }}
            position={orb.position}
          >
            <octahedronGeometry args={[0.6, 0]} />
            <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.85} metalness={0.5} />
          </mesh>
        )
      )}

      <ZoneBuildings isNight={theme.isNight} />
      <CentralFountain isNight={theme.isNight} />
      <WorldBillboards
        isNight={theme.isNight}
        guestbookMessages={guestbookMessages}
        visitorScores={visitorScores}
        currentXp={currentXp}
      />
      <WorldWater theme={theme} />
      <WorldGrass theme={theme} carPosRef={carPosRef} />
      <WorldLandmarks theme={theme} />
      <WorldScenery theme={theme} isRain={isRain} />
      <WorldActivities
        isNight={theme.isNight}
        raceActive={raceActive}
        currentCheckpoint={currentCheckpoint}
        explodeFlash={explodeFlash}
        goalsScored={goalsScored}
        corePings={corePings}
        pinsDown={pinsCurrent}
        bestPinsDown={bestPinsDown}
        strikesCount={strikesCount}
      />
      <WorldVFX ref={vfxRef} theme={theme} weather={weather} />

      <mesh ref={soccerMeshRef} position={SOCCER_START} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} metalness={0.1} />
      </mesh>

      {DYNAMIC_PROPS.map((p) => (
        <mesh
          key={p.id}
          ref={(el) => {
            propMeshRefs.current[p.id] = el;
          }}
          position={p.position}
          rotation={[0, p.rotY ?? 0, 0]}
          castShadow
          receiveShadow
        >
          {p.type === "crate" || p.type === "bomb" ? (
            <>
              <boxGeometry args={[1.0, 1.0, 1.0]} />
              <meshStandardMaterial
                map={crateTextures[p.color as keyof typeof crateTextures] || crateTextures["#22d3ee"]}
                roughness={0.5}
                metalness={0.2}
              />
            </>
          ) : p.type === "domino" ? (
            <>
              <boxGeometry args={[0.3, 1.8, 0.96]} />
              <meshStandardMaterial color={p.color} roughness={0.35} metalness={0.15} />
            </>
          ) : p.type === "brick" ? (
            <>
              <boxGeometry args={[1.1, 0.7, 1.7]} />
              <meshStandardMaterial color={p.color} roughness={0.82} metalness={0.05} />
            </>
          ) : p.type === "fence" ? (
            <>
              <boxGeometry args={[1.8, 0.78, 0.18]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </>
          ) : p.type === "barrel" ? (
            <>
              <cylinderGeometry args={[0.4, 0.4, 1.12, 14]} />
              <meshStandardMaterial color="#ef4444" roughness={0.4} metalness={0.35} />
            </>
          ) : p.type === "letter" ? (
            <>
              <boxGeometry args={[1.16, 1.16, 1.16]} />
              <meshStandardMaterial map={letterTextures[p.id]} roughness={0.4} metalness={0.2} />
            </>
          ) : p.type === "pin" ? (
            <>
              <primitive object={pinGeometry} attach="geometry" />
              <meshStandardMaterial map={pinTexture} roughness={0.28} metalness={0.05} />
            </>
          ) : (
            <>
              <cylinderGeometry args={[0.14, 0.36, 0.9, 12]} />
              <meshStandardMaterial color={p.color} roughness={0.45} metalness={0.1} />
            </>
          )}
        </mesh>
      ))}

      <instancedMesh ref={dustMeshRef} args={[undefined, undefined, 36]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={theme.dustColor} transparent opacity={0.55} />
      </instancedMesh>

      <SportsCarChassis
        ref={chassisGroupRef}
        isBraking={isBraking}
        isReversing={isReversing}
        isBoosting={isBoosting}
        isNight={theme.isNight}
        paintHex={paintHex}
        steerAngle={visualSteer}
      />
      <WheelMesh side="left" ref={(el) => { wheelRefs.current[0] = el; }} />
      <WheelMesh side="right" ref={(el) => { wheelRefs.current[1] = el; }} />
      <WheelMesh side="left" ref={(el) => { wheelRefs.current[2] = el; }} />
      <WheelMesh side="right" ref={(el) => { wheelRefs.current[3] = el; }} />
    </>
  );
}

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { name: "Gaurav (MH-12 Best)", scoreLabel: "22.4s", numericValue: 22400 },
  { name: "CertiOwn Worker", scoreLabel: "26.8s", numericValue: 26800 },
  { name: "Gemini #7979", scoreLabel: "29.5s", numericValue: 29500 },
];

export default function PortfolioWorld() {
  const controlsRef = useRef<ControlState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
    brake: false,
  });
  const pointerSteerRef = useRef<{ active: boolean; ndc: THREE.Vector2 }>({
    active: false,
    ndc: new THREE.Vector2(),
  });
  const targetZoomRef = useRef(1.0);

  const [hasDriven, setHasDriven] = useState(false);
  const [rapierReady, setRapierReady] = useState(false);
  const [activeZone, setActiveZone] = useState<WorldZone | null>(null);
  const [zoneDismissed, setZoneDismissed] = useState(false);
  const [activeSocialPad, setActiveSocialPad] = useState<SocialPadSpec | null>(null);
  const [activeActivity, setActiveActivity] = useState<"computerLab" | "bonfire" | "house" | null>(null);
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuTab, setMenuTab] = useState<"quests" | "garage" | "race" | "guestbook" | "controls">("quests");
  const [guestbookMessages, setGuestbookMessages] = useState<GuestbookMsg[]>([
    {
      id: "seed-1",
      author: "Gaurav (GNR_026)",
      message: "Welcome to my 3D Island! Drive around, smash bricks, hit the bowling alley & leave your mark here.",
      createdAt: "2026-12-25",
    },
  ]);
  const [visitorScores, setVisitorScores] = useState<VisitorRankRow[]>([
    { id: "v-1", name: "Gaurav (GNR_026)", xp: 3250, distanceM: 1120, bestAirSec: 1.45 },
    { id: "v-2", name: "CertiOwn Worker", xp: 2400, distanceM: 820, bestAirSec: 1.1 },
  ]);
  const [xp, setXp] = useState(0);
  const [distanceM, setDistanceM] = useState(0);
  const [bestAirSec, setBestAirSec] = useState(0);
  const [pinsCurrent, setPinsCurrent] = useState(0);
  const [strikesCount, setStrikesCount] = useState(0);
  const [discoveredZones, setDiscoveredZones] = useState<Set<string>>(() => new Set());
  const [collectedOrbs, setCollectedOrbs] = useState<Set<string>>(() => new Set());
  const [clearedHoops, setClearedHoops] = useState<Set<string>>(() => new Set());
  const [hasExploded, setHasExploded] = useState(false);
  const [hasFinishedLap, setHasFinishedLap] = useState(false);
  const [blocksSmashed, setBlocksSmashed] = useState(0);
  const [maxPinsDown, setMaxPinsDown] = useState(0);
  const [goalsScored, setGoalsScored] = useState(0);
  const [corePings, setCorePings] = useState(0);
  const [bestTrapSpeed, setBestTrapSpeed] = useState(0);
  const [trapFlash, setTrapFlash] = useState(false);
  const [explodeFlash, setExplodeFlash] = useState(false);
  const [worldBanner, setWorldBanner] = useState<string | null>(null);
  const [bestWpm, setBestWpm] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [nitroPct, setNitroPct] = useState(100);
  const [gear, setGear] = useState<"D" | "R" | "N" | "BRK">("N");
  const [roverPos, setRoverPos] = useState<[number, number]>([SPAWN_POS[0], SPAWN_POS[2]]);
  const [carYaw, setCarYaw] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [resetBlocksSignal, setResetBlocksSignal] = useState(0);
  const [explodeSignal, setExplodeSignal] = useState(0);
  const [hornSignal, setHornSignal] = useState(0);
  const [hopSignal, setHopSignal] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<TeleportSpec | null>(null);
  const [themeId, setThemeId] = useState<WorldThemeId>("terracotta");
  const [weather, setWeather] = useState<WeatherType>("breeze");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [carColor, setCarColor] = useState<string>(CAR_COLORS[1].hex);
  const [cameraMode, setCameraMode] = useState<CameraMode>("iso");

  const theme = WORLD_THEMES[themeId];

  const showTempBanner = (text: string, ms = 2600) => {
    setWorldBanner(text);
    setTimeout(() => setWorldBanner((curr) => (curr === text ? null : curr)), ms);
  };

  useEffect(() => {
    let cancelled = false;
    RAPIER.init().then(() => {
      if (!cancelled) setRapierReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    soundEngine.setWeatherAmbience(weather);
  }, [weather]);

  useEffect(() => {
    const unlock = () => soundEngine.startContinuousAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    // Load shared public Guestbook remarks & Visitor XP Leaderboard
    fetch("/api/guestbook", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { entries?: GuestbookMsg[] }) => {
        if (Array.isArray(data.entries)) setGuestbookMessages(data.entries);
      })
      .catch(() => {});

    fetch("/api/leaderboard", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: { entries?: VisitorRankRow[] }) => {
        if (Array.isArray(data.entries)) setVisitorScores(data.entries);
      })
      .catch(() => {});

    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      soundEngine.dispose();
    };
  }, []);

  const addXp = (amount: number) => setXp((prev) => prev + amount);

  const handlePostGuestbook = async (author: string, message: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, message }),
      });
      const data = (await res.json()) as { entries?: GuestbookMsg[]; error?: string };
      if (!res.ok) return data.error || "Failed to post message.";
      if (Array.isArray(data.entries)) setGuestbookMessages(data.entries);
      addXp(200);
      soundEngine.playOrb();
      showTempBanner("+200 XP • POSTED TO PUBLIC SCREEN!");
      return null;
    } catch {
      return "Network error while posting.";
    }
  };

  const handleSubmitXpScore = async (name: string): Promise<string | null> => {
    try {
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, xp, distanceM, bestAirSec }),
      });
      const data = (await res.json()) as { entries?: VisitorRankRow[]; error?: string };
      if (!res.ok) return data.error || "Failed to submit score.";
      if (Array.isArray(data.entries)) setVisitorScores(data.entries);
      soundEngine.playFanfare();
      showTempBanner("SCORE PUBLISHED TO PLAZA BOARD!");
      return null;
    } catch {
      return "Network error while saving.";
    }
  };

  const [raceActive, setRaceActive] = useState(false);
  const [raceCountdown, setRaceCountdown] = useState<number | null>(null);
  const [currentCheckpoint, setCurrentCheckpoint] = useState(1);
  const [raceStartMs, setRaceStartMs] = useState<number | null>(null);
  const [raceElapsedMs, setRaceElapsedMs] = useState(0);
  const [finishedLapMs, setFinishedLapMs] = useState<number | null>(null);
  const [driverName, setDriverName] = useState("Guest Driver");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    if (typeof window === "undefined") return DEFAULT_LEADERBOARD;
    try {
      const saved = localStorage.getItem("gaurav-3d-race-lb-v4");
      return saved ? (JSON.parse(saved) as LeaderboardEntry[]) : DEFAULT_LEADERBOARD;
    } catch {
      return DEFAULT_LEADERBOARD;
    }
  });

  useEffect(() => {
    if (!raceActive || raceStartMs === null) return;
    const id = setInterval(() => {
      setRaceElapsedMs(performance.now() - raceStartMs);
    }, 50);
    return () => clearInterval(id);
  }, [raceActive, raceStartMs]);

  const cycleTheme = () => {
    setThemeId((prev) => {
      const next = THEME_ORDER[(THEME_ORDER.indexOf(prev) + 1) % THEME_ORDER.length];
      soundEngine.playThemeSwitch();
      showTempBanner(`THEME: ${WORLD_THEMES[next].label.toUpperCase()}`);
      return next;
    });
  };

  const cycleWeather = () => {
    setWeather((prev) => {
      const idx = WEATHER_MODES.findIndex((m) => m.id === prev);
      const next = WEATHER_MODES[(idx + 1) % WEATHER_MODES.length];
      soundEngine.playThemeSwitch();
      showTempBanner(`WEATHER: ${next.label.toUpperCase()}`);
      return next.id;
    });
  };

  const triggerExplosion = () => {
    setHasExploded(true);
    setExplodeSignal((n) => n + 1);
    setExplodeFlash(true);
    soundEngine.playExplosion();
    showTempBanner("BOOM! DEMOLITION DETONATED!");
    setTimeout(() => setExplodeFlash(false), 600);
  };

  const triggerHorn = () => {
    soundEngine.playHorn();
    setHornSignal((n) => n + 1);
  };

  const handleTrapSpeed = (kmh: number) => {
    setTrapFlash(true);
    setBestTrapSpeed((prev) => {
      const next = Math.max(prev, kmh);
      showTempBanner(`RADAR SPEED TRAP: ${kmh} KM/H${kmh > prev ? " (NEW RECORD!)" : ""}`);
      return next;
    });
    setTimeout(() => setTrapFlash(false), 800);
  };

  const handleGoalScored = () => {
    addXp(300);
    setGoalsScored((g) => {
      const next = g + 1;
      showTempBanner(`GOOOAAAL! +300 XP (${next} SCORED)`);
      return next;
    });
  };

  const handleZoneChange = (zone: WorldZone | null) => {
    setActiveZone(zone);
    setZoneDismissed(false);
    if (zone) {
      setDiscoveredZones((prev) => {
        if (prev.has(zone.id)) return prev;
        soundEngine.playZoneDiscover();
        addXp(250);
        const next = new Set(prev);
        next.add(zone.id);
        return next;
      });
    }
  };

  const handleActivityChange = (act: "computerLab" | "bonfire" | "house" | null) => {
    setActiveActivity(act);
    if (act === "computerLab") {
      setLabModalOpen(true);
      soundEngine.playZoneDiscover();
    } else if (act) {
      soundEngine.playClick();
    }
  };

  const handleCheckpointHit = (cpId: number) => {
    if (!raceActive && cpId === 1) {
      setRaceActive(true);
      setCurrentCheckpoint(2);
      setRaceStartMs(performance.now());
      setRaceElapsedMs(0);
      setFinishedLapMs(null);
      soundEngine.playCheckpoint(1);
      return;
    }
    if (raceActive && cpId === currentCheckpoint) {
      if (cpId < RACE_CHECKPOINTS.length) {
        setCurrentCheckpoint(cpId + 1);
        soundEngine.playCheckpoint(cpId);
      } else {
        const finalMs = raceStartMs ? performance.now() - raceStartMs : raceElapsedMs;
        setRaceActive(false);
        setHasFinishedLap(true);
        setCurrentCheckpoint(1);
        setFinishedLapMs(finalMs);
        setLeaderboardOpen(true);
        soundEngine.playFanfare();
      }
    }
  };

  // Authentic F1 3-2-1-GO Countdown matching CircuitArea.js
  const startCircuitRace = () => {
    setTeleportTarget({ pos: [-6, 1.3, -TRACK_RADIUS], yaw: -Math.PI / 2 });
    setRaceActive(false);
    setRaceElapsedMs(0);
    setFinishedLapMs(null);
    setRaceCountdown(3);
    showTempBanner("PUNE GP // 3...");
    soundEngine.playCountdownBeep(false);

    setTimeout(() => {
      setRaceCountdown(2);
      showTempBanner("PUNE GP // 2...");
      soundEngine.playCountdownBeep(false);
    }, 650);

    setTimeout(() => {
      setRaceCountdown(1);
      showTempBanner("PUNE GP // 1...");
      soundEngine.playCountdownBeep(false);
    }, 1300);

    setTimeout(() => {
      setRaceCountdown(0);
      setRaceActive(true);
      setCurrentCheckpoint(1);
      setRaceStartMs(performance.now());
      showTempBanner("GO! GO! GO!");
      soundEngine.playCountdownBeep(true);
      setTimeout(() => setRaceCountdown(null), 1200);
    }, 1950);
  };

  const saveLapScore = () => {
    if (finishedLapMs === null) return;
    const label = `${(finishedLapMs / 1000).toFixed(2)}s`;
    const next = [
      ...leaderboard,
      { name: driverName.trim() || "Guest Driver", scoreLabel: label, numericValue: finishedLapMs },
    ]
      .sort((a, b) => a.numericValue - b.numericValue)
      .slice(0, 6);
    setLeaderboard(next);
    setFinishedLapMs(null);
    try {
      localStorage.setItem("gaurav-3d-race-lb-v4", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleCollectOrb = (id: string) => {
    setCollectedOrbs((prev) => {
      if (prev.has(id)) return prev;
      soundEngine.playOrb();
      addXp(150);
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const cycleCamera = () => {
    soundEngine.playClick();
    setCameraMode((m) => (m === "iso" ? "chase" : m === "chase" ? "action" : "iso"));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        if (mapOpen) setMapOpen(false);
        else if (labModalOpen) setLabModalOpen(false);
        else if (leaderboardOpen) setLeaderboardOpen(false);
        else setMenuOpen((v) => !v);
        return;
      }
      if (labModalOpen || leaderboardOpen || menuOpen) return;
      if ((e.code === "KeyM" || e.key.toLowerCase() === "m") && !e.repeat) {
        setMapOpen((v) => !v);
        return;
      }
      if ((e.code === "KeyG" || e.key.toLowerCase() === "g") && !e.repeat) {
        setMenuTab("guestbook");
        setMenuOpen(true);
        return;
      }
      if (mapOpen) return;

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      const k = e.key.toLowerCase();
      if (e.code === "KeyW" || k === "w" || e.code === "ArrowUp") controlsRef.current.forward = true;
      if (e.code === "KeyS" || k === "s" || e.code === "ArrowDown") controlsRef.current.backward = true;
      if (e.code === "KeyA" || k === "a" || e.code === "ArrowLeft") controlsRef.current.left = true;
      if (e.code === "KeyD" || k === "d" || e.code === "ArrowRight") controlsRef.current.right = true;
      if (e.code === "Space" || e.key === " ") controlsRef.current.brake = true;
      if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") controlsRef.current.boost = true;
      if (e.code === "KeyR" || k === "r") setResetSignal((n) => n + 1);
      if (e.code === "KeyF" || k === "f") setHopSignal((n) => n + 1);
      if (e.code === "KeyC" || k === "c") cycleCamera();
      if ((e.code === "KeyT" || k === "t") && !e.repeat) cycleTheme();
      if ((e.code === "KeyV" || k === "v") && !e.repeat) cycleWeather();
      if ((e.code === "KeyX" || k === "x") && !e.repeat) triggerExplosion();
      if ((e.code === "KeyH" || k === "h") && !e.repeat) triggerHorn();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.code === "KeyW" || k === "w" || e.code === "ArrowUp") controlsRef.current.forward = false;
      if (e.code === "KeyS" || k === "s" || e.code === "ArrowDown") controlsRef.current.backward = false;
      if (e.code === "KeyA" || k === "a" || e.code === "ArrowLeft") controlsRef.current.left = false;
      if (e.code === "KeyD" || k === "d" || e.code === "ArrowRight") controlsRef.current.right = false;
      if (e.code === "Space" || e.key === " ") controlsRef.current.brake = false;
      if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") controlsRef.current.boost = false;
    };

    const onBlur = () => {
      controlsRef.current = { forward: false, backward: false, left: false, right: false, boost: false, brake: false };
      pointerSteerRef.current.active = false;
    };

    document.addEventListener("keydown", onKeyDown, { passive: false });
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [labModalOpen, leaderboardOpen, menuOpen, mapOpen]);

  const setControl = (key: keyof ControlState, value: boolean) => {
    controlsRef.current[key] = value;
  };

  const updatePointerNdc = (clientX: number, clientY: number) => {
    pointerSteerRef.current.ndc.set(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
  };

  const missions: MissionItem[] = [
    {
      id: "zones",
      label: "Discover all 5 Portfolio Zones",
      done: discoveredZones.size === WORLD_ZONES.length,
      hint: `${discoveredZones.size}/${WORLD_ZONES.length} visited (About, Projects, Experience, Contact, Achievements)`,
      jumpPos: [-34, 1.3, 66],
    },
    {
      id: "orbs",
      label: "Collect all 8 Golden Knowledge Orbs",
      done: collectedOrbs.size === COLLECTIBLE_ORBS.length,
      hint: `${collectedOrbs.size}/${COLLECTIBLE_ORBS.length} orbs gathered`,
      jumpPos: [0, 1.3, -32],
    },
    {
      id: "strike",
      label: "Knock down all 10 Bowling Pins",
      done: maxPinsDown >= 10,
      hint: `Best throw: ${maxPinsDown}/10 pins at NE Alley`,
      jumpPos: [41, 1.3, -52],
    },
    {
      id: "goal",
      label: "Score a Soccer Goal",
      done: goalsScored > 0,
      hint: `Push the ball into the SW Pitch goalpost (${goalsScored} scored)`,
      jumpPos: [-64, 1.3, 42],
    },
    {
      id: "explode",
      label: "Detonate the SE Demolition Yard",
      done: hasExploded,
      hint: "Drive onto the red EXPLODE pad or press X",
      jumpPos: [60, 1.3, 40],
    },
    {
      id: "hoop",
      label: "Jump through an Aerial Stunt Hoop",
      done: clearedHoops.size > 0,
      hint: `Boost off a ramp into a neon air ring (${clearedHoops.size}/4)`,
      jumpPos: [24, 1.3, -72],
    },
    {
      id: "trap",
      label: "Clock 65+ KM/H on the Speed Trap",
      done: bestTrapSpeed >= 65,
      hint: `Peak trap record: ${bestTrapSpeed} KM/H (East Track Straight)`,
      jumpPos: [TRACK_RADIUS, 1.3, -44],
    },
    {
      id: "lap",
      label: "Complete 1 Circuit Race Lap",
      done: hasFinishedLap,
      hint: "Clear all 8 checkpoints around the R=122m circuit",
      jumpPos: [-12, 1.3, -TRACK_RADIUS],
    },
    {
      id: "lab",
      label: "Complete a Coding Lab Typing Test",
      done: bestWpm > 0,
      hint: bestWpm > 0 ? `Personal record: ${bestWpm} WPM` : "Visit the NE Coding Lab",
      jumpPos: [62, 1.3, -46],
    },
  ];
  const completedMissions = missions.filter((m) => m.done).length;
  const remainingOrbs = COLLECTIBLE_ORBS.filter((o) => !collectedOrbs.has(o.id));

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#1a100a] select-none"
      onWheel={(e) => {
        targetZoomRef.current = THREE.MathUtils.clamp(
          targetZoomRef.current + e.deltaY * 0.00075,
          0.58,
          1.55
        );
      }}
    >
      {!rapierReady ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 font-mono text-amber-200">
          <div className="w-9 h-9 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs tracking-[0.25em] uppercase">Booting Rapier3D World...</p>
        </div>
      ) : (
        <div
          className="w-full h-full cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            if (e.button === 0) {
              pointerSteerRef.current.active = true;
              updatePointerNdc(e.clientX, e.clientY);
            }
          }}
          onPointerMove={(e) => {
            if (pointerSteerRef.current.active) {
              updatePointerNdc(e.clientX, e.clientY);
            }
          }}
          onPointerUp={() => {
            pointerSteerRef.current.active = false;
          }}
          onPointerLeave={() => {
            pointerSteerRef.current.active = false;
          }}
        >
          <Canvas
            shadows="percentage"
            onCreated={({ gl }) => {
              gl.shadowMap.type = THREE.PCFShadowMap;
            }}
            dpr={[1, 1.75]}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
            camera={{ position: [9, 10, 17], fov: 38 }}
          >
            <Suspense fallback={null}>
              <RapierPhysicsScene
                controlsRef={controlsRef}
                pointerSteerRef={pointerSteerRef}
                targetZoomRef={targetZoomRef}
                teleportTarget={teleportTarget}
                onTeleportHandled={() => setTeleportTarget(null)}
                resetSignal={resetSignal}
                resetBlocksSignal={resetBlocksSignal}
                explodeSignal={explodeSignal}
                hornSignal={hornSignal}
                hopSignal={hopSignal}
                raceCountdown={raceCountdown}
                onTriggerExplosion={triggerExplosion}
                onTriggerRebuild={() => {
                  setResetBlocksSignal((n) => n + 1);
                  showTempBanner("REBUILT PROPS & PINS");
                }}
                onCorePing={() => {
                  setCorePings((c) => {
                    const next = c + 1;
                    showTempBanner(`BCI & AI CORE PING #${next} // SYSTEM ONLINE`);
                    return next;
                  });
                }}
                onZoneChange={handleZoneChange}
                onSocialPadChange={setActiveSocialPad}
                onActivityChange={handleActivityChange}
                onSpeedChange={setSpeed}
                onNitroChange={setNitroPct}
                onGearChange={setGear}
                onPositionChange={(p, y) => {
                  setRoverPos(p);
                  setCarYaw(y);
                }}
                onBlocksSmashedChange={setBlocksSmashed}
                onPinsDownChange={(p) => {
                  setMaxPinsDown((m) => Math.max(m, p));
                }}
                onPinsCurrentChange={setPinsCurrent}
                onStrikeScored={() => {
                  setStrikesCount((s) => s + 1);
                  addXp(400);
                  showTempBanner("STRIKE!! 10/10 PINS (+400 XP)");
                }}
                onGoalScored={handleGoalScored}
                onTrapSpeed={handleTrapSpeed}
                onHoopCleared={(id) => {
                  setClearedHoops((prev) => {
                    const next = new Set(prev);
                    if (!next.has(id)) addXp(300);
                    next.add(id);
                    showTempBanner(`STUNT HOOP CLEARED! +300 XP (${next.size}/4)`);
                    return next;
                  });
                }}
                onStuntAir={(sec) => {
                  setBestAirSec((b) => Math.max(b, sec));
                  const pts = Math.round(sec * 150);
                  addXp(pts);
                  showTempBanner(`BIG AIR! ${sec.toFixed(2)}s (+${pts} XP)`);
                }}
                onStuntFlip={() => {
                  addXp(500);
                  showTempBanner("360° STUNT FLIP BONUS! (+500 XP)");
                }}
                onDistanceDelta={(m) => {
                  setDistanceM((prev) => prev + m);
                  addXp(m);
                }}
                onSeaReset={() => {
                  showTempBanner("LOST AT SEA — RESPAWNED AT PLAZA!", 3400);
                }}
                onFirstDrive={() => setHasDriven(true)}
                collectedOrbs={collectedOrbs}
                onCollectOrb={handleCollectOrb}
                raceActive={raceActive}
                currentCheckpoint={currentCheckpoint}
                onCheckpointHit={handleCheckpointHit}
                leaderboard={leaderboard}
                guestbookMessages={guestbookMessages}
                visitorScores={visitorScores}
                currentXp={xp}
                bestWpm={bestWpm}
                bestTrapSpeed={bestTrapSpeed}
                pinsCurrent={pinsCurrent}
                strikesCount={strikesCount}
                bestPinsDown={maxPinsDown}
                trapFlash={trapFlash}
                explodeFlash={explodeFlash}
                goalsScored={goalsScored}
                corePings={corePings}
                theme={theme}
                weather={weather}
                paintHex={carColor}
                cameraMode={cameraMode}
              />
            </Suspense>
          </Canvas>
        </div>
      )}

      {/* Celebratory / Countdown Banner */}
      {worldBanner && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded-full bg-slate-950/90 border border-amber-400 text-xs font-mono font-black tracking-widest text-amber-300 shadow-2xl animate-bounce">
          {worldBanner}
        </div>
      )}

      {/* Non-Blocking Bruno-Style Floating Control Prompt (Auto-Fades Once Player Drives!) */}
      {rapierReady && !hasDriven && !menuOpen && !mapOpen && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-amber-400/40 backdrop-blur-md shadow-2xl font-mono">
          <div className="relative w-9 h-9 rounded-full overflow-hidden border border-amber-400 shrink-0">
            <Image src="/profile.jpg" alt="Gaurav Nawale" fill sizes="36px" className="object-cover" />
          </div>
          <div className="text-[11px] text-slate-200 leading-tight">
            <div className="font-black text-amber-300">GAURAV NAWALE // MH12 GNR</div>
            <div className="text-slate-300 mt-0.5">
              <strong className="text-cyan-400">WASD</strong> or <strong className="text-cyan-400">Click &amp; Drag Ground</strong> to Drive • <strong className="text-amber-300">F</strong> Hop • <strong className="text-sky-300">Scroll</strong> Zoom
            </div>
          </div>
        </div>
      )}

      {/* Minimal Bruno-Inspired HUD: Top-Left Telemetry & Top-Right Clean Map + Menu Triggers */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-3 md:p-5 flex items-center justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700/80 text-[11px] font-mono font-bold uppercase tracking-widest text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-colors backdrop-blur-md shadow-lg"
          >
            <ArrowLeft size={13} /> Classic
          </Link>
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-cyan-400 backdrop-blur-md shadow-lg">
            <Gamepad2 size={14} />
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                gear === "BRK"
                  ? "bg-rose-500/20 text-rose-400"
                  : gear === "R"
                  ? "bg-amber-500/20 text-amber-400"
                  : "bg-cyan-500/20 text-cyan-300"
              }`}
            >
              {gear}
            </span>
            <span className="w-16">{speed} KM/H</span>
            <div className="w-12 h-1.5 rounded-full bg-slate-800 overflow-hidden" title={`Nitro ${nitroPct}%`}>
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all duration-100"
                style={{ width: `${nitroPct}%` }}
              />
            </div>
          </div>
          {raceActive && (
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400 text-[11px] font-mono font-bold text-emerald-300 backdrop-blur-md">
              <Flag size={13} />
              <span>CP {currentCheckpoint}/{RACE_CHECKPOINTS.length} • {(raceElapsedMs / 1000).toFixed(1)}s</span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMenuTab("race");
              setMenuOpen(true);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/80 border border-emerald-500/40 text-[11px] font-mono font-bold text-emerald-300 hover:border-emerald-400 backdrop-blur-md shadow-lg"
            title="View & Submit Visitor XP Score"
          >
            {xp} XP • {distanceM}m
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuTab("guestbook");
              setMenuOpen(true);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/80 border border-sky-500/40 text-[11px] font-mono font-bold text-sky-300 hover:border-sky-400 backdrop-blur-md shadow-lg"
            title="Post Public Remark (G)"
          >
            Wall ({guestbookMessages.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuTab("quests");
              setMenuOpen(true);
            }}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/80 border border-cyan-500/40 text-[11px] font-mono font-bold text-cyan-300 hover:border-cyan-400 backdrop-blur-md shadow-lg"
          >
            Quests {completedMissions}/{missions.length}
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? "Mute SFX" : "Unmute SFX"}
            className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 backdrop-blur-md shadow-lg"
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            title="Reset Car (R)"
            className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 backdrop-blur-md shadow-lg"
          >
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            onClick={() => setMapOpen(true)}
            title="Open Island Map (M)"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-950/85 border border-amber-400/50 text-xs font-mono font-black text-amber-300 hover:bg-amber-500/20 backdrop-blur-md shadow-lg"
          >
            <MapIcon size={15} /> <span className="hidden sm:inline">Map</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            title="Open World Menu (Esc)"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-950/85 border border-slate-600 text-xs font-mono font-black text-white hover:border-cyan-400 backdrop-blur-md shadow-lg"
          >
            <Menu size={15} /> <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </div>

      {/* Discreet Bottom-Left Quick Jump Bar for Instant Portfolio Navigation */}
      {!activeZone && !activeSocialPad && !activeActivity && (
        <div className="hidden md:flex fixed bottom-5 left-5 z-20 items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-950/78 border border-slate-800/90 backdrop-blur-md shadow-xl font-mono">
          {WORLD_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setTeleportTarget({ pos: z.spawnOffset })}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                discoveredZones.has(z.id)
                  ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-900/80 border-slate-700 text-slate-300 hover:border-white"
              }`}
            >
              {z.id}
            </button>
          ))}
          <button
            type="button"
            onClick={startCircuitRace}
            className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-400/50 text-amber-300 hover:bg-amber-500/25"
          >
            3-2-1 Race
          </button>
          <span className="text-[10px] text-slate-400 pl-1">
            • Smash {blocksSmashed}/{TOTAL_SMASHABLE}
          </span>
        </div>
      )}

      {/* Active Zone Card */}
      {activeZone && !zoneDismissed && !labModalOpen && (
        <div className="fixed bottom-24 md:bottom-5 left-4 right-4 md:left-5 md:right-auto md:w-[410px] z-20 p-5 rounded-2xl bg-slate-950/92 border border-cyan-500/40 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-black uppercase tracking-[0.25em] text-cyan-400">
              {activeZone.label}
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={activeZone.pageHref}
                className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-slate-300 hover:text-cyan-300"
              >
                Full Page <ExternalLink size={10} />
              </Link>
              <button
                type="button"
                onClick={() => setZoneDismissed(true)}
                className="p-0.5 text-slate-400 hover:text-white"
                aria-label="Close Zone Card"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <h2 className="text-lg font-bold font-mono text-white uppercase">{activeZone.title}</h2>
          <p className="text-xs font-mono text-slate-400 mt-1 mb-3">{activeZone.subtitle}</p>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {activeZone.items.map((item) => (
              <div
                key={item.heading}
                className="p-3 rounded-xl bg-slate-900/80 border border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-mono font-bold text-slate-100">{item.heading}</p>
                  {item.href && (
                    <Link
                      href={item.href}
                      target={item.external ? "_blank" : undefined}
                      rel={item.external ? "noopener noreferrer" : undefined}
                      className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-cyan-400 hover:underline shrink-0"
                    >
                      Open <ExternalLink size={10} />
                    </Link>
                  )}
                </div>
                <p className="text-[11px] font-mono text-slate-300 mt-1 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Social Launch Card */}
      {activeSocialPad && !activeZone && !labModalOpen && (
        <div className="fixed bottom-24 md:bottom-5 left-4 right-4 md:left-5 md:right-auto md:w-[360px] z-20 p-4 rounded-2xl bg-slate-950/92 border border-sky-400/50 backdrop-blur-xl shadow-2xl font-mono">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-black tracking-[0.22em] text-sky-400 uppercase">
              3D SOCIAL UPLINK
            </span>
            <button
              type="button"
              onClick={() => setActiveSocialPad(null)}
              className="text-slate-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
          <p className="text-sm font-bold text-white">{activeSocialPad.label}</p>
          <p className="text-[11px] text-slate-300 mt-1 mb-3">{activeSocialPad.subtitle}</p>
          <Link
            href={activeSocialPad.href}
            target={activeSocialPad.external ? "_blank" : undefined}
            rel={activeSocialPad.external ? "noopener noreferrer" : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-500 text-slate-950 text-xs font-black uppercase hover:bg-sky-400"
          >
            Launch {activeSocialPad.id} <ExternalLink size={12} />
          </Link>
        </div>
      )}

      {!activeZone && !activeSocialPad && (activeActivity === "bonfire" || activeActivity === "house") && !labModalOpen && (
        <CampfireOrHouseCard
          mode={activeActivity}
          isNight={theme.isNight}
          onToggleNight={cycleTheme}
        />
      )}

      {labModalOpen && (
        <ComputerLabModal
          onClose={() => setLabModalOpen(false)}
          bestWpm={bestWpm}
          onNewBestWpm={(wpm) => setBestWpm(wpm)}
        />
      )}

      {mapOpen && (
        <WorldMapModal
          roverPos={roverPos}
          carYaw={carYaw}
          orbsRemaining={remainingOrbs}
          onFastTravel={(pos, yaw) => setTeleportTarget({ pos, yaw })}
          onClose={() => setMapOpen(false)}
        />
      )}

      {menuOpen && (
        <GameMenuModal
          missions={missions}
          carColor={carColor}
          onCarColorChange={setCarColor}
          themeId={themeId}
          onThemeChange={setThemeId}
          weather={weather}
          onWeatherChange={setWeather}
          cameraMode={cameraMode}
          onCameraCycle={cycleCamera}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          leaderboard={leaderboard}
          bestWpm={bestWpm}
          bestTrapSpeed={bestTrapSpeed}
          goalsScored={goalsScored}
          onStartRace={startCircuitRace}
          onOpenLab={() => setLabModalOpen(true)}
          onExplode={triggerExplosion}
          onJumpTo={(pos) => setTeleportTarget({ pos })}
          guestbookMessages={guestbookMessages}
          onPostGuestbook={handlePostGuestbook}
          visitorScores={visitorScores}
          currentXp={xp}
          distanceM={distanceM}
          bestAirSec={bestAirSec}
          onSubmitXpScore={handleSubmitXpScore}
          initialTab={menuTab}
          onClose={() => setMenuOpen(false)}
        />
      )}

      {leaderboardOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 font-mono">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-black uppercase tracking-widest">
                <Trophy size={16} /> Pune GP Leaderboard
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {finishedLapMs !== null && (
                <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 space-y-3">
                  <p className="text-xs font-bold text-emerald-300">
                    Lap Completed in {(finishedLapMs / 1000).toFixed(2)}s!
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      placeholder="Your name"
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={saveLapScore}
                      className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={`${entry.name}-${idx}`}
                    className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                  >
                    <span className="text-slate-200">
                      <strong className="text-amber-400 mr-2">#{idx + 1}</strong>
                      {entry.name}
                    </span>
                    <span className="font-bold text-cyan-300">{entry.scoreLabel}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                <span>Trap Peak: <strong className="text-cyan-300">{bestTrapSpeed} KM/H</strong></span>
                <button
                  type="button"
                  onClick={() => {
                    setLeaderboardOpen(false);
                    startCircuitRace();
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold"
                >
                  New 3-2-1 Lap
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Controls */}
      <div className="md:hidden fixed bottom-5 left-4 right-4 z-20 flex items-end justify-between pointer-events-none">
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onPointerDown={() => setControl("left", true)}
            onPointerUp={() => setControl("left", false)}
            onPointerLeave={() => setControl("left", false)}
            className="w-12 h-12 rounded-xl bg-slate-900/85 border border-slate-700 text-slate-200 flex items-center justify-center active:bg-cyan-500/30"
            aria-label="Steer Left"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            onPointerDown={() => setControl("right", true)}
            onPointerUp={() => setControl("right", false)}
            onPointerLeave={() => setControl("right", false)}
            className="w-12 h-12 rounded-xl bg-slate-900/85 border border-slate-700 text-slate-200 flex items-center justify-center active:bg-cyan-500/30"
            aria-label="Steer Right"
          >
            <ArrowLeft size={18} className="rotate-180" />
          </button>
        </div>

        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            onPointerDown={() => setControl("brake", true)}
            onPointerUp={() => setControl("brake", false)}
            onPointerLeave={() => setControl("brake", false)}
            className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/60 text-rose-400 flex items-center justify-center active:bg-rose-500/40"
            aria-label="Handbrake"
          >
            <OctagonAlert size={18} />
          </button>
          <button
            type="button"
            onPointerDown={() => setControl("boost", true)}
            onPointerUp={() => setControl("boost", false)}
            onPointerLeave={() => setControl("boost", false)}
            className="w-12 h-12 rounded-xl bg-slate-900/85 border border-amber-500/40 text-amber-400 flex items-center justify-center active:bg-amber-500/30"
            aria-label="Boost"
          >
            <Zap size={18} />
          </button>
          <button
            type="button"
            onPointerDown={() => setControl("backward", true)}
            onPointerUp={() => setControl("backward", false)}
            onPointerLeave={() => setControl("backward", false)}
            className="w-12 h-12 rounded-xl bg-slate-900/85 border border-slate-700 text-slate-200 flex items-center justify-center active:bg-cyan-500/30"
            aria-label="Brake / Reverse"
          >
            <ArrowDown size={18} />
          </button>
          <button
            type="button"
            onPointerDown={() => setControl("forward", true)}
            onPointerUp={() => setControl("forward", false)}
            onPointerLeave={() => setControl("forward", false)}
            className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-300 flex items-center justify-center active:bg-cyan-500/40"
            aria-label="Accelerate"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
