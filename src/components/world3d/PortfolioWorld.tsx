"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sky, Stars } from "@react-three/drei";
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
} from "lucide-react";
import { WORLD_ZONES, type WorldZone } from "./worldData";

export interface ControlState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  boost: boolean;
}

interface DynamicPropSpec {
  id: string;
  type: "crate" | "cone";
  position: [number, number, number];
  color: string;
}

const WORLD_HALF = 80; // 160x160 drivable world

const COLLECTIBLE_ORBS: { id: string; position: [number, number, number] }[] = [
  { id: "orb-1", position: [0, 1.2, -16] },     // Above north ramp
  { id: "orb-2", position: [18, 1.2, 0] },      // On east ramp approach
  { id: "orb-3", position: [-18, 1.2, 0] },     // On west ramp approach
  { id: "orb-4", position: [0, 1.2, 26] },      // South avenue
  { id: "orb-5", position: [28, 1.2, -28] },    // NE Bowling Plaza
  { id: "orb-6", position: [-28, 1.2, -28] },   // NW corner
  { id: "orb-7", position: [28, 1.2, 28] },     // SE corner
  { id: "orb-8", position: [-28, 1.2, 28] },    // SW corner
];

const DYNAMIC_PROPS: DynamicPropSpec[] = [
  // Stacks near center roundabout
  { id: "c1", type: "crate", position: [8, 0.6, -12], color: "#22d3ee" },
  { id: "c2", type: "crate", position: [9.2, 0.6, -12], color: "#6366f1" },
  { id: "c3", type: "crate", position: [8.6, 1.8, -12], color: "#22d3ee" },
  { id: "c4", type: "crate", position: [-9, 0.6, 12], color: "#f43f5e" },
  { id: "c5", type: "crate", position: [-10.2, 0.6, 12], color: "#22d3ee" },
  { id: "c6", type: "crate", position: [-9.6, 1.8, 12], color: "#f43f5e" },
  // NE Bowling / Crate Pyramid Challenge [28, 0, -28]
  { id: "p1", type: "crate", position: [26.8, 0.6, -28], color: "#f59e0b" },
  { id: "p2", type: "crate", position: [28.0, 0.6, -28], color: "#f59e0b" },
  { id: "p3", type: "crate", position: [29.2, 0.6, -28], color: "#f59e0b" },
  { id: "p4", type: "crate", position: [27.4, 1.8, -28], color: "#22d3ee" },
  { id: "p5", type: "crate", position: [28.6, 1.8, -28], color: "#22d3ee" },
  { id: "p6", type: "crate", position: [28.0, 3.0, -28], color: "#f43f5e" },
  // Road cones along avenues
  { id: "k1", type: "cone", position: [-4.5, 0.5, -18], color: "#f97316" },
  { id: "k2", type: "cone", position: [4.5, 0.5, -18], color: "#f97316" },
  { id: "k3", type: "cone", position: [-4.5, 0.5, -30], color: "#f97316" },
  { id: "k4", type: "cone", position: [4.5, 0.5, -30], color: "#f97316" },
  { id: "k5", type: "cone", position: [18, 0.5, -4.5], color: "#f97316" },
  { id: "k6", type: "cone", position: [18, 0.5, 4.5], color: "#f97316" },
  { id: "k7", type: "cone", position: [32, 0.5, -4.5], color: "#f97316" },
  { id: "k8", type: "cone", position: [32, 0.5, 4.5], color: "#f97316" },
  { id: "k9", type: "cone", position: [-18, 0.5, -4.5], color: "#f97316" },
  { id: "k10", type: "cone", position: [-18, 0.5, 4.5], color: "#f97316" },
  { id: "k11", type: "cone", position: [-4.5, 0.5, 22], color: "#f97316" },
  { id: "k12", type: "cone", position: [4.5, 0.5, 22], color: "#f97316" },
];

const TREES: [number, number][] = [
  [-16, -16], [16, -16], [-16, 16], [16, 16],
  [-24, -28], [24, -28], [-24, 28], [24, 28],
  [-36, -18], [36, -18], [-36, 18], [36, 18],
  [-56, -24], [56, -24], [-56, 24], [56, 24],
  [-18, -56], [18, -56], [-18, 56], [18, 56],
];

const STREET_LAMPS: [number, number][] = [
  [-5.5, -14], [5.5, -34],
  [-5.5, 14], [5.5, 34],
  [14, -5.5], [34, 5.5],
  [-14, 5.5], [-34, -5.5],
];

const RAMPS: { pos: [number, number, number]; rot: [number, number, number]; size: [number, number, number]; color: string }[] = [
  { pos: [0, 0.65, -20], rot: [-0.22, 0, 0], size: [5, 0.4, 8], color: "#22d3ee" },
  { pos: [22, 0.65, 0], rot: [0, 0, 0.22], size: [8, 0.4, 5], color: "#6366f1" },
  { pos: [-22, 0.65, 0], rot: [0, 0, -0.22], size: [8, 0.4, 5], color: "#10b981" },
];

// Lightweight Web Audio synth chime (zero external audio files)
function playSynthChime(freq: number, duration = 0.14) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.45, ctx.currentTime + duration);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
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

function LowPolyTree({ position }: { position: [number, number] }) {
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.38, 2.2, 7]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow>
        <coneGeometry args={[1.8, 2.8, 7]} />
        <meshStandardMaterial color="#15803d" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.3, 0]} castShadow>
        <coneGeometry args={[1.3, 2.2, 7]} />
        <meshStandardMaterial color="#16a34a" roughness={0.8} />
      </mesh>
    </group>
  );
}

function StreetLamp({ position, isNight }: { position: [number, number]; isNight: boolean }) {
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 2.4, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 4.8, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 4.85, 0]}>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshBasicMaterial color={isNight ? "#fef08a" : "#94a3b8"} />
      </mesh>
      {isNight && (
        <pointLight position={[0, 4.6, 0]} intensity={12} distance={18} color="#fde047" />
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
  onPositionChange,
  collectedOrbs,
  onCollectOrb,
  isNight,
}: {
  controlsRef: React.MutableRefObject<ControlState>;
  teleportTarget: [number, number, number] | null;
  onTeleportHandled: () => void;
  resetSignal: number;
  onZoneChange: (zone: WorldZone | null) => void;
  onSpeedChange: (speed: number) => void;
  onPositionChange: (pos: [number, number]) => void;
  collectedOrbs: Set<string>;
  onCollectOrb: (id: string) => void;
  isNight: boolean;
}) {
  const { camera } = useThree();
  const roverGroupRef = useRef<THREE.Group>(null);
  const roverBodyTiltRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Mesh | null)[]>([]);
  const propMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const orbMeshRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const landmarkRefs = useRef<Record<string, THREE.Group | null>>({});
  const dustMeshRef = useRef<THREE.InstancedMesh>(null);
  const dustPool = useMemo(
    () =>
      Array.from({ length: 24 }, () => ({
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
  const lastMiniMapUpdateRef = useRef<number>(0);
  const steerAngleRef = useRef(0);
  const wheelSpinRef = useRef(0);
  const [isBoosting, setIsBoosting] = useState(false);
  const [isBraking, setIsBraking] = useState(false);

  const physics = useMemo(() => {
    const world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -20, 0),
    });
    world.broadphase = new CANNON.SAPBroadphase(world);

    const defaultMat = new CANNON.Material("default");
    const roverMat = new CANNON.Material("rover");
    const contactMat = new CANNON.ContactMaterial(defaultMat, defaultMat, {
      friction: 0.35,
      restitution: 0.18,
    });
    const roverGroundMat = new CANNON.ContactMaterial(roverMat, defaultMat, {
      friction: 0.0,
      restitution: 0.05,
    });
    world.addContactMaterial(contactMat);
    world.addContactMaterial(roverGroundMat);
    world.defaultContactMaterial = contactMat;

    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: defaultMat,
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(groundBody);

    const wallSpecs: { pos: [number, number, number]; size: [number, number, number] }[] = [
      { pos: [0, 2, -WORLD_HALF], size: [WORLD_HALF, 2, 0.8] },
      { pos: [0, 2, WORLD_HALF], size: [WORLD_HALF, 2, 0.8] },
      { pos: [-WORLD_HALF, 2, 0], size: [0.8, 2, WORLD_HALF] },
      { pos: [WORLD_HALF, 2, 0], size: [0.8, 2, WORLD_HALF] },
    ];
    wallSpecs.forEach((w) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(...w.size)),
      });
      b.position.set(...w.pos);
      world.addBody(b);
    });

    RAMPS.forEach((r) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(r.size[0] / 2, r.size[1] / 2, r.size[2] / 2)),
      });
      b.position.set(...r.pos);
      b.quaternion.setFromEuler(...r.rot);
      world.addBody(b);
    });

    TREES.forEach(([tx, tz]) => {
      const b = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.4, 0.4, 3, 8),
      });
      b.position.set(tx, 1.5, tz);
      world.addBody(b);
    });

    const roverBody = new CANNON.Body({
      mass: 8,
      material: roverMat,
      shape: new CANNON.Box(new CANNON.Vec3(1.0, 0.48, 1.6)),
      position: new CANNON.Vec3(0, 1.4, 8),
      linearDamping: 0.42,
      angularDamping: 0.9,
    });
    world.addBody(roverBody);

    const propBodies: Record<string, CANNON.Body> = {};
    DYNAMIC_PROPS.forEach((p) => {
      const shape =
        p.type === "crate"
          ? new CANNON.Box(new CANNON.Vec3(0.55, 0.55, 0.55))
          : new CANNON.Cylinder(0.15, 0.42, 0.9, 10);
      const body = new CANNON.Body({
        mass: p.type === "crate" ? 1.2 : 0.55,
        shape,
        position: new CANNON.Vec3(...p.position),
        linearDamping: 0.28,
        angularDamping: 0.35,
      });
      world.addBody(body);
      propBodies[p.id] = body;
    });

    return { world, roverBody, propBodies };
  }, []);

  useEffect(() => {
    if (resetSignal === 0) return;
    const { roverBody } = physics;
    roverBody.position.set(0, 1.6, 8);
    roverBody.velocity.set(0, 0, 0);
    roverBody.angularVelocity.set(0, 0, 0);
    roverBody.quaternion.set(0, 0, 0, 1);
  }, [resetSignal, physics]);

  useEffect(() => {
    if (!teleportTarget) return;
    const { roverBody } = physics;
    roverBody.position.set(teleportTarget[0], teleportTarget[1], teleportTarget[2]);
    roverBody.velocity.set(0, 0, 0);
    roverBody.angularVelocity.set(0, 0, 0);
    roverBody.quaternion.set(0, 0, 0, 1);
    onTeleportHandled();
  }, [teleportTarget, physics, onTeleportHandled]);

  const cameraTargetPos = useMemo(() => new THREE.Vector3(), []);
  const cameraLookAt = useMemo(() => new THREE.Vector3(), []);
  const forwardVec = useMemo(() => new CANNON.Vec3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const { world, roverBody, propBodies } = physics;
    const ctrl = controlsRef.current;

    const up = new CANNON.Vec3(0, 1, 0);
    const localUp = roverBody.quaternion.vmult(up);
    if (localUp.y < 0.65) {
      roverBody.quaternion.setFromEuler(0, Math.atan2(localUp.x, localUp.z), 0);
      roverBody.angularVelocity.set(0, 0, 0);
    }

    const maxSpeed = ctrl.boost ? 28 : 16;
    const accel = ctrl.boost ? 40 : 26;
    const localForward = new CANNON.Vec3(0, 0, -1);
    roverBody.quaternion.vmult(localForward, forwardVec);

    const driveInput = (ctrl.forward ? 1 : 0) - (ctrl.backward ? 1 : 0);
    if (driveInput !== 0) {
      const targetVx = forwardVec.x * maxSpeed * driveInput;
      const targetVz = forwardVec.z * maxSpeed * driveInput;
      const blend = Math.min(1, accel * dt * 0.25);
      roverBody.velocity.x += (targetVx - roverBody.velocity.x) * blend;
      roverBody.velocity.z += (targetVz - roverBody.velocity.z) * blend;
    }

    const steerInput = (ctrl.left ? 1 : 0) - (ctrl.right ? 1 : 0);
    steerAngleRef.current += (steerInput * 0.45 - steerAngleRef.current) * 0.15;

    const speed = Math.hypot(roverBody.velocity.x, roverBody.velocity.z);
    if (steerInput !== 0) {
      const turnRate = ctrl.backward && !ctrl.forward ? -1 : 1;
      roverBody.angularVelocity.y = steerInput * turnRate * (speed > 1 ? 2.5 : 1.7);
    } else {
      roverBody.angularVelocity.y *= 0.8;
    }

    world.step(1 / 60, dt, 3);

    if (roverGroupRef.current) {
      roverGroupRef.current.position.set(
        roverBody.position.x,
        roverBody.position.y,
        roverBody.position.z
      );
      roverGroupRef.current.quaternion.set(
        roverBody.quaternion.x,
        roverBody.quaternion.y,
        roverBody.quaternion.z,
        roverBody.quaternion.w
      );
    }

    if (roverBodyTiltRef.current) {
      const targetPitch = driveInput * -0.05;
      const targetRoll = steerInput * 0.07 * Math.min(1, speed / 10);
      roverBodyTiltRef.current.rotation.x += (targetPitch - roverBodyTiltRef.current.rotation.x) * 0.12;
      roverBodyTiltRef.current.rotation.z += (targetRoll - roverBodyTiltRef.current.rotation.z) * 0.12;
    }

    if (ctrl.boost !== isBoosting) setIsBoosting(ctrl.boost);
    if (ctrl.backward !== isBraking) setIsBraking(ctrl.backward);

    wheelSpinRef.current += speed * dt * (ctrl.backward ? -1 : 1.25);
    wheelRefs.current.forEach((wheel, idx) => {
      if (!wheel) return;
      wheel.rotation.x = wheelSpinRef.current;
      if (idx < 2) {
        wheel.rotation.y = steerAngleRef.current;
      }
    });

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

    // Animate & check collectible orbs
    for (const orb of COLLECTIBLE_ORBS) {
      if (collectedOrbs.has(orb.id)) continue;
      const mesh = orbMeshRefs.current[orb.id];
      if (mesh) {
        mesh.rotation.y += dt * 2.4;
        mesh.position.y = orb.position[1] + Math.sin(state.clock.elapsedTime * 3 + orb.position[0]) * 0.25;
      }
      const dx = roverBody.position.x - orb.position[0];
      const dz = roverBody.position.z - orb.position[2];
      if (Math.hypot(dx, dz) < 2.6) {
        onCollectOrb(orb.id);
      }
    }

    // Animate zone landmarks
    for (const z of WORLD_ZONES) {
      const lm = landmarkRefs.current[z.id];
      if (lm) {
        lm.rotation.y += dt * 0.9;
        lm.position.y = 2.6 + Math.sin(state.clock.elapsedTime * 2 + z.position[0]) * 0.25;
      }
    }

    // Spawn & update pooled tire dust particles when moving fast or boosting
    if (dustMeshRef.current) {
      if (speed > 4 && Math.random() < (ctrl.boost ? 0.85 : 0.45)) {
        const p = dustPool[dustIndexRef.current % dustPool.length];
        dustIndexRef.current++;
        p.pos.set(
          roverBody.position.x - forwardVec.x * 1.4 + (Math.random() - 0.5) * 1.2,
          Math.max(0.25, roverBody.position.y - 0.35),
          roverBody.position.z - forwardVec.z * 1.4 + (Math.random() - 0.5) * 1.2
        );
        p.vel.set((Math.random() - 0.5) * 1.5, 1.2 + Math.random() * 1.2, (Math.random() - 0.5) * 1.5);
        p.life = 1.0;
      }

      for (let i = 0; i < dustPool.length; i++) {
        const p = dustPool[i];
        if (p.life > 0) {
          p.life -= dt * 2.2;
          p.pos.addScaledVector(p.vel, dt);
          const s = Math.max(0.01, p.life * (ctrl.boost ? 0.42 : 0.28));
          dummyObj.position.copy(p.pos);
          dummyObj.scale.set(s, s, s);
        } else {
          dummyObj.position.set(0, -20, 0);
          dummyObj.scale.set(0.001, 0.001, 0.001);
        }
        dummyObj.updateMatrix();
        dustMeshRef.current.setMatrixAt(i, dummyObj.matrix);
      }
      dustMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    const camOffsetX = -forwardVec.x * 11.5 + 4.5;
    const camOffsetZ = -forwardVec.z * 11.5 + 4.5;
    cameraTargetPos.set(
      roverBody.position.x + camOffsetX,
      roverBody.position.y + 8.5,
      roverBody.position.z + camOffsetZ
    );
    camera.position.lerp(cameraTargetPos, 0.065);
    cameraLookAt.set(
      roverBody.position.x + forwardVec.x * 3,
      roverBody.position.y + 0.8,
      roverBody.position.z + forwardVec.z * 3
    );
    camera.lookAt(cameraLookAt);

    const kmh = Math.round(speed * 3.2);
    if (kmh !== lastSpeedRef.current) {
      lastSpeedRef.current = kmh;
      onSpeedChange(kmh);
    }

    if (state.clock.elapsedTime - lastMiniMapUpdateRef.current > 0.1) {
      lastMiniMapUpdateRef.current = state.clock.elapsedTime;
      onPositionChange([roverBody.position.x, roverBody.position.z]);
    }

    let activeZone: WorldZone | null = null;
    for (const z of WORLD_ZONES) {
      const dx = roverBody.position.x - z.position[0];
      const dz = roverBody.position.z - z.position[2];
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
      {isNight ? (
        <>
          <color attach="background" args={["#030712"]} />
          <fog attach="fog" args={["#030712", 45, 130]} />
          <Stars radius={120} depth={50} count={2000} factor={3.5} fade />
          <hemisphereLight args={["#38bdf8", "#0f172a", 0.35]} />
          <directionalLight position={[45, 55, -30]} intensity={0.45} color="#93c5fd" castShadow />
        </>
      ) : (
        <>
          <Sky sunPosition={[60, 14, -40]} turbidity={6} rayleigh={1.6} mieCoefficient={0.005} mieDirectionalG={0.8} />
          <fog attach="fog" args={["#1e293b", 55, 145]} />
          <hemisphereLight args={["#bae6fd", "#334155", 0.85]} />
          <directionalLight
            position={[45, 55, -30]}
            intensity={1.7}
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

      {/* Base Terrain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color={isNight ? "#090d16" : "#1e293b"} roughness={0.95} />
      </mesh>

      {/* Asphalt Cross-Roads + Central Roundabout */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]} receiveShadow>
        <planeGeometry args={[9, 110]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[110, 9]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <circleGeometry args={[12, 48]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[5.5, 6.0, 48]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
      </mesh>

      {/* Dashed Road Centerlines */}
      {[-38, -28, -18, 18, 28, 38].map((z) => (
        <mesh key={`rz-${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, z]}>
          <planeGeometry args={[0.28, 3.6]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0.55} />
        </mesh>
      ))}
      {[-38, -28, -18, 18, 28, 38].map((x) => (
        <mesh key={`rx-${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.015, 0]}>
          <planeGeometry args={[3.6, 0.28]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0.55} />
        </mesh>
      ))}

      {/* Arena Perimeter Guardrails */}
      {[
        { pos: [0, 0.5, -WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.0, 1.2] as [number, number, number] },
        { pos: [0, 0.5, WORLD_HALF] as [number, number, number], args: [WORLD_HALF * 2, 1.0, 1.2] as [number, number, number] },
        { pos: [-WORLD_HALF, 0.5, 0] as [number, number, number], args: [1.2, 1.0, WORLD_HALF * 2] as [number, number, number] },
        { pos: [WORLD_HALF, 0.5, 0] as [number, number, number], args: [1.2, 1.0, WORLD_HALF * 2] as [number, number, number] },
      ].map((wall, i) => (
        <mesh key={i} position={wall.pos} receiveShadow>
          <boxGeometry args={wall.args} />
          <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.6} />
        </mesh>
      ))}

      {/* Stunt Ramps */}
      {RAMPS.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={r.rot} castShadow receiveShadow>
          <boxGeometry args={r.size} />
          <meshStandardMaterial color="#1e293b" emissive={r.color} emissiveIntensity={0.22} />
        </mesh>
      ))}

      {/* Low-Poly Trees & Street Lamps */}
      {TREES.map((pos, i) => (
        <LowPolyTree key={i} position={pos} />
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
            <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.85} />
          </mesh>
        )
      )}

      {/* Center Plaza Label */}
      <Html position={[0, 0.3, 0]} center distanceFactor={26}>
        <div className="pointer-events-none px-4 py-1.5 rounded-full bg-slate-950/90 border border-cyan-400/50 text-[11px] font-mono font-bold tracking-widest text-cyan-300 whitespace-nowrap shadow-xl">
          GAURAV // 3D ARENA
        </div>
      </Html>

      {/* 4 Interactive Zone Pavilions, Custom Landmarks & Glowing Pads */}
      {WORLD_ZONES.map((zone) => (
        <group key={zone.id} position={zone.position}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[5.5, 6.2, 48]} />
            <meshBasicMaterial color={zone.color} transparent opacity={0.9} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <circleGeometry args={[5.5, 48]} />
            <meshBasicMaterial color={zone.color} transparent opacity={0.14} />
          </mesh>

          {/* Unique 3D Landmark per Zone */}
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
                  <meshStandardMaterial color="#facc15" metalness={0.8} roughness={0.2} emissive="#f59e0b" emissiveIntensity={0.25} />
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

          <mesh position={[-4.2, 2.8, -5.5]} castShadow>
            <boxGeometry args={[0.5, 5.6, 0.5]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[4.2, 2.8, -5.5]} castShadow>
            <boxGeometry args={[0.5, 5.6, 0.5]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 5.6, -5.5]} castShadow>
            <boxGeometry args={[9.2, 0.5, 0.6]} />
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

      {/* Pooled Tire Dust / Boost Particles */}
      <instancedMesh ref={dustMeshRef} args={[undefined, undefined, 24]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={isNight ? "#38bdf8" : "#94a3b8"} transparent opacity={0.45} />
      </instancedMesh>

      {/* Knockable Dynamic Props */}
      {DYNAMIC_PROPS.map((p) => (
        <mesh
          key={p.id}
          ref={(el) => {
            propMeshRefs.current[p.id] = el;
          }}
          position={p.position}
          castShadow
        >
          {p.type === "crate" ? (
            <boxGeometry args={[1.1, 1.1, 1.1]} />
          ) : (
            <cylinderGeometry args={[0.15, 0.42, 0.9, 10]} />
          )}
          <meshStandardMaterial
            color={p.color}
            emissive={p.color}
            emissiveIntensity={0.18}
            roughness={0.4}
          />
        </mesh>
      ))}

      {/* Drivable 4x4 Cyber-Buggy */}
      <group ref={roverGroupRef} position={[0, 1.4, 8]}>
        <group ref={roverBodyTiltRef}>
          <mesh position={[0, 0.12, 0]} castShadow>
            <boxGeometry args={[1.85, 0.5, 3.1]} />
            <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.42, -0.75]} rotation={[0.14, 0, 0]} castShadow>
            <boxGeometry args={[1.55, 0.25, 1.2]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.62, 0.15]} castShadow>
            <boxGeometry args={[1.4, 0.5, 1.45]} />
            <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.9, 1.25]} castShadow>
            <boxGeometry args={[1.6, 0.1, 0.35]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[0, 0.2, -1.56]}>
            <boxGeometry args={[1.45, 0.14, 0.08]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
          {isNight && (
            <pointLight position={[0, 0.5, -2.5]} intensity={14} distance={20} color="#bae6fd" />
          )}
          <mesh position={[0, 0.22, 1.56]}>
            <boxGeometry args={[1.4, 0.14, 0.08]} />
            <meshBasicMaterial color={isBraking ? "#ff1f4b" : "#881337"} />
          </mesh>
          {isBoosting && (
            <mesh position={[0, 0.05, 1.72]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.35, 0.9, 12]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
            </mesh>
          )}
        </group>

        {[
          [-1.02, -0.25, -1.02],
          [1.02, -0.25, -1.02],
          [-1.02, -0.25, 1.02],
          [1.02, -0.25, 1.02],
        ].map((pos, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
            position={pos as [number, number, number]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.42, 0.42, 0.34, 18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} />
          </mesh>
        ))}
      </group>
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
  });

  const [activeZone, setActiveZone] = useState<WorldZone | null>(null);
  const [discoveredZones, setDiscoveredZones] = useState<Set<string>>(() => new Set());
  const [collectedOrbs, setCollectedOrbs] = useState<Set<string>>(() => new Set());
  const [speed, setSpeed] = useState(0);
  const [roverPos, setRoverPos] = useState<[number, number]>([0, 8]);
  const [resetSignal, setResetSignal] = useState(0);
  const [teleportTarget, setTeleportTarget] = useState<[number, number, number] | null>(null);
  const [isNight, setIsNight] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const handleZoneChange = (zone: WorldZone | null) => {
    setActiveZone(zone);
    if (zone) {
      setDiscoveredZones((prev) => {
        if (prev.has(zone.id)) return prev;
        if (soundEnabled) playSynthChime(520, 0.16);
        const next = new Set(prev);
        next.add(zone.id);
        return next;
      });
    }
  };

  const handleCollectOrb = (id: string) => {
    setCollectedOrbs((prev) => {
      if (prev.has(id)) return prev;
      if (soundEnabled) playSynthChime(740, 0.14);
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
      if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") controlsRef.current.boost = true;
      if (e.code === "KeyR" || k === "r") setResetSignal((n) => n + 1);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.code === "KeyW" || k === "w" || e.code === "ArrowUp") controlsRef.current.forward = false;
      if (e.code === "KeyS" || k === "s" || e.code === "ArrowDown") controlsRef.current.backward = false;
      if (e.code === "KeyA" || k === "a" || e.code === "ArrowLeft") controlsRef.current.left = false;
      if (e.code === "KeyD" || k === "d" || e.code === "ArrowRight") controlsRef.current.right = false;
      if (e.key === "Shift" || e.code === "ShiftLeft" || e.code === "ShiftRight") controlsRef.current.boost = false;
    };

    const onBlur = () => {
      controlsRef.current = { forward: false, backward: false, left: false, right: false, boost: false };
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
      {/* 3D Canvas */}
      <Canvas shadows dpr={[1, 1.5]} camera={{ position: [12, 10, 20], fov: 50 }}>
        <Suspense fallback={null}>
          <PhysicsScene
            controlsRef={controlsRef}
            teleportTarget={teleportTarget}
            onTeleportHandled={() => setTeleportTarget(null)}
            resetSignal={resetSignal}
            onZoneChange={handleZoneChange}
            onSpeedChange={setSpeed}
            onPositionChange={setRoverPos}
            collectedOrbs={collectedOrbs}
            onCollectOrb={handleCollectOrb}
            isNight={isNight}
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
          <div className="hidden sm:flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-cyan-400 backdrop-blur-md">
            <Gamepad2 size={14} />
            <span className="w-16">{speed} KM/H</span>
            <div className="w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all duration-100"
                style={{ width: `${Math.min(100, (speed / 90) * 100)}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-amber-400 backdrop-blur-md">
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
            title="Reset Rover (R)"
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
          <span>Boost: <strong className="text-cyan-400">Shift</strong></span>
          <span>•</span>
          <span>Reset: <strong className="text-cyan-400">R</strong></span>
          <span>•</span>
          <span className="text-slate-400">Collect gold orbs &amp; smash the NE crate pyramid</span>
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
            aria-label="Reverse"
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
