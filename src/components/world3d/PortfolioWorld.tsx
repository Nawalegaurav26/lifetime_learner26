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
} from "lucide-react";
import { WORLD_ZONES, type WorldZone } from "./worldData";
import {
  createAsphaltTexture,
  createCrateTexture,
  createGrassGroundTexture,
  createPlazaTileTexture,
} from "./proceduralTextures";
import { SportsCarChassis, WheelMesh } from "./SportsCarModel";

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
  type: "crate" | "cone";
  position: [number, number, number];
  color: string;
}

const WORLD_HALF = 80;

const COLLECTIBLE_ORBS: { id: string; position: [number, number, number] }[] = [
  { id: "orb-1", position: [0, 1.3, -23] },    // Above north ramp landing
  { id: "orb-2", position: [25, 1.3, 0] },     // East ramp landing
  { id: "orb-3", position: [-25, 1.3, 0] },    // West ramp landing
  { id: "orb-4", position: [0, 1.3, 28] },     // South avenue
  { id: "orb-5", position: [28, 1.3, -28] },   // NE Bowling Plaza
  { id: "orb-6", position: [-28, 1.3, -28] },  // NW Plaza
  { id: "orb-7", position: [28, 1.3, 28] },    // SE Plaza
  { id: "orb-8", position: [-28, 1.3, 28] },   // SW Plaza
];

const DYNAMIC_PROPS: DynamicPropSpec[] = [
  // Stacks near avenues
  { id: "c1", type: "crate", position: [10, 0.65, -14], color: "#22d3ee" },
  { id: "c2", type: "crate", position: [11.2, 0.65, -14], color: "#6366f1" },
  { id: "c3", type: "crate", position: [10.6, 1.85, -14], color: "#22d3ee" },
  { id: "c4", type: "crate", position: [-10, 0.65, 14], color: "#f43f5e" },
  { id: "c5", type: "crate", position: [-11.2, 0.65, 14], color: "#22d3ee" },
  { id: "c6", type: "crate", position: [-10.6, 1.85, 14], color: "#f43f5e" },
  // NE Crate Pyramid Challenge [28, 0, -28]
  { id: "p1", type: "crate", position: [26.8, 0.65, -28], color: "#f59e0b" },
  { id: "p2", type: "crate", position: [28.0, 0.65, -28], color: "#f59e0b" },
  { id: "p3", type: "crate", position: [29.2, 0.65, -28], color: "#f59e0b" },
  { id: "p4", type: "crate", position: [27.4, 1.85, -28], color: "#22d3ee" },
  { id: "p5", type: "crate", position: [28.6, 1.85, -28], color: "#22d3ee" },
  { id: "p6", type: "crate", position: [28.0, 3.05, -28], color: "#f43f5e" },
  // Traffic cones along avenues
  { id: "k1", type: "cone", position: [-4.3, 0.5, -16], color: "#f97316" },
  { id: "k2", type: "cone", position: [4.3, 0.5, -16], color: "#f97316" },
  { id: "k3", type: "cone", position: [-4.3, 0.5, -32], color: "#f97316" },
  { id: "k4", type: "cone", position: [4.3, 0.5, -32], color: "#f97316" },
  { id: "k5", type: "cone", position: [16, 0.5, -4.3], color: "#f97316" },
  { id: "k6", type: "cone", position: [16, 0.5, 4.3], color: "#f97316" },
  { id: "k7", type: "cone", position: [34, 0.5, -4.3], color: "#f97316" },
  { id: "k8", type: "cone", position: [34, 0.5, 4.3], color: "#f97316" },
  { id: "k9", type: "cone", position: [-16, 0.5, -4.3], color: "#f97316" },
  { id: "k10", type: "cone", position: [-16, 0.5, 4.3], color: "#f97316" },
  { id: "k11", type: "cone", position: [-4.3, 0.5, 22], color: "#f97316" },
  { id: "k12", type: "cone", position: [4.3, 0.5, 22], color: "#f97316" },
];

const TREES: { pos: [number, number]; scale: number }[] = [
  { pos: [-16, -16], scale: 1.1 },
  { pos: [16, -16], scale: 1.0 },
  { pos: [-16, 16], scale: 1.0 },
  { pos: [16, 16], scale: 1.15 },
  { pos: [-24, -32], scale: 1.2 },
  { pos: [24, -34], scale: 1.0 },
  { pos: [-24, 32], scale: 1.1 },
  { pos: [24, 32], scale: 1.2 },
  { pos: [-38, -18], scale: 1.05 },
  { pos: [38, -18], scale: 1.15 },
  { pos: [-38, 18], scale: 1.1 },
  { pos: [38, 18], scale: 1.0 },
  { pos: [-58, -24], scale: 1.25 },
  { pos: [58, -24], scale: 1.15 },
  { pos: [-58, 24], scale: 1.2 },
  { pos: [58, 24], scale: 1.25 },
  { pos: [-18, -58], scale: 1.15 },
  { pos: [18, -58], scale: 1.1 },
  { pos: [-18, 58], scale: 1.2 },
  { pos: [18, 58], scale: 1.05 },
];

const BOULDERS: { pos: [number, number]; radius: number }[] = [
  { pos: [-14, -24], radius: 1.2 },
  { pos: [14, 24], radius: 1.1 },
  { pos: [-42, -38], radius: 1.5 },
  { pos: [42, 38], radius: 1.4 },
  { pos: [-46, 42], radius: 1.3 },
  { pos: [46, -42], radius: 1.4 },
];

const STREET_LAMPS: [number, number][] = [
  [-5.6, -14], [5.6, -34],
  [-5.6, 14], [5.6, 34],
  [14, -5.6], [34, 5.6],
  [-14, 5.6], [-34, -5.6],
];

const RAMPS: {
  pos: [number, number, number];
  rot: [number, number, number];
  size: [number, number, number];
  color: string;
}[] = [
  { pos: [0, 0.55, -20], rot: [-0.2, 0, 0], size: [5.4, 0.4, 7.5], color: "#22d3ee" },
  { pos: [21, 0.55, 0], rot: [0, 0, 0.2], size: [7.5, 0.4, 5.4], color: "#6366f1" },
  { pos: [-21, 0.55, 0], rot: [0, 0, -0.2], size: [7.5, 0.4, 5.4], color: "#10b981" },
];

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

function LowPolyTree({ position, scale }: { position: [number, number]; scale: number }) {
  return (
    <group position={[position[0], 0, position[1]]} scale={[scale, scale, scale]}>
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.42, 2.4, 8]} />
        <meshStandardMaterial color="#4a3228" roughness={0.92} />
      </mesh>
      <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.9, 2.8, 8]} />
        <meshStandardMaterial color="#14532d" roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.4, 2.3, 8]} />
        <meshStandardMaterial color="#15803d" roughness={0.82} />
      </mesh>
      <mesh position={[0, 5.5, 0]} castShadow>
        <coneGeometry args={[0.85, 1.6, 8]} />
        <meshStandardMaterial color="#16a34a" roughness={0.8} />
      </mesh>
    </group>
  );
}

function StreetLamp({ position, isNight }: { position: [number, number]; isNight: boolean }) {
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 0.5, 10]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.14, 4.8, 10]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 5.05, 0]}>
        <sphereGeometry args={[0.28, 14, 14]} />
        <meshBasicMaterial color={isNight ? "#fef08a" : "#cbd5e1"} />
      </mesh>
      {isNight && (
        <pointLight position={[0, 4.8, 0]} intensity={14} distance={20} color="#fde047" />
      )}
    </group>
  );
}

function PhysicsScene({
  controlsRef,
  teleportTarget,
  onTeleportHandled,
  resetSignal,
  onZoneChange,
  onSpeedChange,
  onGearChange,
  onPositionChange,
  collectedOrbs,
  onCollectOrb,
  isNight,
  soundEnabled,
}: {
  controlsRef: React.MutableRefObject<ControlState>;
  teleportTarget: [number, number, number] | null;
  onTeleportHandled: () => void;
  resetSignal: number;
  onZoneChange: (zone: WorldZone | null) => void;
  onSpeedChange: (speed: number) => void;
  onGearChange: (gear: "D" | "R" | "N" | "BRK") => void;
  onPositionChange: (pos: [number, number]) => void;
  collectedOrbs: Set<string>;
  onCollectOrb: (id: string) => void;
  isNight: boolean;
  soundEnabled: boolean;
}) {
  const { camera } = useThree();
  const chassisGroupRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);
  const propMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const orbMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const landmarkRefs = useRef<Record<string, THREE.Group | null>>({});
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
  const lastSpeedRef = useRef<number>(-1);
  const lastGearRef = useRef<string>("N");
  const lastMiniMapUpdateRef = useRef<number>(0);
  const currentSteerRef = useRef(0);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [isBoosting, setIsBoosting] = useState(false);
  const [isBraking, setIsBraking] = useState(false);

  // Procedural CanvasTextures
  const asphaltTex = useMemo(() => {
    const t = createAsphaltTexture();
    t.repeat.set(1, 14);
    return t;
  }, []);
  const asphaltCrossTex = useMemo(() => {
    const t = createAsphaltTexture();
    t.repeat.set(14, 1);
    return t;
  }, []);
  const grassTex = useMemo(() => createGrassGroundTexture(isNight), [isNight]);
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

  // Initialize cannon-es world + RaycastVehicle + ALL solid colliders
  const physics = useMemo(() => {
    const world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -16, 0),
    });
    world.broadphase = new CANNON.SAPBroadphase(world);
    world.defaultContactMaterial.friction = 0.35;
    world.defaultContactMaterial.restitution = 0.15;

    const groundMat = new CANNON.Material("ground");
    const wheelMat = new CANNON.Material("wheel");
    const wheelGroundContact = new CANNON.ContactMaterial(wheelMat, groundMat, {
      friction: 0.3,
      restitution: 0.0,
      contactEquationStiffness: 1000,
    });
    world.addContactMaterial(wheelGroundContact);

    // Ground plane
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: groundMat,
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(groundBody);

    // Perimeter guardrails
    const wallSpecs: { pos: [number, number, number]; size: [number, number, number] }[] = [
      { pos: [0, 1.5, -WORLD_HALF], size: [WORLD_HALF, 1.5, 0.8] },
      { pos: [0, 1.5, WORLD_HALF], size: [WORLD_HALF, 1.5, 0.8] },
      { pos: [-WORLD_HALF, 1.5, 0], size: [0.8, 1.5, WORLD_HALF] },
      { pos: [WORLD_HALF, 1.5, 0], size: [0.8, 1.5, WORLD_HALF] },
    ];
    wallSpecs.forEach((w) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(...w.size)),
      });
      b.position.set(...w.pos);
      world.addBody(b);
    });

    // Central Roundabout Monument Pedestal [0, 0, 0] (drive around it!)
    const monumentBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Cylinder(2.6, 2.8, 2.6, 16),
    });
    monumentBody.position.set(0, 1.3, 0);
    world.addBody(monumentBody);

    // Zone Arch Pillars (solid left & right pillars for all 4 zones!)
    WORLD_ZONES.forEach((zone) => {
      [-4.2, 4.2].forEach((offsetX) => {
        const pillarBody = new CANNON.Body({
          type: CANNON.Body.STATIC,
          shape: new CANNON.Box(new CANNON.Vec3(0.35, 3.0, 0.35)),
        });
        pillarBody.position.set(zone.position[0] + offsetX, 3.0, zone.position[2] - 5.5);
        world.addBody(pillarBody);
      });
    });

    // Ramps (solid sloped boxes)
    RAMPS.forEach((r) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(r.size[0] / 2, r.size[1] / 2, r.size[2] / 2)),
      });
      b.position.set(...r.pos);
      b.quaternion.setFromEuler(...r.rot);
      world.addBody(b);
    });

    // Trees (solid trunk colliders)
    TREES.forEach((t) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.45 * t.scale, 0.55 * t.scale, 3.2, 8),
      });
      b.position.set(t.pos[0], 1.6, t.pos[1]);
      world.addBody(b);
    });

    // Street Lamps (solid pole colliders)
    STREET_LAMPS.forEach(([lx, lz]) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.32, 0.38, 4.8, 8),
      });
      b.position.set(lx, 2.4, lz);
      world.addBody(b);
    });

    // Boulders (solid spheres)
    BOULDERS.forEach((rock) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Sphere(rock.radius),
      });
      b.position.set(rock.pos[0], rock.radius * 0.6, rock.pos[1]);
      world.addBody(b);
    });

    // RaycastVehicle Chassis
    const chassisBody = new CANNON.Body({
      mass: 260,
      shape: new CANNON.Box(new CANNON.Vec3(0.95, 0.38, 1.85)),
      position: new CANNON.Vec3(0, 1.2, 13),
      angularDamping: 0.35,
      linearDamping: 0.04,
    });
    chassisBody.allowSleep = false;

    const vehicle = new CANNON.RaycastVehicle({
      chassisBody,
      indexRightAxis: 0,
      indexUpAxis: 1,
      indexForwardAxis: 2,
    });

    const wheelOptions = {
      radius: 0.42,
      directionLocal: new CANNON.Vec3(0, -1, 0),
      suspensionStiffness: 34,
      suspensionRestLength: 0.36,
      frictionSlip: 3.1,
      dampingRelaxation: 2.5,
      dampingCompression: 4.5,
      maxSuspensionForce: 100000,
      rollInfluence: 0.08,
      axleLocal: new CANNON.Vec3(1, 0, 0),
      chassisConnectionPointLocal: new CANNON.Vec3(),
      maxSuspensionTravel: 0.32,
      customSlidingRotationalSpeed: -30,
      useCustomSlidingRotationalSpeed: true,
    };

    // Front Left (0), Front Right (1), Rear Left (2), Rear Right (3)
    const wheelCoords: [number, number, number, boolean][] = [
      [-0.95, 0.0, -1.22, true],
      [0.95, 0.0, -1.22, true],
      [-0.95, 0.0, 1.22, false],
      [0.95, 0.0, 1.22, false],
    ];
    wheelCoords.forEach(([x, y, z, isFront]) => {
      vehicle.addWheel({
        ...wheelOptions,
        isFrontWheel: isFront,
        chassisConnectionPointLocal: new CANNON.Vec3(x, y, z),
      });
    });

    vehicle.addToWorld(world);

    // Subtle impact sound on hard collisions
    let lastHitTime = 0;
    chassisBody.addEventListener("collide", (evt: { contact: CANNON.ContactEquation }) => {
      const impact = Math.abs(evt.contact.getImpactVelocityAlongNormal());
      const now = performance.now();
      if (impact > 4 && now - lastHitTime > 220 && soundEnabledRef.current) {
        lastHitTime = now;
        playSynthSound(95, 0.1, "sine", Math.min(0.12, impact * 0.01));
      }
    });

    // Dynamic knockable props
    const propBodies: Record<string, CANNON.Body> = {};
    DYNAMIC_PROPS.forEach((p) => {
      const shape =
        p.type === "crate"
          ? new CANNON.Box(new CANNON.Vec3(0.55, 0.55, 0.55))
          : new CANNON.Cylinder(0.16, 0.42, 0.9, 10);
      const body = new CANNON.Body({
        mass: p.type === "crate" ? 18 : 6,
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

  // Reset car
  useEffect(() => {
    if (resetSignal === 0) return;
    const { chassisBody } = physics;
    chassisBody.position.set(0, 1.4, 13);
    chassisBody.velocity.set(0, 0, 0);
    chassisBody.angularVelocity.set(0, 0, 0);
    chassisBody.quaternion.set(0, 0, 0, 1);
  }, [resetSignal, physics]);

  // Teleport car when clicking HUD zone pills / mini-map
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

    // Gentle upright recovery if flipped upside down
    const localUp = chassisBody.quaternion.vmult(new CANNON.Vec3(0, 1, 0));
    if (localUp.y < 0.2) {
      chassisBody.position.y += 1.0;
      chassisBody.velocity.set(0, 0, 0);
      chassisBody.angularVelocity.set(0, 0, 0);
      chassisBody.quaternion.setFromEuler(0, 0, 0);
    }

    // Compute signed speed along local -Z (forward)
    chassisBody.quaternion.vmult(new CANNON.Vec3(0, 0, -1), forwardVec);
    const signedForwardSpeed = forwardVec.dot(chassisBody.velocity);
    const absSpeed = Math.abs(signedForwardSpeed);
    const kmh = Math.round(absSpeed * 3.6);

    // Steering with smooth speed-sensitive curve
    const targetSteer = ((ctrl.left ? 1 : 0) - (ctrl.right ? 1 : 0)) * (kmh > 45 ? 0.34 : 0.5);
    currentSteerRef.current += (targetSteer - currentSteerRef.current) * Math.min(1, dt * 10);
    vehicle.setSteeringValue(currentSteerRef.current, 0);
    vehicle.setSteeringValue(currentSteerRef.current, 1);

    // Engine Force & Real Braking / Handbrake
    const maxEngine = ctrl.boost ? 2250 : 1450;
    const speedLimit = ctrl.boost ? 29 : 21; // m/s (~104 km/h boost, ~75 km/h normal)
    let brakeForce = 0;
    let engineForce = 0;
    let nextGear: "D" | "R" | "N" | "BRK" = "N";
    let brakingVisual = false;

    if (ctrl.brake) {
      // Handbrake (Spacebar): lock rear wheels harder + lower rear grip for powerslides!
      brakingVisual = true;
      nextGear = "BRK";
      vehicle.setBrake(38, 0);
      vehicle.setBrake(38, 1);
      vehicle.setBrake(75, 2);
      vehicle.setBrake(75, 3);
      vehicle.wheelInfos[2].frictionSlip = 1.45;
      vehicle.wheelInfos[3].frictionSlip = 1.45;
      for (let i = 0; i < 4; i++) vehicle.applyEngineForce(0, i);
    } else {
      vehicle.wheelInfos[2].frictionSlip = 3.1;
      vehicle.wheelInfos[3].frictionSlip = 3.1;

      if (ctrl.forward) {
        if (signedForwardSpeed < -1.2) {
          // Braking while rolling backward
          brakeForce = 55;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < speedLimit ? maxEngine : 0;
          nextGear = "D";
        }
      } else if (ctrl.backward) {
        if (signedForwardSpeed > 1.2) {
          // Real service brakes before engaging reverse!
          brakeForce = 68;
          brakingVisual = true;
          nextGear = "BRK";
        } else {
          engineForce = absSpeed < 13 ? -950 : 0;
          nextGear = "R";
        }
      } else {
        // Natural rolling resistance when coasting
        brakeForce = 3.5;
        nextGear = absSpeed < 0.5 ? "N" : signedForwardSpeed > 0 ? "D" : "R";
      }

      for (let i = 0; i < 4; i++) {
        vehicle.applyEngineForce(engineForce, i);
        vehicle.setBrake(brakeForce, i);
      }
    }

    if (ctrl.boost !== isBoosting) setIsBoosting(ctrl.boost && ctrl.forward);
    if (brakingVisual !== isBraking) setIsBraking(brakingVisual);
    if (nextGear !== lastGearRef.current) {
      lastGearRef.current = nextGear;
      onGearChange(nextGear);
    }

    // Step physics
    world.step(1 / 60, dt, 4);

    // Sync Chassis Mesh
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

    // Sync 4 RaycastVehicle Wheels (MUST call updateWheelTransform after step!)
    for (let i = 0; i < 4; i++) {
      vehicle.updateWheelTransform(i);
      const t = vehicle.wheelInfos[i].worldTransform;
      const wheelGroup = wheelRefs.current[i];
      if (wheelGroup) {
        wheelGroup.position.set(t.position.x, t.position.y, t.position.z);
        wheelGroup.quaternion.set(t.quaternion.x, t.quaternion.y, t.quaternion.z, t.quaternion.w);
      }
    }

    // Sync knockable props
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
      }
    }

    // Animate orbs & landmarks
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

    for (const z of WORLD_ZONES) {
      const lm = landmarkRefs.current[z.id];
      if (lm) {
        lm.rotation.y += dt * 0.9;
        lm.position.y = 2.6 + Math.sin(state.clock.elapsedTime * 2 + z.position[0]) * 0.22;
      }
    }

    // Tire dust / skid particles
    if (dustMeshRef.current) {
      const sliding = vehicle.sliding || (ctrl.boost && ctrl.forward) || (ctrl.brake && absSpeed > 3);
      if ((absSpeed > 5 || sliding) && Math.random() < (sliding ? 0.9 : 0.4)) {
        const p = dustPool[dustIndexRef.current % dustPool.length];
        dustIndexRef.current++;
        p.pos.set(
          chassisBody.position.x - forwardVec.x * 1.5 + (Math.random() - 0.5) * 1.3,
          Math.max(0.2, chassisBody.position.y - 0.3),
          chassisBody.position.z - forwardVec.z * 1.5 + (Math.random() - 0.5) * 1.3
        );
        p.vel.set((Math.random() - 0.5) * 1.5, 1.1 + Math.random(), (Math.random() - 0.5) * 1.5);
        p.life = 1.0;
      }

      for (let i = 0; i < dustPool.length; i++) {
        const p = dustPool[i];
        if (p.life > 0) {
          p.life -= dt * 2.4;
          p.pos.addScaledVector(p.vel, dt);
          const s = Math.max(0.01, p.life * (ctrl.boost ? 0.38 : 0.25));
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

    // Smooth Chase Camera
    const camDist = 11.5 + Math.min(3.5, absSpeed * 0.14);
    const camOffsetX = -forwardVec.x * camDist + 3.2;
    const camOffsetZ = -forwardVec.z * camDist + 3.2;
    cameraTargetPos.set(
      chassisBody.position.x + camOffsetX,
      chassisBody.position.y + 6.8,
      chassisBody.position.z + camOffsetZ
    );
    camera.position.lerp(cameraTargetPos, 0.08);
    cameraLookAt.set(
      chassisBody.position.x + forwardVec.x * 3.5,
      chassisBody.position.y + 0.7,
      chassisBody.position.z + forwardVec.z * 3.5
    );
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
      const dx = chassisBody.position.x - z.position[0];
      const dz = chassisBody.position.z - z.position[2];
      if (Math.hypot(dx, dz) < 7.2) {
        activeZone = z;
        break;
      }
    }
    const nextId = activeZone?.id ?? null;
    if (nextId !== lastZoneIdRef.current) {
      lastZoneIdRef.current = nextId;
      onZoneChange(activeZone);
    }
  });

  return (
    <>
      {/* Local GPU HDR Reflections (Zero Network Requests!) */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} color={isNight ? "#1e3a8a" : "#fff7ed"} scale={[40, 10, 1]} position={[0, 20, -20]} rotation={[Math.PI / 4, 0, 0]} />
        <Lightformer form="rect" intensity={1.5} color="#38bdf8" scale={[25, 8, 1]} position={[-25, 8, 15]} rotation={[0, Math.PI / 2, 0]} />
        <Lightformer form="rect" intensity={1.2} color={isNight ? "#6366f1" : "#fed7aa"} scale={[25, 8, 1]} position={[25, 6, 15]} rotation={[0, -Math.PI / 2, 0]} />
      </Environment>

      {isNight ? (
        <>
          <color attach="background" args={["#030712"]} />
          <fog attach="fog" args={["#030712", 45, 135]} />
          <Stars radius={120} depth={50} count={2000} factor={3.5} fade />
          <hemisphereLight args={["#38bdf8", "#0f172a", 0.35]} />
          <directionalLight position={[45, 55, -30]} intensity={0.45} color="#93c5fd" castShadow />
        </>
      ) : (
        <>
          <Sky sunPosition={[60, 16, -40]} turbidity={5} rayleigh={1.4} mieCoefficient={0.005} mieDirectionalG={0.8} />
          <fog attach="fog" args={["#1e293b", 60, 150]} />
          <hemisphereLight args={["#bae6fd", "#334155", 0.85]} />
          <directionalLight
            position={[45, 55, -30]}
            intensity={1.85}
            color="#fff7ed"
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-75}
            shadow-camera-right={75}
            shadow-camera-top={75}
            shadow-camera-bottom={-75}
          />
        </>
      )}

      {/* Textured Park Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={grassTex} roughness={0.95} />
      </mesh>

      {/* Paved Asphalt Cross-Roads + Sidewalks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow>
        <planeGeometry args={[9.4, 112]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.88} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[112, 9.4]} />
        <meshStandardMaterial map={asphaltCrossTex} roughness={0.88} />
      </mesh>

      {/* Tiled Central Plaza Roundabout */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <circleGeometry args={[12.5, 48]} />
        <meshStandardMaterial map={plazaTex} roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[5.8, 6.2, 48]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} />
      </mesh>

      {/* Solid Central Roundabout Monument [0, 0, 0] */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.6, 2.8, 0.9, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow>
          <octahedronGeometry args={[1.1, 0]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.45} metalness={0.7} roughness={0.2} />
        </mesh>
        <Html position={[0, 3.6, 0]} center distanceFactor={26}>
          <div className="pointer-events-none px-4 py-1.5 rounded-full bg-slate-950/90 border border-cyan-400/50 text-[11px] font-mono font-bold tracking-widest text-cyan-300 whitespace-nowrap shadow-xl">
            GAURAV // 3D ARENA
          </div>
        </Html>
      </group>

      {/* Dashed Road Centerlines */}
      {[-40, -30, -18, 18, 30, 40].map((z) => (
        <mesh key={`rz-${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, z]}>
          <planeGeometry args={[0.26, 3.6]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.65} />
        </mesh>
      ))}
      {[-40, -30, -18, 18, 30, 40].map((x) => (
        <mesh key={`rx-${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.018, 0]}>
          <planeGeometry args={[3.6, 0.26]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.65} />
        </mesh>
      ))}

      {/* Concrete Arena Guardrails */}
      {[
        { pos: [0, 0.65, -WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.3, 1.2] as [number, number, number] },
        { pos: [0, 0.65, WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.3, 1.2] as [number, number, number] },
        { pos: [-WORLD_HALF, 0.65, 0] as [number, number, number], args: [1.2, 1.3, WORLD_HALF * 2] as [number, number, number] },
        { pos: [WORLD_HALF, 0.65, 0] as [number, number, number], args: [1.2, 1.3, WORLD_HALF * 2] as [number, number, number] },
      ].map((wall, i) => (
        <mesh key={i} position={wall.pos} receiveShadow castShadow>
          <boxGeometry args={wall.args} />
          <meshStandardMaterial color="#334155" metalness={0.35} roughness={0.65} />
        </mesh>
      ))}

      {/* Stunt Ramps */}
      {RAMPS.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={r.rot} castShadow receiveShadow>
          <boxGeometry args={r.size} />
          <meshStandardMaterial color="#1e293b" emissive={r.color} emissiveIntensity={0.22} metalness={0.4} roughness={0.5} />
        </mesh>
      ))}

      {/* Low-Poly Trees, Boulders & Street Lamps */}
      {TREES.map((t, i) => (
        <LowPolyTree key={i} position={t.pos} scale={t.scale} />
      ))}
      {BOULDERS.map((rock, i) => (
        <mesh
          key={`rock-${i}`}
          position={[rock.pos[0], rock.radius * 0.55, rock.pos[1]]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[rock.radius, 0]} />
          <meshStandardMaterial color="#475569" roughness={0.9} metalness={0.1} />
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
            <octahedronGeometry args={[0.65, 0]} />
            <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.85} metalness={0.5} />
          </mesh>
        )
      )}

      {/* 4 Interactive Zone Pavilions & Solid Arch Pillars */}
      {WORLD_ZONES.map((zone) => (
        <group key={zone.id} position={zone.position}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
            <circleGeometry args={[7.0, 48]} />
            <meshStandardMaterial map={plazaTex} roughness={0.75} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[5.5, 6.2, 48]} />
            <meshBasicMaterial color={zone.color} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
            <circleGeometry args={[5.5, 48]} />
            <meshBasicMaterial color={zone.color} transparent opacity={0.14} />
          </mesh>

          <group
            ref={(el) => {
              landmarkRefs.current[zone.id] = el;
            }}
            position={[0, 2.6, -5.5]}
          >
            {zone.id === "about" && (
              <mesh castShadow>
                <icosahedronGeometry args={[1.1, 0]} />
                <meshStandardMaterial color={zone.color} emissive={zone.color} emissiveIntensity={0.6} wireframe />
              </mesh>
            )}
            {zone.id === "projects" && (
              <group>
                <mesh castShadow>
                  <boxGeometry args={[1.4, 2.2, 1.0]} />
                  <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0.5, 0.52]}>
                  <boxGeometry args={[0.9, 0.16, 0.05]} />
                  <meshBasicMaterial color={zone.color} />
                </mesh>
                <mesh position={[0, 0, 0.52]}>
                  <boxGeometry args={[0.9, 0.16, 0.05]} />
                  <meshBasicMaterial color="#22d3ee" />
                </mesh>
              </group>
            )}
            {zone.id === "experience" && (
              <group>
                <mesh position={[0, 0.3, 0]} castShadow>
                  <cylinderGeometry args={[0.9, 0.35, 1.2, 16]} />
                  <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} emissive="#f59e0b" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[0, -0.5, 0]}>
                  <boxGeometry args={[1.2, 0.4, 1.2]} />
                  <meshStandardMaterial color="#1e293b" />
                </mesh>
              </group>
            )}
            {zone.id === "contact" && (
              <group rotation={[0.4, 0, 0]}>
                <mesh castShadow>
                  <coneGeometry args={[1.1, 0.7, 16, 1, true]} />
                  <meshStandardMaterial color={zone.color} emissive={zone.color} emissiveIntensity={0.45} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0.5, 0]}>
                  <cylinderGeometry args={[0.06, 0.06, 1.0, 8]} />
                  <meshBasicMaterial color="#e2e8f0" />
                </mesh>
              </group>
            )}
          </group>

          <mesh position={[-4.2, 2.8, -5.5]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 5.6, 0.6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[4.2, 2.8, -5.5]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 5.6, 0.6]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 5.6, -5.5]} castShadow>
            <boxGeometry args={[9.2, 0.5, 0.65]} />
            <meshStandardMaterial color={zone.color} emissive={zone.color} emissiveIntensity={0.65} />
          </mesh>

          <Html position={[0, 7.0, -5.5]} center distanceFactor={24}>
            <div
              className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border text-center whitespace-nowrap shadow-2xl"
              style={{ borderColor: zone.color }}
            >
              <div className="text-[10px] font-mono font-black tracking-widest text-white">
                {zone.label}
              </div>
              <div className="text-xs font-mono font-bold" style={{ color: zone.color }}>
                {zone.title.toUpperCase()}
              </div>
            </div>
          </Html>
        </group>
      ))}

      {/* Knockable Textured Crates & Striped Cones */}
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
        <meshBasicMaterial color={isNight ? "#38bdf8" : "#cbd5e1"} transparent opacity={0.45} />
      </instancedMesh>

      {/* RaycastVehicle Sports Car & Independent Suspension Wheels */}
      <SportsCarChassis
        ref={chassisGroupRef}
        isBraking={isBraking}
        isBoosting={isBoosting}
        isNight={isNight}
      />
      {[0, 1, 2, 3].map((idx) => (
        <WheelMesh
          key={idx}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
        />
      ))}
    </>
  );
}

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
  const [discoveredZones, setDiscoveredZones] = useState<Set<string>>(() => new Set());
  const [collectedOrbs, setCollectedOrbs] = useState<Set<string>>(() => new Set());
  const [speed, setSpeed] = useState(0);
  const [gear, setGear] = useState<"D" | "R" | "N" | "BRK">("N");
  const [roverPos, setRoverPos] = useState<[number, number]>([0, 13]);
  const [resetSignal, setResetSignal] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<[number, number, number] | null>(null);
  const [isNight, setIsNight] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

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

  const handleCollectOrb = (id: string) => {
    setCollectedOrbs((prev) => {
      if (prev.has(id)) return prev;
      if (soundEnabled) playSynthSound(760, 0.14);
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
  }, []);

  const setControl = (key: keyof ControlState, value: boolean) => {
    controlsRef.current[key] = value;
  };

  const toMiniMapPct = (val: number) => Math.max(5, Math.min(95, ((val + WORLD_HALF) / (WORLD_HALF * 2)) * 100));
  const allSynced = discoveredZones.size === WORLD_ZONES.length && collectedOrbs.size === COLLECTIBLE_ORBS.length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b14] select-none">
      {/* 3D Canvas with Soft Shadows & ACES Filmic Tone Mapping */}
      <Canvas
        shadows="soft"
        dpr={[1, 1.75]}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ position: [12, 9, 25], fov: 48 }}
      >
        <Suspense fallback={null}>
          <PhysicsScene
            controlsRef={controlsRef}
            teleportTarget={teleportTarget}
            onTeleportHandled={() => setTeleportTarget(null)}
            resetSignal={resetSignal}
            onZoneChange={handleZoneChange}
            onSpeedChange={setSpeed}
            onGearChange={setGear}
            onPositionChange={setRoverPos}
            collectedOrbs={collectedOrbs}
            onCollectOrb={handleCollectOrb}
            isNight={isNight}
            soundEnabled={soundEnabled}
          />
        </Suspense>
      </Canvas>

      {/* Top Bar HUD */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-20 p-4 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-950/85 border border-slate-700/80 text-xs font-mono font-bold uppercase tracking-widest text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-colors backdrop-blur-md"
          >
            <ArrowLeft size={14} /> Classic Mode
          </Link>
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-cyan-400 backdrop-blur-md">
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
            <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-100"
                style={{ width: `${Math.min(100, (speed / 100) * 100)}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-amber-400 backdrop-blur-md">
            <Trophy size={13} />
            <span>
              ORBS {collectedOrbs.size}/{COLLECTIBLE_ORBS.length} • ZONES {discoveredZones.size}/{WORLD_ZONES.length}
              {allSynced ? " • 100% SYNCED!" : ""}
            </span>
          </div>
        </div>

        {/* Quick-Jump Zone Pills + Atmosphere/Audio Toggles */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {WORLD_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setTeleportTarget(z.spawnOffset)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest border backdrop-blur-md transition-all ${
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
            onClick={() => setIsNight((v) => !v)}
            title={isNight ? "Switch to Sunset Day" : "Switch to Cyber Night"}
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

      {/* Live Mini-Map Radar (Desktop) */}
      <div className="hidden md:block fixed bottom-6 right-6 z-20 w-36 h-36 rounded-2xl bg-slate-950/85 border border-slate-700/80 backdrop-blur-md p-2 shadow-2xl">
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
          {WORLD_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setTeleportTarget(z.spawnOffset)}
              title={`Jump to ${z.id}`}
              className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 hover:scale-125 transition-transform"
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

      {/* Active Zone Interactive Card */}
      {activeZone && (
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

      {/* Desktop Controls Hint */}
      {!activeZone && (
        <div className="hidden md:flex fixed bottom-6 left-6 z-20 items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-950/85 border border-slate-800 text-[11px] font-mono text-slate-300 backdrop-blur-md">
          <span>Drive: <strong className="text-cyan-400">WASD / Arrows</strong></span>
          <span>•</span>
          <span>Handbrake: <strong className="text-rose-400">Space</strong></span>
          <span>•</span>
          <span>Boost: <strong className="text-amber-400">Shift</strong></span>
          <span>•</span>
          <span>Reset: <strong className="text-cyan-400">R</strong></span>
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
