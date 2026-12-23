"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import * as CANNON from "cannon-es";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Zap,
  Compass,
  ExternalLink,
  Gamepad2,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Trophy,
  OctagonAlert,
  Flag,
  Terminal,
  Box,
  Camera,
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
import { BUILDING_COLLIDERS, ZoneBuildings } from "./ZoneBuildings";
import { PARK_TREES, SCENERY_COLLIDERS, WorldScenery } from "./WorldScenery";
import {
  ACTIVITY_COLLIDERS,
  ACTIVITY_TRIGGERS,
  RACE_CHECKPOINTS,
  WorldActivities,
} from "./WorldActivities";
import {
  CampfireOrHouseCard,
  ComputerLabModal,
  type LeaderboardEntry,
} from "./MiniGameModals";
import { BOOST_PADS, RaceTrack, TRACK_COLLIDERS } from "./RaceTrack";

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
  type: "crate" | "cone" | "pin" | "letter";
  position: [number, number, number];
  color: string;
  label?: string;
}

const WORLD_HALF = 150;

const COLLECTIBLE_ORBS: { id: string; position: [number, number, number] }[] = [
  { id: "orb-1", position: [0, 1.8, -42] },   // Mid-air ramp reward!
  { id: "orb-2", position: [42, 1.8, 0] },
  { id: "orb-3", position: [-42, 1.8, 0] },
  { id: "orb-4", position: [0, 1.3, 44] },
  { id: "orb-5", position: [44, 1.3, -38] },
  { id: "orb-6", position: [-44, 1.3, -44] },
  { id: "orb-7", position: [44, 1.3, 44] },
  { id: "orb-8", position: [-44, 1.3, 44] },
];

// 10 Bowling Pins arranged in a 1-2-3-4 triangle at NE Bowling Alley [44, 0, -49]
const BOWLING_PINS: DynamicPropSpec[] = [
  { id: "pin-1", type: "pin", position: [44.0, 0.7, -45.5], color: "#f8fafc" },
  { id: "pin-2", type: "pin", position: [43.3, 0.7, -47.0], color: "#f8fafc" },
  { id: "pin-3", type: "pin", position: [44.7, 0.7, -47.0], color: "#f8fafc" },
  { id: "pin-4", type: "pin", position: [42.6, 0.7, -48.5], color: "#f8fafc" },
  { id: "pin-5", type: "pin", position: [44.0, 0.7, -48.5], color: "#f8fafc" },
  { id: "pin-6", type: "pin", position: [45.4, 0.7, -48.5], color: "#f8fafc" },
  { id: "pin-7", type: "pin", position: [41.9, 0.7, -50.0], color: "#f8fafc" },
  { id: "pin-8", type: "pin", position: [43.3, 0.7, -50.0], color: "#f8fafc" },
  { id: "pin-9", type: "pin", position: [44.7, 0.7, -50.0], color: "#f8fafc" },
  { id: "pin-10", type: "pin", position: [46.1, 0.7, -50.0], color: "#f8fafc" },
];

// Smashable giant block letters spelling GAURAV on South entrance
const LETTER_BLOCKS: DynamicPropSpec[] = [
  { id: "let-1", type: "letter", position: [-7.5, 0.8, 24], color: "#0ea5e9", label: "G" },
  { id: "let-2", type: "letter", position: [-4.5, 0.8, 24], color: "#22d3ee", label: "A" },
  { id: "let-3", type: "letter", position: [-1.5, 0.8, 24], color: "#6366f1", label: "U" },
  { id: "let-4", type: "letter", position: [1.5, 0.8, 24], color: "#8b5cf6", label: "R" },
  { id: "let-5", type: "letter", position: [4.5, 0.8, 24], color: "#10b981", label: "A" },
  { id: "let-6", type: "letter", position: [7.5, 0.8, 24], color: "#f59e0b", label: "V" },
];

const DYNAMIC_PROPS: DynamicPropSpec[] = [
  ...BOWLING_PINS,
  ...LETTER_BLOCKS,
  // Center avenue crate stacks
  { id: "c1", type: "crate", position: [12, 0.65, -18], color: "#22d3ee" },
  { id: "c2", type: "crate", position: [13.2, 0.65, -18], color: "#6366f1" },
  { id: "c3", type: "crate", position: [12.6, 1.85, -18], color: "#22d3ee" },
  { id: "c4", type: "crate", position: [-12, 0.65, 18], color: "#f43f5e" },
  { id: "c5", type: "crate", position: [-13.2, 0.65, 18], color: "#22d3ee" },
  { id: "c6", type: "crate", position: [-12.6, 1.85, 18], color: "#f43f5e" },
  // SE Cargo Yard Crates
  { id: "c7", type: "crate", position: [48, 0.65, 46], color: "#f59e0b" },
  { id: "c8", type: "crate", position: [49.2, 0.65, 46], color: "#22d3ee" },
  { id: "c9", type: "crate", position: [48.6, 1.85, 46], color: "#f43f5e" },
  // Cones along avenues & SW Slalom Park
  { id: "k1", type: "cone", position: [-4.8, 0.5, -24], color: "#f97316" },
  { id: "k2", type: "cone", position: [4.8, 0.5, -24], color: "#f97316" },
  { id: "k3", type: "cone", position: [-4.8, 0.5, -50], color: "#f97316" },
  { id: "k4", type: "cone", position: [4.8, 0.5, -50], color: "#f97316" },
  { id: "k5", type: "cone", position: [24, 0.5, -4.8], color: "#f97316" },
  { id: "k6", type: "cone", position: [24, 0.5, 4.8], color: "#f97316" },
  { id: "k7", type: "cone", position: [-24, 0.5, -4.8], color: "#f97316" },
  { id: "k8", type: "cone", position: [-24, 0.5, 4.8], color: "#f97316" },
  { id: "k9", type: "cone", position: [-44, 0.5, 44], color: "#f97316" },
  { id: "k10", type: "cone", position: [-48, 0.5, 48], color: "#f97316" },
  { id: "k11", type: "cone", position: [-52, 0.5, 52], color: "#f97316" },
];

const TOTAL_SMASHABLE = DYNAMIC_PROPS.filter((p) => p.type === "crate" || p.type === "pin" || p.type === "letter").length;

const BOULDERS: { pos: [number, number]; radius: number }[] = [
  { pos: [-18, -36], radius: 1.4 },
  { pos: [18, 36], radius: 1.3 },
  { pos: [-70, -58], radius: 1.7 },
  { pos: [70, 72], radius: 1.7 },
  { pos: [-118, 0], radius: 2.0 },
  { pos: [118, 0], radius: 2.0 },
];

const STREET_LAMPS: [number, number][] = [
  [-6.2, -18], [6.2, -48],
  [-6.2, 18], [6.2, 48],
  [18, -6.2], [48, 6.2],
  [-18, 6.2], [-48, -6.2],
];

// Mathematically verified flush-entry ramps (tested in Node so car climbs smoothly & jumps!)
const RAMPS: {
  pos: [number, number, number];
  rot: [number, number, number];
  size: [number, number, number];
  color: string;
}[] = [
  { pos: [0, 0.48, -35], rot: [0.13, 0, 0], size: [7.0, 0.4, 12.0], color: "#0ea5e9" },
  { pos: [35, 0.48, 0], rot: [0, 0, -0.13], size: [12.0, 0.4, 7.0], color: "#6366f1" },
  { pos: [-35, 0.48, 0], rot: [0, 0, 0.13], size: [12.0, 0.4, 7.0], color: "#10b981" },
  { pos: [-48, 0.48, 36], rot: [0.13, 0, 0], size: [7.5, 0.4, 12.0], color: "#f59e0b" },
];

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

function playSynthSound(freq: number, duration = 0.14, type: OscillatorType = "triangle", gainPeak = 0.08) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 1.35), ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    setTimeout(() => ctx.close(), (duration + 0.05) * 1000);
  } catch {
    // Ignore audio context restrictions
  }
}

function StreetLamp({ position, isNight }: { position: [number, number]; isNight: boolean }) {
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.36, 0.5, 10]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.15, 4.8, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 5.05, 0]}>
        <sphereGeometry args={[0.3, 14, 14]} />
        <meshBasicMaterial color={isNight ? "#fef08a" : "#f8fafc"} />
      </mesh>
      {isNight && (
        <pointLight position={[0, 4.8, 0]} intensity={16} distance={24} color="#fde047" />
      )}
    </group>
  );
}

export type CameraMode = "chase" | "iso" | "action";

function PhysicsScene({
  controlsRef,
  teleportTarget,
  onTeleportHandled,
  resetSignal,
  resetBlocksSignal,
  onZoneChange,
  onActivityChange,
  onSpeedChange,
  onGearChange,
  onPositionChange,
  onBlocksSmashedChange,
  onPinsDownChange,
  collectedOrbs,
  onCollectOrb,
  raceActive,
  currentCheckpoint,
  onCheckpointHit,
  isNight,
  soundEnabled,
  paintHex,
  cameraMode,
}: {
  controlsRef: React.MutableRefObject<ControlState>;
  teleportTarget: [number, number, number] | null;
  onTeleportHandled: () => void;
  resetSignal: number;
  resetBlocksSignal: number;
  onZoneChange: (zone: WorldZone | null) => void;
  onActivityChange: (act: "computerLab" | "bonfire" | "house" | null) => void;
  onSpeedChange: (speed: number) => void;
  onGearChange: (gear: "D" | "R" | "N" | "BRK") => void;
  onPositionChange: (pos: [number, number]) => void;
  onBlocksSmashedChange: (count: number) => void;
  onPinsDownChange: (count: number) => void;
  collectedOrbs: Set<string>;
  onCollectOrb: (id: string) => void;
  raceActive: boolean;
  currentCheckpoint: number;
  onCheckpointHit: (cpId: number) => void;
  isNight: boolean;
  soundEnabled: boolean;
  paintHex: string;
  cameraMode: CameraMode;
}) {
  const { camera } = useThree();
  const chassisGroupRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const propMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const orbMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const dustMeshRef = useRef<THREE.InstancedMesh>(null);
  const dustPool = useMemo(
    () =>
      Array.from({ length: 28 }, () => ({
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
      })),
    []
  );
  const dustIndexRef = useRef(0);
  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const lastZoneIdRef = useRef<string | null>(null);
  const lastActivityRef = useRef<string | null>(null);
  const lastSpeedRef = useRef<number>(-1);
  const lastGearRef = useRef<string>("N");
  const lastSmashedRef = useRef<number>(-1);
  const lastPinsRef = useRef<number>(-1);
  const lastMiniMapUpdateRef = useRef<number>(0);
  const currentSteerRef = useRef(0);
  const boostPadTimerRef = useRef(0);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [isBoosting, setIsBoosting] = useState(false);
  const [isBraking, setIsBraking] = useState(false);

  const asphaltTex = useMemo(() => {
    const t = createAsphaltTexture();
    t.repeat.set(1, 24);
    return t;
  }, []);
  const asphaltCrossTex = useMemo(() => {
    const t = createAsphaltTexture();
    t.repeat.set(24, 1);
    return t;
  }, []);
  const terrainTex = useMemo(() => createWarmTerrainTexture(isNight), [isNight]);
  const plazaTex = useMemo(() => createPlazaTileTexture(), []);
  const crateTextures = useMemo(
    () => ({
      "#22d3ee": createCrateTexture("#22d3ee"),
      "#6366f1": createCrateTexture("#6366f1"),
      "#f43f5e": createCrateTexture("#f43f5e"),
      "#f59e0b": createCrateTexture("#f59e0b"),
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
    const world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -20, 0),
    });
    world.broadphase = new CANNON.SAPBroadphase(world);

    const groundMat = new CANNON.Material("ground");
    const chassisMat = new CANNON.Material("chassis");
    const propMat = new CANNON.Material("prop");

    // Zero chassis-to-ground friction so the bumper glides cleanly onto ramps!
    world.addContactMaterial(
      new CANNON.ContactMaterial(chassisMat, groundMat, {
        friction: 0.0,
        restitution: 0.05,
      })
    );
    world.addContactMaterial(
      new CANNON.ContactMaterial(propMat, groundMat, {
        friction: 0.45,
        restitution: 0.2,
      })
    );
    world.defaultContactMaterial.friction = 0.35;
    world.defaultContactMaterial.restitution = 0.12;

    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      material: groundMat,
      shape: new CANNON.Box(new CANNON.Vec3(250, 2, 250)),
      position: new CANNON.Vec3(0, -2, 0),
    });
    world.addBody(groundBody);

    const wallSpecs: { pos: [number, number, number]; size: [number, number, number] }[] = [
      { pos: [0, 1.5, -WORLD_HALF], size: [WORLD_HALF, 1.5, 1.0] },
      { pos: [0, 1.5, WORLD_HALF], size: [WORLD_HALF, 1.5, 1.0] },
      { pos: [-WORLD_HALF, 1.5, 0], size: [1.0, 1.5, WORLD_HALF] },
      { pos: [WORLD_HALF, 1.5, 0], size: [1.0, 1.5, WORLD_HALF] },
    ];
    wallSpecs.forEach((w) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(...w.size)),
      });
      b.position.set(...w.pos);
      world.addBody(b);
    });

    const monumentBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Cylinder(2.8, 3.0, 2.8, 16),
    });
    monumentBody.position.set(0, 1.4, 0);
    world.addBody(monumentBody);

    [...BUILDING_COLLIDERS, ...SCENERY_COLLIDERS, ...ACTIVITY_COLLIDERS, ...TRACK_COLLIDERS].forEach((bc) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(...bc.halfExtents)),
      });
      b.position.set(...bc.pos);
      world.addBody(b);
    });

    // Ramps use groundMat so zero-friction chassis climbs cleanly!
    RAMPS.forEach((r) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        material: groundMat,
        shape: new CANNON.Box(new CANNON.Vec3(r.size[0] / 2, r.size[1] / 2, r.size[2] / 2)),
      });
      b.position.set(...r.pos);
      b.quaternion.setFromEuler(...r.rot);
      world.addBody(b);
    });

    PARK_TREES.forEach((t) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.45 * t.scale, 0.55 * t.scale, 3.2, 8),
      });
      b.position.set(t.pos[0], 1.6, t.pos[1]);
      world.addBody(b);
    });

    STREET_LAMPS.forEach(([lx, lz]) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.32, 0.4, 4.8, 8),
      });
      b.position.set(lx, 2.4, lz);
      world.addBody(b);
    });

    BOULDERS.forEach((rock) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Sphere(rock.radius),
      });
      b.position.set(rock.pos[0], rock.radius * 0.6, rock.pos[1]);
      world.addBody(b);
    });

    const chassisBody = new CANNON.Body({
      mass: 260,
      material: chassisMat,
      shape: new CANNON.Box(new CANNON.Vec3(0.88, 0.32, 1.55)),
      position: new CANNON.Vec3(0, 1.0, 14),
      angularDamping: 0.4,
      linearDamping: 0.05,
    });
    chassisBody.allowSleep = false;

    const vehicle = new CANNON.RaycastVehicle({
      chassisBody,
      indexRightAxis: 0,
      indexUpAxis: 1,
      indexForwardAxis: 2,
    });

    const wheelOptions = {
      radius: 0.435,
      directionLocal: new CANNON.Vec3(0, -1, 0),
      suspensionStiffness: 48,
      suspensionRestLength: 0.42,
      frictionSlip: 3.6,
      dampingRelaxation: 3.2,
      dampingCompression: 4.8,
      maxSuspensionForce: 100000,
      rollInfluence: 0.06,
      axleLocal: new CANNON.Vec3(1, 0, 0),
      chassisConnectionPointLocal: new CANNON.Vec3(),
      maxSuspensionTravel: 0.3,
      customSlidingRotationalSpeed: -30,
      useCustomSlidingRotationalSpeed: true,
    };

    const wheelCoords: [number, number, number, boolean][] = [
      [-0.64, -0.15, -0.96, true],
      [0.64, -0.15, -0.96, true],
      [-0.64, -0.15, 0.96, false],
      [0.64, -0.15, 0.96, false],
    ];
    wheelCoords.forEach(([x, y, z, isFront]) => {
      vehicle.addWheel({
        ...wheelOptions,
        isFrontWheel: isFront,
        chassisConnectionPointLocal: new CANNON.Vec3(x, y, z),
      });
    });

    vehicle.addToWorld(world);

    let lastHitTime = 0;
    chassisBody.addEventListener("collide", (evt: { contact: CANNON.ContactEquation }) => {
      const impact = Math.abs(evt.contact.getImpactVelocityAlongNormal());
      const now = performance.now();
      if (impact > 4 && now - lastHitTime > 220 && soundEnabledRef.current) {
        lastHitTime = now;
        playSynthSound(95, 0.1, "sine", Math.min(0.12, impact * 0.01));
      }
    });

    const propBodies: Record<string, CANNON.Body> = {};
    DYNAMIC_PROPS.forEach((p) => {
      const shape =
        p.type === "crate"
          ? new CANNON.Box(new CANNON.Vec3(0.55, 0.55, 0.55))
          : p.type === "letter"
          ? new CANNON.Box(new CANNON.Vec3(0.7, 0.7, 0.7))
          : p.type === "pin"
          ? new CANNON.Cylinder(0.18, 0.25, 1.3, 10)
          : new CANNON.Cylinder(0.16, 0.42, 0.9, 10);
      const body = new CANNON.Body({
        mass: p.type === "letter" ? 12 : p.type === "crate" ? 16 : p.type === "pin" ? 4 : 6,
        material: propMat,
        shape,
        position: new CANNON.Vec3(...p.position),
        linearDamping: 0.25,
        angularDamping: 0.35,
      });
      world.addBody(body);
      propBodies[p.id] = body;
    });

    return { world, vehicle, chassisBody, propBodies };
  }, []);

  useEffect(() => {
    if (resetSignal === 0) return;
    const { chassisBody } = physics;
    chassisBody.position.set(0, 1.2, 14);
    chassisBody.velocity.set(0, 0, 0);
    chassisBody.angularVelocity.set(0, 0, 0);
    chassisBody.quaternion.set(0, 0, 0, 1);
  }, [resetSignal, physics]);

  useEffect(() => {
    if (resetBlocksSignal === 0) return;
    const { propBodies } = physics;
    DYNAMIC_PROPS.forEach((p) => {
      const b = propBodies[p.id];
      if (!b) return;
      b.position.set(...p.position);
      b.velocity.set(0, 0, 0);
      b.angularVelocity.set(0, 0, 0);
      b.quaternion.set(0, 0, 0, 1);
    });
  }, [resetBlocksSignal, physics]);

  useEffect(() => {
    if (!teleportTarget) return;
    const { chassisBody } = physics;
    chassisBody.position.set(teleportTarget[0], teleportTarget[1], teleportTarget[2]);
    chassisBody.velocity.set(0, 0, 0);
    chassisBody.angularVelocity.set(0, 0, 0);
    chassisBody.quaternion.set(0, 0, 0, 1);
    onTeleportHandled();
  }, [teleportTarget, physics, onTeleportHandled]);

  const cameraTargetPos = useMemo(() => new THREE.Vector3(), []);
  const cameraLookAt = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new CANNON.Vec3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { world, vehicle, chassisBody, propBodies } = physics;
    const ctrl = controlsRef.current;

    const localUp = chassisBody.quaternion.vmult(new CANNON.Vec3(0, 1, 0));
    if (localUp.y < 0.2) {
      chassisBody.position.y += 1.0;
      chassisBody.velocity.set(0, 0, 0);
      chassisBody.angularVelocity.set(0, 0, 0);
      chassisBody.quaternion.setFromEuler(0, 0, 0);
    }

    // Check Nitro Boost Pads on Race Track
    if (boostPadTimerRef.current > 0) boostPadTimerRef.current -= dt;
    for (const bp of BOOST_PADS) {
      if (Math.hypot(chassisBody.position.x - bp.pos[0], chassisBody.position.z - bp.pos[2]) < 3.4) {
        if (boostPadTimerRef.current <= 0 && soundEnabledRef.current) {
          playSynthSound(440, 0.22, "sawtooth", 0.06);
        }
        boostPadTimerRef.current = 1.6;
      }
    }
    const padBoostActive = boostPadTimerRef.current > 0;

    chassisBody.quaternion.vmult(new CANNON.Vec3(0, 0, -1), forwardVec);
    const signedForwardSpeed = forwardVec.dot(chassisBody.velocity);
    const absSpeed = Math.abs(signedForwardSpeed);
    const kmh = Math.round(absSpeed * 3.6);

    // Smooth, weighted, progressive steering (super easy to control!)
    const maxSteer = kmh > 32 ? 0.25 : 0.38;
    const targetSteer = ((ctrl.left ? 1 : 0) - (ctrl.right ? 1 : 0)) * maxSteer;
    currentSteerRef.current += (targetSteer - currentSteerRef.current) * Math.min(1, dt * 6.0);
    vehicle.setSteeringValue(currentSteerRef.current, 0);
    vehicle.setSteeringValue(currentSteerRef.current, 1);

    // Controlled 50 km/h normal max speed (13.9 m/s), 65 km/h on Boost/Pad (18.0 m/s)
    const isBoost = ctrl.boost || padBoostActive;
    const maxEngine = isBoost ? 860 : 520;
    const speedLimit = isBoost ? 18.0 : 13.9;
    let brakeForce = 0;
    let engineForce = 0;
    let nextGear: "D" | "R" | "N" | "BRK" = "N";
    let brakingVisual = false;

    if (ctrl.brake) {
      brakingVisual = true;
      nextGear = "BRK";
      vehicle.setBrake(18, 0);
      vehicle.setBrake(18, 1);
      vehicle.setBrake(28, 2);
      vehicle.setBrake(28, 3);
      vehicle.wheelInfos[2].frictionSlip = 1.7;
      vehicle.wheelInfos[3].frictionSlip = 1.7;
      for (let i = 0; i < 4; i++) vehicle.applyEngineForce(0, i);
    } else {
      vehicle.wheelInfos[2].frictionSlip = 3.6;
      vehicle.wheelInfos[3].frictionSlip = 3.6;

      if (ctrl.forward || padBoostActive) {
        if (signedForwardSpeed < -0.8) {
          brakeForce = 22;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < speedLimit ? maxEngine : 0;
          nextGear = "D";
        }
      } else if (ctrl.backward) {
        if (signedForwardSpeed > 0.8) {
          brakeForce = 22;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < 8.5 ? -440 : 0;
          nextGear = "R";
        }
      } else {
        brakeForce = 2.0;
        nextGear = absSpeed < 0.4 ? "N" : signedForwardSpeed > 0 ? "D" : "R";
      }

      for (let i = 0; i < 4; i++) {
        vehicle.applyEngineForce(engineForce, i);
        vehicle.setBrake(brakeForce, i);
      }
    }

    if ((isBoost && (ctrl.forward || padBoostActive)) !== isBoosting) {
      setIsBoosting(isBoost && (ctrl.forward || padBoostActive));
    }
    if (brakingVisual !== isBraking) setIsBraking(brakingVisual);
    if (nextGear !== lastGearRef.current) {
      lastGearRef.current = nextGear;
      onGearChange(nextGear);
    }

    world.step(1 / 60, dt, 4);

    if (chassisGroupRef.current) {
      chassisGroupRef.current.position.set(
        chassisBody.position.x,
        chassisBody.position.y,
        chassisBody.position.z
      );
      chassisGroupRef.current.quaternion.set(
        chassisBody.quaternion.x,
        chassisBody.quaternion.y,
        chassisBody.quaternion.z,
        chassisBody.quaternion.w
      );
    }

    for (let i = 0; i < 4; i++) {
      vehicle.updateWheelTransform(i);
      const t = vehicle.wheelInfos[i].worldTransform;
      const wheelGroup = wheelRefs.current[i];
      if (wheelGroup) {
        wheelGroup.position.set(t.position.x, t.position.y, t.position.z);
        wheelGroup.quaternion.set(t.quaternion.x, t.quaternion.y, t.quaternion.z, t.quaternion.w);
      }
    }

    let smashedCount = 0;
    let pinsDownCount = 0;
    for (const prop of DYNAMIC_PROPS) {
      const body = propBodies[prop.id];
      const mesh = propMeshRefs.current[prop.id];
      if (body && mesh) {
        mesh.position.set(body.position.x, body.position.y, body.position.z);
        mesh.quaternion.set(
          body.quaternion.x,
          body.quaternion.y,
          body.quaternion.z,
          body.quaternion.w
        );
        const moved = Math.hypot(
          body.position.x - prop.position[0],
          body.position.z - prop.position[2]
        );
        if (prop.type === "crate" || prop.type === "letter" || prop.type === "pin") {
          if (moved > 0.8 || body.position.y < prop.position[1] - 0.35) {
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
      lastPinsRef.current = pinsDownCount;
      onPinsDownChange(pinsDownCount);
      if (pinsDownCount === 10 && soundEnabledRef.current) {
        playSynthSound(880, 0.3, "triangle", 0.1);
      }
    }

    for (const orb of COLLECTIBLE_ORBS) {
      if (collectedOrbs.has(orb.id)) continue;
      const mesh = orbMeshRefs.current[orb.id];
      if (mesh) {
        mesh.rotation.y += dt * 2.4;
        mesh.position.y = orb.position[1] + Math.sin(state.clock.elapsedTime * 3 + orb.position[0]) * 0.25;
      }
      const dx = chassisBody.position.x - orb.position[0];
      const dz = chassisBody.position.z - orb.position[2];
      if (Math.hypot(dx, dz) < 2.8) {
        onCollectOrb(orb.id);
      }
    }

    if (dustMeshRef.current) {
      const sliding = vehicle.sliding || isBoost || (ctrl.brake && absSpeed > 3);
      if ((absSpeed > 4 || sliding) && Math.random() < (sliding ? 0.9 : 0.35)) {
        const p = dustPool[dustIndexRef.current % dustPool.length];
        dustIndexRef.current++;
        p.pos.set(
          chassisBody.position.x - forwardVec.x * 1.4 + (Math.random() - 0.5) * 1.1,
          Math.max(0.2, chassisBody.position.y - 0.35),
          chassisBody.position.z - forwardVec.z * 1.4 + (Math.random() - 0.5) * 1.1
        );
        p.vel.set((Math.random() - 0.5) * 1.5, 1.1 + Math.random(), (Math.random() - 0.5) * 1.5);
        p.life = 1.0;
      }

      for (let i = 0; i < dustPool.length; i++) {
        const p = dustPool[i];
        if (p.life > 0) {
          p.life -= dt * 2.4;
          p.pos.addScaledVector(p.vel, dt);
          const s = Math.max(0.01, p.life * (isBoost ? 0.38 : 0.25));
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

    // 3 Switchable Camera Angles!
    if (cameraMode === "iso") {
      cameraTargetPos.set(chassisBody.position.x + 15, chassisBody.position.y + 15, chassisBody.position.z + 15);
      camera.position.lerp(cameraTargetPos, 0.08);
      cameraLookAt.set(chassisBody.position.x, chassisBody.position.y + 0.5, chassisBody.position.z);
    } else if (cameraMode === "action") {
      cameraTargetPos.set(
        chassisBody.position.x - forwardVec.x * 7.2,
        chassisBody.position.y + 3.4,
        chassisBody.position.z - forwardVec.z * 7.2
      );
      camera.position.lerp(cameraTargetPos, 0.14);
      cameraLookAt.set(
        chassisBody.position.x + forwardVec.x * 6.0,
        chassisBody.position.y + 0.8,
        chassisBody.position.z + forwardVec.z * 6.0
      );
    } else {
      const camDist = 10.8 + Math.min(2.5, absSpeed * 0.12);
      cameraTargetPos.set(
        chassisBody.position.x - forwardVec.x * camDist + 2.6,
        chassisBody.position.y + 6.0,
        chassisBody.position.z - forwardVec.z * camDist + 2.6
      );
      camera.position.lerp(cameraTargetPos, 0.09);
      cameraLookAt.set(
        chassisBody.position.x + forwardVec.x * 3.5,
        chassisBody.position.y + 0.7,
        chassisBody.position.z + forwardVec.z * 3.5
      );
    }
    camera.lookAt(cameraLookAt);

    if (kmh !== lastSpeedRef.current) {
      lastSpeedRef.current = kmh;
      onSpeedChange(kmh);
    }

    if (state.clock.elapsedTime - lastMiniMapUpdateRef.current > 0.1) {
      lastMiniMapUpdateRef.current = state.clock.elapsedTime;
      onPositionChange([chassisBody.position.x, chassisBody.position.z]);
    }

    let activeZone: WorldZone | null = null;
    for (const z of WORLD_ZONES) {
      const tx = z.position[0] + z.triggerOffset[0];
      const tz = z.position[2] + z.triggerOffset[2];
      if (Math.hypot(chassisBody.position.x - tx, chassisBody.position.z - tz) < 7.0) {
        activeZone = z;
        break;
      }
    }
    const nextId = activeZone?.id ?? null;
    if (nextId !== lastZoneIdRef.current) {
      lastZoneIdRef.current = nextId;
      onZoneChange(activeZone);
    }

    let act: "computerLab" | "bonfire" | "house" | null = null;
    for (const [key, cfg] of Object.entries(ACTIVITY_TRIGGERS) as [
      "computerLab" | "bonfire" | "house",
      { pos: [number, number, number]; radius: number }
    ][]) {
      if (Math.hypot(chassisBody.position.x - cfg.pos[0], chassisBody.position.z - cfg.pos[2]) < cfg.radius) {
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
    if (cp && Math.hypot(chassisBody.position.x - cp.pos[0], chassisBody.position.z - cp.pos[2]) < 6.5) {
      onCheckpointHit(cp.id);
    }
  });

  return (
    <>
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} color={isNight ? "#1e3a8a" : "#fff7ed"} scale={[50, 14, 1]} position={[0, 24, -20]} rotation={[Math.PI / 4, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color="#38bdf8" scale={[30, 10, 1]} position={[-30, 10, 15]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer form="rect" intensity={1.4} color={isNight ? "#6366f1" : "#fed7aa"} scale={[30, 10, 1]} position={[30, 8, 15]} rotation={[0, -Math.PI / 2, 0]} />
      </Environment>

      {isNight ? (
        <>
          <color attach="background" args={["#030712"]} />
          <fog attach="fog" args={["#030712", 55, 190]} />
          <Stars radius={160} depth={60} count={2500} factor={4} fade />
          <hemisphereLight args={["#38bdf8", "#0f172a", 0.35]} />
          <directionalLight position={[60, 75, -45]} intensity={0.5} color="#93c5fd" castShadow />
        </>
      ) : (
        <>
          <Sky sunPosition={[70, 22, -55]} turbidity={4} rayleigh={1.1} mieCoefficient={0.004} mieDirectionalG={0.82} />
          <fog attach="fog" args={["#e6c8a8", 95, 255]} />
          <hemisphereLight args={["#fef3c7", "#856a4e", 0.95]} />
          <directionalLight
            position={[75, 85, -55]}
            intensity={2.0}
            color="#fff7ed"
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-120}
            shadow-camera-right={120}
            shadow-camera-top={120}
            shadow-camera-bottom={-120}
          />
        </>
      )}

      {/* Bruno-Style Warm Sun-Baked Terrain with Tactile BumpMap */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[360, 360]} />
        <meshStandardMaterial
          map={terrainTex}
          bumpMap={terrainTex}
          bumpScale={0.06}
          roughness={0.94}
        />
      </mesh>

      {/* Main Cross Roads with BumpMap */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow>
        <planeGeometry args={[10.5, 184]} />
        <meshStandardMaterial map={asphaltTex} bumpMap={asphaltTex} bumpScale={0.03} roughness={0.86} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[184, 10.5]} />
        <meshStandardMaterial map={asphaltCrossTex} bumpMap={asphaltCrossTex} bumpScale={0.03} roughness={0.86} />
      </mesh>

      {/* Dedicated FIA Race Track Circuit */}
      <RaceTrack isNight={isNight} />

      {/* Tiled Central Plaza Roundabout */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial map={plazaTex} bumpMap={plazaTex} bumpScale={0.03} roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[6.2, 6.7, 48]} />
        <meshBasicMaterial color="#0ea5e9" transparent opacity={0.65} />
      </mesh>

      {/* Solid Central Roundabout Monument */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.8, 3.0, 1.0, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 2.0, 0]} castShadow>
          <octahedronGeometry args={[1.2, 0]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.45} metalness={0.7} roughness={0.2} />
        </mesh>
        <Html position={[0, 3.9, 0]} center distanceFactor={28}>
          <div className="pointer-events-none px-4 py-1.5 rounded-full bg-slate-950/90 border border-cyan-400/50 text-[11px] font-mono font-bold tracking-widest text-cyan-300 whitespace-nowrap shadow-xl">
            GAURAV // 300m WORLD
          </div>
        </Html>
      </group>

      {/* Dashed Road Centerlines */}
      {[-72, -56, -44, -22, 22, 44, 56, 72].map((z) => (
        <mesh key={`rz-${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, z]}>
          <planeGeometry args={[0.3, 4.5]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}
      {[-72, -56, -44, -22, 22, 44, 56, 72].map((x) => (
        <mesh key={`rx-${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.018, 0]}>
          <planeGeometry args={[4.5, 0.3]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}

      {/* Concrete Arena Guardrails */}
      {[
        { pos: [0, 0.75, -WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.5, 1.6] as [number, number, number] },
        { pos: [0, 0.75, WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.5, 1.6] as [number, number, number] },
        { pos: [-WORLD_HALF, 0.75, 0] as [number, number, number], args: [1.6, 1.5, WORLD_HALF * 2] as [number, number, number] },
        { pos: [WORLD_HALF, 0.75, 0] as [number, number, number], args: [1.6, 1.5, WORLD_HALF * 2] as [number, number, number] },
      ].map((wall, i) => (
        <mesh key={i} position={wall.pos} receiveShadow castShadow>
          <boxGeometry args={wall.args} />
          <meshStandardMaterial color="#475569" metalness={0.3} roughness={0.7} />
        </mesh>
      ))}

      {/* Flush-Entry Stunt Jump Ramps */}
      {RAMPS.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={r.rot} castShadow receiveShadow>
          <boxGeometry args={r.size} />
          <meshStandardMaterial color="#334155" emissive={r.color} emissiveIntensity={0.28} metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {/* Boulders & Street Lamps */}
      {BOULDERS.map((rock, i) => (
        <mesh
          key={`rock-${i}`}
          position={[rock.pos[0], rock.radius * 0.55, rock.pos[1]]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[rock.radius, 0]} />
          <meshStandardMaterial color="#64748b" roughness={0.9} metalness={0.1} />
        </mesh>
      ))}
      {STREET_LAMPS.map((pos, i) => (
        <StreetLamp key={i} position={pos} isNight={isNight} />
      ))}

      {/* Collectible Data Orbs */}
      {COLLECTIBLE_ORBS.map((orb) =>
        collectedOrbs.has(orb.id) ? null : (
          <mesh
            key={orb.id}
            ref={(el) => {
              orbMeshRefs.current[orb.id] = el;
            }}
            position={orb.position}
          >
            <octahedronGeometry args={[0.7, 0]} />
            <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.85} metalness={0.5} />
          </mesh>
        )
      )}

      {/* 4 Architectural Campus Buildings, Open-World Scenery, Grass, Trees & Activities */}
      <ZoneBuildings isNight={isNight} />
      <WorldScenery isNight={isNight} />
      <WorldActivities
        isNight={isNight}
        raceActive={raceActive}
        currentCheckpoint={currentCheckpoint}
      />

      {/* Knockable Textured Crates, Bowling Pins, Letter Blocks & Cones */}
      {DYNAMIC_PROPS.map((p) => (
        <mesh
          key={p.id}
          ref={(el) => {
            propMeshRefs.current[p.id] = el;
          }}
          position={p.position}
          castShadow
          receiveShadow
        >
          {p.type === "crate" ? (
            <>
              <boxGeometry args={[1.1, 1.1, 1.1]} />
              <meshStandardMaterial
                map={crateTextures[p.color as keyof typeof crateTextures] || crateTextures["#22d3ee"]}
                roughness={0.5}
                metalness={0.2}
              />
            </>
          ) : p.type === "letter" ? (
            <>
              <boxGeometry args={[1.4, 1.4, 1.4]} />
              <meshStandardMaterial map={letterTextures[p.id]} roughness={0.4} metalness={0.2} />
            </>
          ) : p.type === "pin" ? (
            <>
              <cylinderGeometry args={[0.18, 0.25, 1.3, 12]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.1} />
            </>
          ) : (
            <>
              <cylinderGeometry args={[0.16, 0.42, 0.9, 12]} />
              <meshStandardMaterial color={p.color} roughness={0.45} metalness={0.1} />
            </>
          )}
        </mesh>
      ))}

      {/* Pooled Tire Dust / Skid Particles */}
      <instancedMesh ref={dustMeshRef} args={[undefined, undefined, 28]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={isNight ? "#38bdf8" : "#f5e6d3"} transparent opacity={0.45} />
      </instancedMesh>

      {/* GLB Sports Car Chassis + 4 RaycastVehicle Suspension Wheels */}
      <SportsCarChassis
        ref={chassisGroupRef}
        isBraking={isBraking}
        isBoosting={isBoosting}
        isNight={isNight}
        paintHex={paintHex}
      />
      <WheelMesh
        side="left"
        ref={(el) => {
          wheelRefs.current[0] = el;
        }}
      />
      <WheelMesh
        side="right"
        ref={(el) => {
          wheelRefs.current[1] = el;
        }}
      />
      <WheelMesh
        side="left"
        ref={(el) => {
          wheelRefs.current[2] = el;
        }}
      />
      <WheelMesh
        side="right"
        ref={(el) => {
          wheelRefs.current[3] = el;
        }}
      />
    </>
  );
}

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  { name: "Gaurav (Dev Best)", scoreLabel: "24.8s", numericValue: 24800 },
  { name: "CertiOwn Bot", scoreLabel: "29.4s", numericValue: 29400 },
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

  const [activeZone, setActiveZone] = useState<WorldZone | null>(null);
  const [activeActivity, setActiveActivity] = useState<"computerLab" | "bonfire" | "house" | null>(null);
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [discoveredZones, setDiscoveredZones] = useState<Set<string>>(() => new Set());
  const [collectedOrbs, setCollectedOrbs] = useState<Set<string>>(() => new Set());
  const [blocksSmashed, setBlocksSmashed] = useState(0);
  const [pinsDown, setPinsDown] = useState(0);
  const [bestWpm, setBestWpm] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [gear, setGear] = useState<"D" | "R" | "N" | "BRK">("N");
  const [roverPos, setRoverPos] = useState<[number, number]>([0, 14]);
  const [resetSignal, setResetSignal] = useState(0);
  const [resetBlocksSignal, setResetBlocksSignal] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<[number, number, number] | null>(null);
  const [isNight, setIsNight] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [carColor, setCarColor] = useState<string>(CAR_COLORS[1].hex);
  const [cameraMode, setCameraMode] = useState<CameraMode>("chase");

  // Race Timer & Leaderboard State
  const [raceActive, setRaceActive] = useState(false);
  const [currentCheckpoint, setCurrentCheckpoint] = useState(1);
  const [raceStartMs, setRaceStartMs] = useState<number | null>(null);
  const [raceElapsedMs, setRaceElapsedMs] = useState(0);
  const [finishedLapMs, setFinishedLapMs] = useState<number | null>(null);
  const [driverName, setDriverName] = useState("Guest Driver");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => {
    if (typeof window === "undefined") return DEFAULT_LEADERBOARD;
    try {
      const saved = localStorage.getItem("gaurav-3d-race-lb");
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

  const handleZoneChange = (zone: WorldZone | null) => {
    setActiveZone(zone);
    if (zone) {
      setDiscoveredZones((prev) => {
        if (prev.has(zone.id)) return prev;
        if (soundEnabled) playSynthSound(520, 0.16);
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
      if (soundEnabled) playSynthSound(640, 0.15);
    }
  };

  const handleCheckpointHit = (cpId: number) => {
    if (!raceActive && cpId === 1) {
      setRaceActive(true);
      setCurrentCheckpoint(2);
      setRaceStartMs(performance.now());
      setRaceElapsedMs(0);
      setFinishedLapMs(null);
      if (soundEnabled) playSynthSound(680, 0.18);
      return;
    }
    if (raceActive && cpId === currentCheckpoint) {
      if (cpId < RACE_CHECKPOINTS.length) {
        setCurrentCheckpoint(cpId + 1);
        if (soundEnabled) playSynthSound(520 + cpId * 45, 0.12);
      } else {
        const finalMs = raceStartMs ? performance.now() - raceStartMs : raceElapsedMs;
        setRaceActive(false);
        setCurrentCheckpoint(1);
        setFinishedLapMs(finalMs);
        setLeaderboardOpen(true);
        if (soundEnabled) playSynthSound(880, 0.25);
      }
    }
  };

  const startCircuitRace = () => {
    setTeleportTarget([0, 1.4, -52]);
    setRaceActive(true);
    setCurrentCheckpoint(1);
    setRaceStartMs(performance.now());
    setRaceElapsedMs(0);
    setFinishedLapMs(null);
    if (soundEnabled) playSynthSound(680, 0.18);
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
      localStorage.setItem("gaurav-3d-race-lb", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleCollectOrb = (id: string) => {
    setCollectedOrbs((prev) => {
      if (prev.has(id)) return prev;
      if (soundEnabled) playSynthSound(760, 0.14);
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const cycleCamera = () => {
    setCameraMode((m) => (m === "chase" ? "iso" : m === "iso" ? "action" : "chase"));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (labModalOpen || leaderboardOpen) return;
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
  }, [labModalOpen, leaderboardOpen]);

  const setControl = (key: keyof ControlState, value: boolean) => {
    controlsRef.current[key] = value;
  };

  const toMiniMapPct = (val: number) => Math.max(5, Math.min(95, ((val + WORLD_HALF) / (WORLD_HALF * 2)) * 100));
  const allSynced = discoveredZones.size === WORLD_ZONES.length && collectedOrbs.size === COLLECTIBLE_ORBS.length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b14] select-none">
      <Canvas
        shadows="soft"
        dpr={[1, 1.75]}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
        camera={{ position: [12, 9, 26], fov: 48 }}
      >
        <Suspense fallback={null}>
          <PhysicsScene
            controlsRef={controlsRef}
            teleportTarget={teleportTarget}
            onTeleportHandled={() => setTeleportTarget(null)}
            resetSignal={resetSignal}
            resetBlocksSignal={resetBlocksSignal}
            onZoneChange={handleZoneChange}
            onActivityChange={handleActivityChange}
            onSpeedChange={setSpeed}
            onGearChange={setGear}
            onPositionChange={setRoverPos}
            onBlocksSmashedChange={setBlocksSmashed}
            onPinsDownChange={setPinsDown}
            collectedOrbs={collectedOrbs}
            onCollectOrb={handleCollectOrb}
            raceActive={raceActive}
            currentCheckpoint={currentCheckpoint}
            onCheckpointHit={handleCheckpointHit}
            isNight={isNight}
            soundEnabled={soundEnabled}
            paintHex={carColor}
            cameraMode={cameraMode}
          />
        </Suspense>
      </Canvas>

      {/* Top Bar HUD */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-4 md:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-950/85 border border-slate-700/80 text-xs font-mono font-bold uppercase tracking-widest text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-colors backdrop-blur-md"
          >
            <ArrowLeft size={14} /> Classic
          </Link>
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-cyan-400 backdrop-blur-md">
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
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-amber-400 backdrop-blur-md">
            <Trophy size={13} />
            <span>
              ORBS {collectedOrbs.size}/{COLLECTIBLE_ORBS.length} • PINS {pinsDown}/10
              {pinsDown === 10 ? " STRIKE!" : ""}
              {allSynced ? " • 100%!" : ""}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setResetBlocksSignal((n) => n + 1)}
            title="Reset Pins & Blocks"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-orange-300 hover:border-orange-400 backdrop-blur-md"
          >
            <Box size={13} />
            <span>SMASH {blocksSmashed}/{TOTAL_SMASHABLE}</span>
          </button>
        </div>

        {/* Mini-Games, Zones, Car Paint & Camera/Atmosphere Toggles */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={startCircuitRace}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border backdrop-blur-md transition-all ${
              raceActive
                ? "bg-emerald-500/25 border-emerald-400 text-emerald-300 animate-pulse"
                : "bg-slate-950/85 border-amber-500/60 text-amber-300 hover:bg-amber-500/20"
            }`}
          >
            <Flag size={12} />
            {raceActive
              ? `CP ${currentCheckpoint}/8 • ${(raceElapsedMs / 1000).toFixed(1)}s`
              : "Start Race"}
          </button>

          <button
            type="button"
            onClick={() => setLabModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border border-cyan-500/60 bg-slate-950/85 text-cyan-300 hover:bg-cyan-500/20 backdrop-blur-md"
          >
            <Terminal size={12} /> Coding Lab
          </button>

          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border border-slate-700 bg-slate-950/85 text-slate-200 hover:border-amber-400 backdrop-blur-md"
          >
            <Trophy size={12} className="text-amber-400" /> Ranks
          </button>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 backdrop-blur-md">
            {CAR_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCarColor(c.hex)}
                title={c.label}
                aria-label={`Paint car ${c.label}`}
                className={`w-3.5 h-3.5 rounded-full border transition-transform ${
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
              onClick={() => setTeleportTarget(z.spawnOffset)}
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
            onClick={cycleCamera}
            title={`Camera Mode: ${cameraMode.toUpperCase()} (C)`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 text-[10px] font-mono text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors backdrop-blur-md uppercase"
          >
            <Camera size={12} /> {cameraMode}
          </button>
          <button
            type="button"
            onClick={() => setIsNight((v) => !v)}
            title={isNight ? "Switch to Warm Day" : "Switch to Cyber Night"}
            className="p-2 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-amber-300 hover:border-amber-400 transition-colors backdrop-blur-md"
          >
            {isNight ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? "Mute Synth SFX" : "Unmute Synth SFX"}
            className="p-2 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors backdrop-blur-md"
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            title="Reset Car (R)"
            className="p-2 rounded-full bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors backdrop-blur-md"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Live Mini-Map Radar */}
      <div className="hidden md:block fixed bottom-6 right-6 z-20 w-40 h-40 rounded-2xl bg-slate-950/85 border border-slate-700/80 backdrop-blur-md p-2 shadow-2xl">
        <div className="relative w-full h-full rounded-xl bg-slate-900/80 border border-slate-800 overflow-hidden">
          <div className="absolute left-1/2 top-0 bottom-0 w-1 -translate-x-1/2 bg-slate-800" />
          <div className="absolute top-1/2 left-0 right-0 h-1 -translate-y-1/2 bg-slate-800" />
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
            onClick={() => setTeleportTarget([68, 1.5, -68])}
            title="Computer Lab (Typing & Coding)"
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-cyan-400"
            style={{ left: `${toMiniMapPct(82)}%`, top: `${toMiniMapPct(-82)}%` }}
          />
          <button
            type="button"
            onClick={() => setTeleportTarget([-68, 1.5, -68])}
            title="Lakeside Bonfire Camp"
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-400"
            style={{ left: `${toMiniMapPct(-78)}%`, top: `${toMiniMapPct(-78)}%` }}
          />
          <button
            type="button"
            onClick={() => setTeleportTarget([-68, 1.5, 68])}
            title="Chill House"
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-amber-400"
            style={{ left: `${toMiniMapPct(-82)}%`, top: `${toMiniMapPct(82)}%` }}
          />
          {WORLD_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setTeleportTarget(z.spawnOffset)}
              title={`Drive to ${z.id}`}
              className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-white/70 hover:scale-125 transition-transform"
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

      {/* Active Zone Card */}
      {activeZone && !labModalOpen && (
        <div className="fixed bottom-24 md:bottom-6 left-4 right-4 md:left-6 md:right-auto md:w-[420px] z-20 p-5 rounded-2xl bg-slate-950/92 border border-cyan-500/40 backdrop-blur-xl shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-mono font-black uppercase tracking-[0.25em] text-cyan-400">
              {activeZone.label}
            </span>
            <Compass size={14} className="text-cyan-400" />
          </div>
          <h2 className="text-xl font-bold font-mono text-white uppercase">{activeZone.title}</h2>
          <p className="text-xs font-mono text-slate-400 mt-1 mb-4">{activeZone.subtitle}</p>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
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

      {/* Bonfire / House Overlay Card */}
      {!activeZone && (activeActivity === "bonfire" || activeActivity === "house") && !labModalOpen && (
        <CampfireOrHouseCard
          mode={activeActivity}
          isNight={isNight}
          onToggleNight={() => setIsNight((v) => !v)}
        />
      )}

      {/* Computer Lab Mini-Game Modal */}
      {labModalOpen && (
        <ComputerLabModal
          onClose={() => setLabModalOpen(false)}
          bestWpm={bestWpm}
          onNewBestWpm={(wpm) => setBestWpm(wpm)}
        />
      )}

      {/* Race Leaderboard Modal */}
      {leaderboardOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 font-mono">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-black uppercase tracking-widest">
                <Trophy size={16} /> Ring Road Time Trial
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
                <span>Typing Record: <strong className="text-cyan-300">{bestWpm} WPM</strong></span>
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

      {/* Desktop Controls Hint */}
      {!activeZone && !activeActivity && (
        <div className="hidden md:flex fixed bottom-6 left-6 z-20 items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-slate-300 backdrop-blur-md">
          <span>Drive: <strong className="text-cyan-400">WASD / Arrows</strong></span>
          <span>•</span>
          <span>Brake: <strong className="text-rose-400">Space</strong></span>
          <span>•</span>
          <span>Cam: <strong className="text-cyan-400">C</strong></span>
          <span>•</span>
          <span>Reset: <strong className="text-cyan-400">R</strong></span>
          <span>•</span>
          <span>Max 50 km/h (65 Boost)</span>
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
