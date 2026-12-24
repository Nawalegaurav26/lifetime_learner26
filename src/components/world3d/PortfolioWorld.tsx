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
  Palette,
  CloudRain,
  Volume2,
  VolumeX,
  Trophy,
  OctagonAlert,
  Flag,
  Terminal,
  Flame,
  Camera,
  Megaphone,
  ListChecks,
  X,
} from "lucide-react";
import { WORLD_ZONES, type WorldZone } from "./worldData";
import {
  createAsphaltTexture,
  createCrateTexture,
  createPlazaTileTexture,
  createWarmTerrainTexture,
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
  MissionsModal,
  type LeaderboardEntry,
  type MissionItem,
} from "./MiniGameModals";
import { BOOST_PADS, RaceTrack, TRACK_COLLIDERS, TRACK_RADIUS } from "./RaceTrack";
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
  type: "crate" | "cone" | "pin" | "letter" | "domino" | "bomb" | "barrel";
  position: [number, number, number];
  rotY?: number;
  color: string;
  label?: string;
}

interface TeleportSpec {
  pos: [number, number, number];
  yaw?: number;
}

const WORLD_HALF = 70;
const SPAWN_POS: [number, number, number] = [0, 1.0, 9.5];
const SOCCER_START: [number, number, number] = [-21.5, 0.9, 22.5];

const COLLECTIBLE_ORBS: { id: string; position: [number, number, number] }[] = [
  { id: "orb-1", position: [0, 1.3, -18] },
  { id: "orb-2", position: [18, 1.3, 0] },
  { id: "orb-3", position: [-18, 1.3, 0] },
  { id: "orb-4", position: [0, 1.3, 18] },
  { id: "orb-5", position: [24, 1.3, -19] },
  { id: "orb-6", position: [-20, 1.3, -20] },
  { id: "orb-7", position: [TRACK_RADIUS, 1.3, 0] },
  { id: "orb-8", position: [-TRACK_RADIUS, 1.3, 0] },
];

const BOWLING_PINS: DynamicPropSpec[] = [
  { id: "pin-1", type: "pin", position: [18.0, 0.65, -24.2], color: "#f8fafc" },
  { id: "pin-2", type: "pin", position: [17.4, 0.65, -25.3], color: "#f8fafc" },
  { id: "pin-3", type: "pin", position: [18.6, 0.65, -25.3], color: "#f8fafc" },
  { id: "pin-4", type: "pin", position: [16.8, 0.65, -26.4], color: "#f8fafc" },
  { id: "pin-5", type: "pin", position: [18.0, 0.65, -26.4], color: "#f8fafc" },
  { id: "pin-6", type: "pin", position: [19.2, 0.65, -26.4], color: "#f8fafc" },
  { id: "pin-7", type: "pin", position: [16.2, 0.65, -27.5], color: "#f8fafc" },
  { id: "pin-8", type: "pin", position: [17.4, 0.65, -27.5], color: "#f8fafc" },
  { id: "pin-9", type: "pin", position: [18.6, 0.65, -27.5], color: "#f8fafc" },
  { id: "pin-10", type: "pin", position: [19.8, 0.65, -27.5], color: "#f8fafc" },
];

const LETTER_BLOCKS: DynamicPropSpec[] = [
  { id: "let-1", type: "letter", position: [-4.5, 0.6, -13.5], color: "#0ea5e9", label: "G" },
  { id: "let-2", type: "letter", position: [-2.7, 0.6, -13.5], color: "#22d3ee", label: "A" },
  { id: "let-3", type: "letter", position: [-0.9, 0.6, -13.5], color: "#6366f1", label: "U" },
  { id: "let-4", type: "letter", position: [0.9, 0.6, -13.5], color: "#8b5cf6", label: "R" },
  { id: "let-5", type: "letter", position: [2.7, 0.6, -13.5], color: "#10b981", label: "A" },
  { id: "let-6", type: "letter", position: [4.5, 0.6, -13.5], color: "#f59e0b", label: "V" },
];

const DOMINO_BLOCKS: DynamicPropSpec[] = Array.from({ length: 6 }, (_, i) => ({
  id: `dom-${i + 1}`,
  type: "domino" as const,
  position: [8.2 + i * 1.15, 0.9, 10.2 + i * 1.15] as [number, number, number],
  rotY: -Math.PI / 4,
  color: i % 2 === 0 ? "#38bdf8" : "#f8fafc",
}));

const DEMOLITION_PROPS: DynamicPropSpec[] = [
  { id: "bomb-1", type: "bomb", position: [23.8, 0.55, 22.0], color: "#f59e0b" },
  { id: "bomb-2", type: "bomb", position: [25.0, 0.55, 22.0], color: "#22d3ee" },
  { id: "bomb-3", type: "bomb", position: [26.2, 0.55, 22.0], color: "#f59e0b" },
  { id: "bomb-4", type: "bomb", position: [24.4, 1.65, 22.0], color: "#6366f1" },
  { id: "bomb-5", type: "bomb", position: [25.6, 1.65, 22.0], color: "#f43f5e" },
  { id: "bomb-6", type: "bomb", position: [25.0, 2.75, 22.0], color: "#facc15" },
  { id: "bomb-7", type: "bomb", position: [24.4, 0.55, 23.6], color: "#22d3ee" },
  { id: "bomb-8", type: "bomb", position: [25.6, 0.55, 23.6], color: "#f59e0b" },
  { id: "barrel-1", type: "barrel", position: [22.8, 0.6, 20.6], color: "#ef4444" },
  { id: "barrel-2", type: "barrel", position: [25.0, 0.6, 20.4], color: "#ef4444" },
  { id: "barrel-3", type: "barrel", position: [27.2, 0.6, 20.8], color: "#ef4444" },
];

const DYNAMIC_PROPS: DynamicPropSpec[] = [
  ...BOWLING_PINS,
  ...LETTER_BLOCKS,
  ...DOMINO_BLOCKS,
  ...DEMOLITION_PROPS,
  { id: "c1", type: "crate", position: [9.0, 0.55, -17.5], color: "#22d3ee" },
  { id: "c2", type: "crate", position: [10.1, 0.55, -17.5], color: "#6366f1" },
  { id: "c3", type: "crate", position: [9.55, 1.65, -17.5], color: "#22d3ee" },
  { id: "c4", type: "crate", position: [-9.0, 0.55, 15.5], color: "#f43f5e" },
  { id: "c5", type: "crate", position: [-10.1, 0.55, 15.5], color: "#22d3ee" },
  { id: "c6", type: "crate", position: [-9.55, 1.65, 15.5], color: "#f43f5e" },
  { id: "k1", type: "cone", position: [-3.5, 0.45, -16.5], color: "#f97316" },
  { id: "k2", type: "cone", position: [3.5, 0.45, -16.5], color: "#f97316" },
  { id: "k3", type: "cone", position: [-3.5, 0.45, 16.5], color: "#f97316" },
  { id: "k4", type: "cone", position: [3.5, 0.45, 16.5], color: "#f97316" },
  { id: "k5", type: "cone", position: [16.5, 0.45, -3.5], color: "#f97316" },
  { id: "k6", type: "cone", position: [16.5, 0.45, 3.5], color: "#f97316" },
  { id: "k7", type: "cone", position: [-16.5, 0.45, -3.5], color: "#f97316" },
  { id: "k8", type: "cone", position: [-16.5, 0.45, 3.5], color: "#f97316" },
];

const TOTAL_SMASHABLE = DYNAMIC_PROPS.filter(
  (p) => p.type === "crate" || p.type === "pin" || p.type === "letter" || p.type === "bomb" || p.type === "domino"
).length;

const BOULDERS: { pos: [number, number]; radius: number }[] = [
  { pos: [-14, -22], radius: 1.1 },
  { pos: [14, 22], radius: 1.05 },
  { pos: [-38, -32], radius: 1.35 },
  { pos: [38, 34], radius: 1.35 },
  { pos: [-45, 8], radius: 1.4 },
  { pos: [45, -8], radius: 1.4 },
];

const STREET_LAMPS: [number, number][] = [
  [-4.6, -15], [4.6, -44],
  [-4.6, 15], [4.6, 44],
  [15, -4.6], [44, 4.6],
  [-15, 4.6], [-44, -4.6],
];

const RAMPS: {
  pos: [number, number, number];
  rot: [number, number, number];
  size: [number, number, number];
  color: string;
}[] = [
  { pos: [12, 0.44, -32], rot: [0.13, 0, 0], size: [5.5, 0.34, 9.5], color: "#0ea5e9" },
  { pos: [-12, 0.44, -32], rot: [0.13, 0, 0], size: [5.5, 0.34, 9.5], color: "#6366f1" },
  { pos: [15, 0.44, 12], rot: [0, 0, -0.13], size: [8.5, 0.34, 5.2], color: "#10b981" },
  { pos: [-16, 0.44, 12], rot: [0.13, 0, 0], size: [5.2, 0.34, 8.0], color: "#f59e0b" },
];

const WHEEL_COORDS: [number, number, number][] = [
  [-0.64, -0.11, -0.96],
  [0.64, -0.11, -0.96],
  [-0.64, -0.11, 0.96],
  [0.64, -0.11, 0.96],
];

const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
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
  hasStarted,
  controlsRef,
  teleportTarget,
  onTeleportHandled,
  resetSignal,
  resetBlocksSignal,
  explodeSignal,
  hornSignal,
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
  onGoalScored,
  onTrapSpeed,
  onHoopCleared,
  onStuntAir,
  collectedOrbs,
  onCollectOrb,
  raceActive,
  currentCheckpoint,
  onCheckpointHit,
  leaderboard,
  bestWpm,
  bestTrapSpeed,
  trapFlash,
  explodeFlash,
  goalsScored,
  corePings,
  theme,
  weather,
  paintHex,
  cameraMode,
}: {
  hasStarted: boolean;
  controlsRef: React.MutableRefObject<ControlState>;
  teleportTarget: TeleportSpec | null;
  onTeleportHandled: () => void;
  resetSignal: number;
  resetBlocksSignal: number;
  explodeSignal: number;
  hornSignal: number;
  onTriggerExplosion: () => void;
  onTriggerRebuild: () => void;
  onCorePing: () => void;
  onZoneChange: (zone: WorldZone | null) => void;
  onSocialPadChange: (pad: SocialPadSpec | null) => void;
  onActivityChange: (act: "computerLab" | "bonfire" | "house" | null) => void;
  onSpeedChange: (speed: number) => void;
  onNitroChange: (pct: number) => void;
  onGearChange: (gear: "D" | "R" | "N" | "BRK") => void;
  onPositionChange: (pos: [number, number]) => void;
  onBlocksSmashedChange: (count: number) => void;
  onPinsDownChange: (count: number) => void;
  onGoalScored: () => void;
  onTrapSpeed: (kmh: number) => void;
  onHoopCleared: (id: string) => void;
  onStuntAir: (sec: number) => void;
  collectedOrbs: Set<string>;
  onCollectOrb: (id: string) => void;
  raceActive: boolean;
  currentCheckpoint: number;
  onCheckpointHit: (cpId: number) => void;
  leaderboard: LeaderboardEntry[];
  bestWpm: number;
  bestTrapSpeed: number;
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

  const [isBoosting, setIsBoosting] = useState(false);
  const [isBraking, setIsBraking] = useState(false);
  const [isReversing, setIsReversing] = useState(false);

  const asphaltTex = useMemo(() => {
    const t = createAsphaltTexture();
    t.repeat.set(1, 18);
    return t;
  }, []);
  const asphaltCrossTex = useMemo(() => {
    const t = createAsphaltTexture();
    t.repeat.set(18, 1);
    return t;
  }, []);
  const terrainTex = useMemo(() => createWarmTerrainTexture(theme), [theme]);
  const plazaTex = useMemo(() => createPlazaTileTexture(), []);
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

  const physics = useMemo(() => {
    const world = new RAPIER.World({ x: 0, y: -20, z: 0 });
    world.timestep = FIXED_DT;

    world.createCollider(
      RAPIER.ColliderDesc.cuboid(140, 2, 140)
        .setTranslation(0, -2, 0)
        .setFriction(0.0)
        .setRestitution(0.05)
    );

    const wallSpecs: { pos: [number, number, number]; size: [number, number, number] }[] = [
      { pos: [0, 1.2, -WORLD_HALF], size: [WORLD_HALF, 1.2, 0.8] },
      { pos: [0, 1.2, WORLD_HALF], size: [WORLD_HALF, 1.2, 0.8] },
      { pos: [-WORLD_HALF, 1.2, 0], size: [0.8, 1.2, WORLD_HALF] },
      { pos: [WORLD_HALF, 1.2, 0], size: [0.8, 1.2, WORLD_HALF] },
    ];
    wallSpecs.forEach((w) => {
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(w.size[0], w.size[1], w.size[2]).setTranslation(...w.pos)
      );
    });

    [
      [-6.0, -6.0],
      [6.0, -6.0],
      [-6.0, 6.0],
      [6.0, 6.0],
    ].forEach(([bx, bz]) => {
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(0.65, 0.35).setTranslation(bx, 0.65, bz)
      );
    });

    [...BUILDING_COLLIDERS, ...SCENERY_COLLIDERS, ...ACTIVITY_COLLIDERS, ...TRACK_COLLIDERS].forEach(
      (bc) => {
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
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(1.4, 0.4 * t.scale).setTranslation(t.pos[0], 1.4, t.pos[1])
      );
    });

    STREET_LAMPS.forEach(([lx, lz]) => {
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(2.2, 0.3).setTranslation(lx, 2.2, lz)
      );
    });

    BOULDERS.forEach((rock) => {
      world.createCollider(
        RAPIER.ColliderDesc.ball(rock.radius).setTranslation(
          rock.pos[0],
          rock.radius * 0.6,
          rock.pos[1]
        )
      );
    });

    const chassisBody = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(...SPAWN_POS)
        .setLinearDamping(0.05)
        .setAngularDamping(0.4)
        .setCanSleep(false)
    );
    const chassisCollider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.85, 0.32, 1.5)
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
      vehicle.setWheelSideFrictionStiffness(idx, 1.4);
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
    const epicX = 25.0;
    const epicZ = 22.0;
    DYNAMIC_PROPS.forEach((p) => {
      if (p.type === "bomb" || p.type === "barrel" || p.type === "crate" || p.type === "domino") {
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
      if (p.type === "cone" || p.type === "pin") {
        const b = physics.propBodies[p.id];
        if (!b) return;
        const bp = b.translation();
        const dist = Math.hypot(bp.x - cp.x, bp.z - cp.z);
        if (dist < 4.8 && dist > 0.2) {
          b.wakeUp();
          b.applyImpulse(
            { x: ((bp.x - cp.x) / dist) * 5.5, y: 4.5, z: ((bp.z - cp.z) / dist) * 5.5 },
            true
          );
        }
      }
    });
  }, [hornSignal, physics]);

  useEffect(() => {
    if (resetSignal === 0) return;
    const { chassisBody } = physics;
    chassisBody.setTranslation({ x: SPAWN_POS[0], y: SPAWN_POS[1], z: SPAWN_POS[2] }, true);
    chassisBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    chassisBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    chassisBody.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    nitroRef.current = 100;
    onNitroChange(100);
    prevVelRef.current.set(0, 0, 0);
  }, [resetSignal, physics, onNitroChange]);

  useEffect(() => {
    if (resetBlocksSignal === 0) return;
    resetPropsByType(["crate", "cone", "pin", "letter", "domino", "bomb", "barrel"]);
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
  }, [teleportTarget, physics, onTeleportHandled, yawQuatTmp]);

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
    if (speedDelta > 3.2 && nowMs - lastHitTimeRef.current > 180) {
      lastHitTimeRef.current = nowMs;
      soundEngine.playImpact(speedDelta);
      shakeTraumaRef.current = Math.max(shakeTraumaRef.current, Math.min(0.45, speedDelta * 0.04));
    }
    prevVelRef.current.copy(velVec);

    const signedForwardSpeed = forwardVec.dot(velVec);
    const absSpeed = Math.abs(signedForwardSpeed);
    const kmh = Math.round(absSpeed * 3.6);

    const maxSteer = kmh > 48 ? 0.22 : kmh > 25 ? 0.3 : 0.38;
    const targetSteer = ((ctrl.left ? 1 : 0) - (ctrl.right ? 1 : 0)) * maxSteer;
    currentSteerRef.current += (targetSteer - currentSteerRef.current) * Math.min(1, dt * 6.5);
    vehicle.setWheelSteering(0, currentSteerRef.current);
    vehicle.setWheelSteering(1, currentSteerRef.current);

    const canManualBoost = ctrl.boost && nitroRef.current > 2 && (ctrl.forward || absSpeed > 2);
    const isBoost = padBoostActive || canManualBoost;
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

    const maxEngine = isBoost ? -1350 : -960;
    const speedLimit = isBoost ? 26.4 : 22.22;
    let brakeForce = 0;
    let engineForce = 0;
    let nextGear: "D" | "R" | "N" | "BRK" = "N";
    let brakingVisual = false;

    if (ctrl.brake) {
      brakingVisual = true;
      nextGear = "BRK";
      vehicle.setWheelBrake(0, 22);
      vehicle.setWheelBrake(1, 22);
      vehicle.setWheelBrake(2, 34);
      vehicle.setWheelBrake(3, 34);
      vehicle.setWheelFrictionSlip(2, weather === "rain" ? 1.3 : 1.7);
      vehicle.setWheelFrictionSlip(3, weather === "rain" ? 1.3 : 1.7);
      for (let i = 0; i < 4; i++) vehicle.setWheelEngineForce(i, 0);
    } else {
      const drySlip = weather === "rain" ? 2.9 : 3.5;
      vehicle.setWheelFrictionSlip(2, drySlip);
      vehicle.setWheelFrictionSlip(3, drySlip);

      if (ctrl.forward || padBoostActive) {
        if (signedForwardSpeed < -0.8) {
          brakeForce = 24;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < speedLimit ? maxEngine : 0;
          nextGear = "D";
        }
      } else if (ctrl.backward) {
        if (signedForwardSpeed > 0.8) {
          brakeForce = 24;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < 8.5 ? 760 : 0;
          nextGear = "R";
        }
      } else {
        brakeForce = 3.5;
        nextGear = absSpeed < 0.4 ? "N" : signedForwardSpeed > 0 ? "D" : "R";
      }

      for (let i = 0; i < 4; i++) {
        vehicle.setWheelEngineForce(i, engineForce);
        vehicle.setWheelBrake(i, brakeForce);
      }
    }

    const activeBoostVisual = isBoost && (ctrl.forward || padBoostActive);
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
      wheelLocalPos.set(wx, wy - suspLen, wz).applyQuaternion(chassisQuat).add(chassisPosVec);
      wheelGroup.position.copy(wheelLocalPos);

      const steerAngle = vehicle.wheelSteering(i) ?? 0;
      const spinAngle = vehicle.wheelRotation(i) ?? 0;
      qSteer.setFromAxisAngle(Y_AXIS, steerAngle);
      qSpin.setFromAxisAngle(X_AXIS, spinAngle);
      wheelGroup.quaternion.copy(chassisQuat).multiply(qSteer).multiply(qSpin);
    }

    // Track Air Time & Aerial Stunt Hoops
    if (!inContact && finalPos.y > 1.32) {
      if (airStartRef.current === null) airStartRef.current = nowMs;
    } else if (inContact && airStartRef.current !== null) {
      const airSec = (nowMs - airStartRef.current) / 1000;
      airStartRef.current = null;
      if (airSec > 0.36) {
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
      vfxRef.current?.triggerConfetti([-29.6, 2.0, 22.5], 60);
      onGoalScored();
    }

    // Interactive Pressure Plates: Explode, Rebuild, Reset Pins, AI Core Ping, Speed Trap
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
      vfxRef.current?.triggerConfetti([10.0, 2.4, -10.5], 24);
      onCorePing();
    }
    if (
      trapCooldownRef.current <= 0 &&
      kmh > 10 &&
      finalPos.x > 49 &&
      finalPos.x < 61 &&
      Math.abs(finalPos.z + 4) < 3.6
    ) {
      trapCooldownRef.current = 2.0;
      soundEngine.playSpeedTrap();
      vfxRef.current?.triggerConfetti([62.5, 2.8, -4], 25);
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
          prop.type === "domino"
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
          vfxRef.current?.triggerConfetti([18, 1.5, -26], 65);
        } else {
          soundEngine.playWoodTap(pinsDownCount);
        }
      }
      lastPinsRef.current = pinsDownCount;
      onPinsDownChange(pinsDownCount);
    }

    const rDist = Math.hypot(finalPos.x, finalPos.z);
    const isOffRoad = Math.abs(finalPos.x) > 5.0 && Math.abs(finalPos.z) > 5.0 && (rDist < 49.5 || rDist > 60.5);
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

    soundEngine.updateDrivingAudio(
      kmh,
      ctrl.forward || ctrl.backward || padBoostActive,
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

    // Smooth Intro Scenic Orbit before Engine Start, otherwise Isometric / Chase / Action Camera
    if (!hasStarted) {
      const a = state.clock.elapsedTime * 0.18;
      cameraTargetPos.set(Math.sin(a) * 20, 14, Math.cos(a) * 20);
      camera.position.lerp(cameraTargetPos, 0.05);
      cameraLookAt.set(0, 1.0, 2);
      camera.lookAt(cameraLookAt);
    } else {
      const shakeMag = shakeTraumaRef.current * shakeTraumaRef.current * 0.65;
      const shakeX = Math.sin(state.clock.elapsedTime * 44) * shakeMag;
      const shakeY = Math.cos(state.clock.elapsedTime * 38) * shakeMag;

      if (cameraMode === "iso") {
        cameraTargetPos.set(finalPos.x + 14.5 + shakeX, finalPos.y + 15.0 + shakeY, finalPos.z + 14.5);
        camera.position.lerp(cameraTargetPos, 0.09);
        cameraLookAt.set(
          finalPos.x + forwardVec.x * 1.6,
          finalPos.y + 0.4,
          finalPos.z + forwardVec.z * 1.6
        );
      } else if (cameraMode === "action") {
        cameraTargetPos.set(
          finalPos.x - forwardVec.x * 6.8 + shakeX,
          finalPos.y + 3.2 + shakeY,
          finalPos.z - forwardVec.z * 6.8
        );
        camera.position.lerp(cameraTargetPos, 0.14);
        cameraLookAt.set(
          finalPos.x + forwardVec.x * 5.5,
          finalPos.y + 0.75,
          finalPos.z + forwardVec.z * 5.5
        );
      } else {
        const camDist = 10.2 + Math.min(3.0, absSpeed * 0.12);
        cameraTargetPos.set(
          finalPos.x - forwardVec.x * camDist + 2.2 + shakeX,
          finalPos.y + 5.6 + shakeY,
          finalPos.z - forwardVec.z * camDist + 2.2
        );
        camera.position.lerp(cameraTargetPos, 0.09);
        cameraLookAt.set(
          finalPos.x + forwardVec.x * 3.0,
          finalPos.y + 0.65,
          finalPos.z + forwardVec.z * 3.0
        );
      }
      camera.lookAt(cameraLookAt);
    }

    if (kmh !== lastSpeedRef.current) {
      lastSpeedRef.current = kmh;
      onSpeedChange(kmh);
    }

    if (state.clock.elapsedTime - lastMiniMapUpdateRef.current > 0.1) {
      lastMiniMapUpdateRef.current = state.clock.elapsedTime;
      onPositionChange([finalPos.x, finalPos.z]);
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

    // Social Launch Pads beside Contact Hub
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
          <Stars radius={140} depth={50} count={2600} factor={3.8} fade />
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
            shadow-camera-left={-82}
            shadow-camera-right={82}
            shadow-camera-top={82}
            shadow-camera-bottom={-82}
          />
        </>
      )}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial
          map={terrainTex}
          bumpMap={terrainTex}
          bumpScale={0.04}
          roughness={isRain ? 0.45 : 0.94}
          metalness={isRain ? 0.18 : 0.0}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow>
        <planeGeometry args={[8.0, 108]} />
        <meshStandardMaterial
          map={asphaltTex}
          bumpMap={asphaltTex}
          bumpScale={0.025}
          roughness={isRain ? 0.25 : 0.86}
          metalness={isRain ? 0.35 : 0.04}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[108, 8.0]} />
        <meshStandardMaterial
          map={asphaltCrossTex}
          bumpMap={asphaltCrossTex}
          bumpScale={0.025}
          roughness={isRain ? 0.25 : 0.86}
          metalness={isRain ? 0.35 : 0.04}
        />
      </mesh>

      <RaceTrack
        isNight={theme.isNight}
        leaderboard={leaderboard}
        bestWpm={bestWpm}
        bestTrapSpeed={bestTrapSpeed}
        trapFlash={trapFlash}
      />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <circleGeometry args={[10, 48]} />
        <meshStandardMaterial
          map={plazaTex}
          bumpMap={plazaTex}
          bumpScale={0.025}
          roughness={isRain ? 0.3 : 0.8}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <ringGeometry args={[4.4, 4.8, 48]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.65} />
      </mesh>

      {[
        [-6.0, -6.0],
        [6.0, -6.0],
        [-6.0, 6.0],
        [6.0, 6.0],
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

      {[-42, -26, -18, 18, 26, 42].map((z) => (
        <mesh key={`rz-${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, z]}>
          <planeGeometry args={[0.24, 3.2]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}
      {[-42, -26, -18, 18, 26, 42].map((x) => (
        <mesh key={`rx-${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.016, 0]}>
          <planeGeometry args={[3.2, 0.24]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}

      {[
        { pos: [0, 0.6, -WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.2, 1.4] as [number, number, number] },
        { pos: [0, 0.6, WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.2, 1.4] as [number, number, number] },
        { pos: [-WORLD_HALF, 0.6, 0] as [number, number, number], args: [1.4, 1.2, WORLD_HALF * 2] as [number, number, number] },
        { pos: [WORLD_HALF, 0.6, 0] as [number, number, number], args: [1.4, 1.2, WORLD_HALF * 2] as [number, number, number] },
      ].map((wall, i) => (
        <mesh key={i} position={wall.pos} receiveShadow castShadow>
          <boxGeometry args={wall.args} />
          <meshStandardMaterial color="#475569" metalness={0.3} roughness={0.7} />
        </mesh>
      ))}

      {RAMPS.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={r.rot} castShadow receiveShadow>
          <boxGeometry args={r.size} />
          <meshStandardMaterial color="#334155" emissive={r.color} emissiveIntensity={0.28} metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {BOULDERS.map((rock, i) => (
        <mesh key={`rock-${i}`} position={[rock.pos[0], rock.radius * 0.55, rock.pos[1]]} castShadow receiveShadow>
          <dodecahedronGeometry args={[rock.radius, 0]} />
          <meshStandardMaterial color="#64748b" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}

      {STREET_LAMPS.map((pos, i) => (
        <StreetLamp key={i} position={pos} isNight={theme.isNight} />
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
      <WorldScenery theme={theme} />
      <WorldActivities
        isNight={theme.isNight}
        raceActive={raceActive}
        currentCheckpoint={currentCheckpoint}
        explodeFlash={explodeFlash}
        goalsScored={goalsScored}
        corePings={corePings}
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
              <cylinderGeometry args={[0.16, 0.22, 1.2, 12]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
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

  const [hasStarted, setHasStarted] = useState(false);
  const [rapierReady, setRapierReady] = useState(false);
  const [activeZone, setActiveZone] = useState<WorldZone | null>(null);
  const [zoneDismissed, setZoneDismissed] = useState(false);
  const [activeSocialPad, setActiveSocialPad] = useState<SocialPadSpec | null>(null);
  const [activeActivity, setActiveActivity] = useState<"computerLab" | "bonfire" | "house" | null>(null);
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [discoveredZones, setDiscoveredZones] = useState<Set<string>>(() => new Set());
  const [collectedOrbs, setCollectedOrbs] = useState<Set<string>>(() => new Set());
  const [clearedHoops, setClearedHoops] = useState<Set<string>>(() => new Set());
  const [hasExploded, setHasExploded] = useState(false);
  const [hasFinishedLap, setHasFinishedLap] = useState(false);
  const [blocksSmashed, setBlocksSmashed] = useState(0);
  const [pinsDown, setPinsDown] = useState(0);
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
  const [resetSignal, setResetSignal] = useState(0);
  const [resetBlocksSignal, setResetBlocksSignal] = useState(0);
  const [explodeSignal, setExplodeSignal] = useState(0);
  const [hornSignal, setHornSignal] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<TeleportSpec | null>(null);
  const [themeId, setThemeId] = useState<WorldThemeId>("terracotta");
  const [weather, setWeather] = useState<WeatherType>("breeze");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [carColor, setCarColor] = useState<string>(CAR_COLORS[1].hex);
  const [cameraMode, setCameraMode] = useState<CameraMode>("iso");

  const theme = WORLD_THEMES[themeId];

  const showTempBanner = (text: string) => {
    setWorldBanner(text);
    setTimeout(() => setWorldBanner((curr) => (curr === text ? null : curr)), 2400);
  };

  const enterWorld = () => {
    setHasStarted(true);
    soundEngine.startContinuousAudio();
    soundEngine.playThemeSwitch();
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
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      soundEngine.dispose();
    };
  }, []);

  const [raceActive, setRaceActive] = useState(false);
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
    setGoalsScored((g) => {
      const next = g + 1;
      showTempBanner(`GOOOAAAL! (${next} SCORED)`);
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

  const startCircuitRace = () => {
    setHasStarted(true);
    setTeleportTarget({ pos: [-8, 1.3, -TRACK_RADIUS], yaw: -Math.PI / 2 });
    setRaceActive(true);
    setCurrentCheckpoint(1);
    setRaceStartMs(performance.now());
    setRaceElapsedMs(0);
    setFinishedLapMs(null);
    soundEngine.playCheckpoint(1);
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
      if (labModalOpen || leaderboardOpen || missionsOpen) return;
      if (!hasStarted && (e.code === "Enter" || e.code === "KeyW" || e.code === "ArrowUp")) {
        enterWorld();
      }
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
  }, [labModalOpen, leaderboardOpen, missionsOpen, hasStarted]);

  const setControl = (key: keyof ControlState, value: boolean) => {
    controlsRef.current[key] = value;
  };

  const toMiniMapPct = (val: number) => Math.max(5, Math.min(95, ((val + WORLD_HALF) / (WORLD_HALF * 2)) * 100));

  const missions: MissionItem[] = [
    {
      id: "zones",
      label: "Discover all 5 Portfolio Zones",
      done: discoveredZones.size === WORLD_ZONES.length,
      hint: `${discoveredZones.size}/${WORLD_ZONES.length} visited (About, Projects, Experience, Contact, Achievements)`,
      jumpPos: [-15, 1.3, 30],
    },
    {
      id: "orbs",
      label: "Collect all 8 Golden Knowledge Orbs",
      done: collectedOrbs.size === COLLECTIBLE_ORBS.length,
      hint: `${collectedOrbs.size}/${COLLECTIBLE_ORBS.length} orbs gathered`,
      jumpPos: [0, 1.3, -15],
    },
    {
      id: "strike",
      label: "Knock down all 10 Bowling Pins",
      done: maxPinsDown >= 10,
      hint: `Best throw: ${maxPinsDown}/10 pins at NE Alley`,
      jumpPos: [18, 1.3, -18],
    },
    {
      id: "goal",
      label: "Score a Soccer Goal",
      done: goalsScored > 0,
      hint: `Push the ball into the SW Pitch goalpost (${goalsScored} scored)`,
      jumpPos: [-18, 1.3, 22.5],
    },
    {
      id: "explode",
      label: "Detonate the SE Demolition Yard",
      done: hasExploded,
      hint: "Drive onto the red EXPLODE pad or press X",
      jumpPos: [16, 1.3, 18.5],
    },
    {
      id: "hoop",
      label: "Jump through an Aerial Stunt Hoop",
      done: clearedHoops.size > 0,
      hint: `Boost off a ramp into a neon air ring (${clearedHoops.size}/4)`,
      jumpPos: [12, 1.3, -38],
    },
    {
      id: "trap",
      label: "Clock 65+ KM/H on the Speed Trap",
      done: bestTrapSpeed >= 65,
      hint: `Peak trap record: ${bestTrapSpeed} KM/H (East Track Straight)`,
      jumpPos: [TRACK_RADIUS, 1.3, -24],
    },
    {
      id: "lap",
      label: "Complete 1 Circuit Race Lap",
      done: hasFinishedLap,
      hint: "Clear all 8 checkpoints around the R=55m circuit",
      jumpPos: [-8, 1.3, -TRACK_RADIUS],
    },
    {
      id: "lab",
      label: "Complete a Coding Lab Typing Test",
      done: bestWpm > 0,
      hint: bestWpm > 0 ? `Personal record: ${bestWpm} WPM` : "Visit the NE Coding Lab",
      jumpPos: [22, 1.3, -22],
    },
  ];
  const completedMissions = missions.filter((m) => m.done).length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1a100a] select-none">
      {!rapierReady ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 font-mono text-amber-200">
          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs tracking-[0.25em] uppercase">Booting Rapier3D World...</p>
        </div>
      ) : (
        <Canvas
          shadows="soft"
          dpr={[1, 1.75]}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
          camera={{ position: [14.5, 16, 24], fov: 38 }}
        >
          <Suspense fallback={null}>
            <RapierPhysicsScene
              hasStarted={hasStarted}
              controlsRef={controlsRef}
              teleportTarget={teleportTarget}
              onTeleportHandled={() => setTeleportTarget(null)}
              resetSignal={resetSignal}
              resetBlocksSignal={resetBlocksSignal}
              explodeSignal={explodeSignal}
              hornSignal={hornSignal}
              onTriggerExplosion={triggerExplosion}
              onTriggerRebuild={() => {
                setResetBlocksSignal((n) => n + 1);
                showTempBanner("REBUILT PROPS & PINS");
              }}
              onCorePing={() => {
                setCorePings((c) => {
                  const next = c + 1;
                  showTempBanner(`AI CORE PING #${next} // SYSTEM ONLINE`);
                  return next;
                });
              }}
              onZoneChange={handleZoneChange}
              onSocialPadChange={setActiveSocialPad}
              onActivityChange={handleActivityChange}
              onSpeedChange={setSpeed}
              onNitroChange={setNitroPct}
              onGearChange={setGear}
              onPositionChange={setRoverPos}
              onBlocksSmashedChange={setBlocksSmashed}
              onPinsDownChange={(p) => {
                setPinsDown(p);
                setMaxPinsDown((m) => Math.max(m, p));
              }}
              onGoalScored={handleGoalScored}
              onTrapSpeed={handleTrapSpeed}
              onHoopCleared={(id) => {
                setClearedHoops((prev) => {
                  const next = new Set(prev);
                  next.add(id);
                  showTempBanner(`STUNT HOOP CLEARED! (${next.size}/4)`);
                  return next;
                });
              }}
              onStuntAir={(sec) => showTempBanner(`BIG AIR! ${sec.toFixed(2)}s`)}
              collectedOrbs={collectedOrbs}
              onCollectOrb={handleCollectOrb}
              raceActive={raceActive}
              currentCheckpoint={currentCheckpoint}
              onCheckpointHit={handleCheckpointHit}
              leaderboard={leaderboard}
              bestWpm={bestWpm}
              bestTrapSpeed={bestTrapSpeed}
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
      )}

      {/* Personalized Entry Welcome Screen over Orbiting 3D Diorama */}
      {!hasStarted && rapierReady && (
        <div className="fixed inset-0 z-40 flex items-end md:items-center justify-center p-4 bg-slate-950/35 backdrop-blur-[2px]">
          <div className="w-full max-w-lg rounded-3xl bg-slate-950/90 border border-amber-400/40 p-6 md:p-8 shadow-2xl font-mono text-center space-y-5 backdrop-blur-xl">
            <div className="flex flex-col items-center gap-3">
              <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-amber-400 shadow-lg shadow-amber-500/20">
                <Image
                  src="/profile.jpg"
                  alt="Gaurav Raju Nawale"
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-[10px] font-black tracking-[0.22em] text-amber-300 uppercase">
                Lifetime Learner • ID: GNR_026 • ICEM Pune
              </div>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                GAURAV RAJU NAWALE
              </h1>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                CertiOwn Founder, Computer Engineering Builder &amp; Techfest IIT Bombay Rank 5. Drive around to explore my Projects, Verified Honors, Coding Lab, Soccer &amp; Demolition Yard.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-300">
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-cyan-400 font-black">WASD / ↑↓←→</div>
                <div className="mt-0.5">Drive MH-12 GNR</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-rose-400 font-black">SPACE / SHIFT</div>
                <div className="mt-0.5">Drift / Nitro</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-amber-400 font-black">T / V / X</div>
                <div className="mt-0.5">Theme / Weather / Boom</div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={enterWorld}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 text-xs font-black uppercase tracking-widest hover:brightness-110 transition-all shadow-lg shadow-amber-500/25"
              >
                Start Engine →
              </button>
              <Link
                href="/"
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Classic Portfolio
              </Link>
            </div>
          </div>
        </div>
      )}

      {worldBanner && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-30 px-5 py-2 rounded-full bg-slate-950/90 border border-amber-400 text-xs font-mono font-black tracking-widest text-amber-300 shadow-2xl animate-bounce">
          {worldBanner}
        </div>
      )}

      {/* Top HUD */}
      {hasStarted && (
        <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-3 md:p-5 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700/80 text-[11px] font-mono font-bold uppercase tracking-widest text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-colors backdrop-blur-md"
            >
              <ArrowLeft size={13} /> Classic
            </Link>
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-cyan-400 backdrop-blur-md">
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
            <button
              type="button"
              onClick={() => setMissionsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-cyan-500/40 text-[11px] font-mono text-cyan-300 hover:border-cyan-400 backdrop-blur-md"
            >
              <ListChecks size={13} />
              <span>Quests {completedMissions}/{missions.length}</span>
            </button>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={startCircuitRace}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border backdrop-blur-md transition-all ${
                raceActive
                  ? "bg-emerald-500/25 border-emerald-400 text-emerald-300 animate-pulse"
                  : "bg-slate-950/80 border-amber-500/60 text-amber-300 hover:bg-amber-500/20"
              }`}
            >
              <Flag size={12} />
              {raceActive
                ? `CP ${currentCheckpoint}/${RACE_CHECKPOINTS.length} • ${(raceElapsedMs / 1000).toFixed(1)}s`
                : "Race"}
            </button>

            <button
              type="button"
              onClick={triggerExplosion}
              title="Detonate Demolition Yard (X)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border border-rose-500/60 bg-slate-950/80 text-rose-400 hover:bg-rose-500/20 backdrop-blur-md"
            >
              <Flame size={12} /> Explode
            </button>

            <button
              type="button"
              onClick={() => setLabModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border border-cyan-500/60 bg-slate-950/80 text-cyan-300 hover:bg-cyan-500/20 backdrop-blur-md"
            >
              <Terminal size={12} /> Lab
            </button>

            <button
              type="button"
              onClick={() => setLeaderboardOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border border-slate-700 bg-slate-950/80 text-slate-200 hover:border-amber-400 backdrop-blur-md"
            >
              <Trophy size={12} className="text-amber-400" /> Ranks
            </button>

            <div className="flex items-center gap-1 px-2 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 backdrop-blur-md">
              {CAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCarColor(c.hex)}
                  title={c.label}
                  aria-label={`Paint car ${c.label}`}
                  className={`w-3 h-3 rounded-full border transition-transform ${
                    carColor === c.hex ? "border-white scale-125" : "border-white/30 hover:scale-110"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            {WORLD_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setTeleportTarget({ pos: z.spawnOffset })}
                className={`px-2.5 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border backdrop-blur-md transition-all ${
                  activeZone?.id === z.id
                    ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                    : discoveredZones.has(z.id)
                    ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-300"
                    : "bg-slate-950/80 border-slate-700/80 text-slate-300 hover:border-slate-500"
                }`}
              >
                {z.id}
              </button>
            ))}

            <button
              type="button"
              onClick={cycleTheme}
              title="Cycle Bruno Theme (T)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 text-[10px] font-mono font-bold text-slate-200 hover:border-amber-400 transition-colors backdrop-blur-md"
            >
              <Palette size={12} style={{ color: theme.swatch }} />
              <span className="hidden xl:inline">{theme.label}</span>
            </button>

            <button
              type="button"
              onClick={cycleWeather}
              title="Cycle Weather (V)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 text-[10px] font-mono font-bold text-sky-300 hover:border-sky-400 transition-colors backdrop-blur-md uppercase"
            >
              <CloudRain size={12} />
              {WEATHER_MODES.find((m) => m.id === weather)?.label}
            </button>

            <button
              type="button"
              onClick={cycleCamera}
              title={`Camera Mode: ${cameraMode.toUpperCase()} (C)`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 text-[10px] font-mono text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors backdrop-blur-md uppercase"
            >
              <Camera size={12} /> {cameraMode}
            </button>
            <button
              type="button"
              onClick={triggerHorn}
              title="Car Horn (H)"
              className="p-2 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-amber-300 hover:border-amber-400 transition-colors backdrop-blur-md"
            >
              <Megaphone size={13} />
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              title={soundEnabled ? "Mute Synth SFX" : "Unmute Synth SFX"}
              className="p-2 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors backdrop-blur-md"
            >
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            </button>
            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              title="Reset Car (R)"
              className="p-2 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors backdrop-blur-md"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Live Compact Mini-Map Radar */}
      {hasStarted && (
        <div className="hidden md:block fixed bottom-5 right-5 z-20 w-36 h-36 rounded-2xl bg-slate-950/82 border border-slate-700/80 backdrop-blur-md p-2 shadow-2xl">
          <div className="relative w-full h-full rounded-xl bg-slate-900/80 border border-slate-800 overflow-hidden">
            <div className="absolute left-1/2 top-0 bottom-0 w-1 -translate-x-1/2 bg-slate-800" />
            <div className="absolute top-1/2 left-0 right-0 h-1 -translate-y-1/2 bg-slate-800" />
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-500/40 pointer-events-none"
              style={{ width: "78%", height: "78%" }}
            />
            {COLLECTIBLE_ORBS.map((orb) =>
              collectedOrbs.has(orb.id) ? null : (
                <div
                  key={orb.id}
                  className="absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400"
                  style={{
                    left: `${toMiniMapPct(orb.position[0])}%`,
                    top: `${toMiniMapPct(orb.position[2])}%`,
                  }}
                />
              )
            )}
            <button
              type="button"
              onClick={() => setTeleportTarget({ pos: [22, 1.3, -22] })}
              title="Computer Lab & Bowling Alley"
              className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-cyan-400"
              style={{ left: `${toMiniMapPct(31)}%`, top: `${toMiniMapPct(-31)}%` }}
            />
            <button
              type="button"
              onClick={() => setTeleportTarget({ pos: [-20, 1.3, -20] })}
              title="Whisper Lake Camp"
              className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-400"
              style={{ left: `${toMiniMapPct(-25)}%`, top: `${toMiniMapPct(-25)}%` }}
            />
            <button
              type="button"
              onClick={() => setTeleportTarget({ pos: [-17, 1.3, 22.5] })}
              title="SW Soccer Pitch & Villa"
              className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-emerald-400"
              style={{ left: `${toMiniMapPct(-23)}%`, top: `${toMiniMapPct(22.5)}%` }}
            />
            <button
              type="button"
              onClick={() => setTeleportTarget({ pos: [19.5, 1.3, 18.5] })}
              title="SE Demolition & Explode Yard"
              className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500"
              style={{ left: `${toMiniMapPct(25)}%`, top: `${toMiniMapPct(22)}%` }}
            />
            {WORLD_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setTeleportTarget({ pos: z.spawnOffset })}
                title={`Drive to ${z.id}`}
                className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-white/70 hover:scale-125 transition-transform"
                style={{
                  left: `${toMiniMapPct(z.position[0])}%`,
                  top: `${toMiniMapPct(z.position[2])}%`,
                  backgroundColor: z.color,
                }}
              />
            ))}
            <div
              className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_#22d3ee]"
              style={{
                left: `${toMiniMapPct(roverPos[0])}%`,
                top: `${toMiniMapPct(roverPos[1])}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Active Zone Card with Dismiss & Direct Route Link */}
      {hasStarted && activeZone && !zoneDismissed && !labModalOpen && (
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

      {/* Interactive Social Launch Card when parked on a floor button */}
      {hasStarted && activeSocialPad && !activeZone && !labModalOpen && (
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

      {hasStarted && !activeZone && !activeSocialPad && (activeActivity === "bonfire" || activeActivity === "house") && !labModalOpen && (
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

      {missionsOpen && (
        <MissionsModal
          missions={missions}
          onJump={(pos) => setTeleportTarget({ pos })}
          onClose={() => setMissionsOpen(false)}
        />
      )}

      {leaderboardOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 font-mono">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-black uppercase tracking-widest">
                <Trophy size={16} /> Circuit Leaderboard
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
                  New Lap
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {hasStarted && !activeZone && !activeSocialPad && !activeActivity && (
        <div className="hidden md:flex fixed bottom-5 left-5 z-20 items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-slate-300 backdrop-blur-md">
          <span><strong className="text-cyan-400">ORBS</strong> {collectedOrbs.size}/8</span>
          <span>•</span>
          <span><strong className="text-amber-400">PINS</strong> {pinsDown}/10</span>
          <span>•</span>
          <span><strong className="text-emerald-400">GOALS</strong> {goalsScored}</span>
          <span>•</span>
          <span><strong className="text-rose-400">SMASH</strong> {blocksSmashed}/{TOTAL_SMASHABLE}</span>
          <span>•</span>
          <span><strong className="text-sky-400">T</strong> Theme • <strong className="text-sky-400">V</strong> Weather</span>
        </div>
      )}

      {hasStarted && (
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
      )}
    </div>
  );
}
