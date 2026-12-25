"use client";

import React, { useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { type WeatherType, type WorldThemeConfig } from "./worldThemes";

export interface WorldVfxHandle {
  triggerExplosion: (pos: [number, number, number]) => void;
  triggerConfetti: (pos: [number, number, number], count?: number) => void;
  triggerHornPulse: (pos: [number, number, number]) => void;
  triggerReveal: (pos: [number, number, number]) => void;
  triggerWaterSplash: (pos: [number, number, number], speedFactor?: number) => void;
  updateWeatherCenter: (x: number, z: number) => void;
  updateSpeedStreaks: (pos: [number, number, number], fwd: [number, number, number], intensity: number) => void;
  addSkidMark: (pos: [number, number, number], yaw: number, offRoad: boolean) => void;
}

const WEATHER_COUNT = 380;
const SPARK_COUNT = 64;
const SPLASH_COUNT = 56;
const CONFETTI_COUNT = 90;
const SKID_COUNT = 120;
const SPEED_LINE_COUNT = 26;

const CONFETTI_COLORS = [
  new THREE.Color("#38bdf8"),
  new THREE.Color("#f59e0b"),
  new THREE.Color("#ef4444"),
  new THREE.Color("#10b981"),
  new THREE.Color("#a855f7"),
  new THREE.Color("#facc15"),
];

export const WorldVFX = React.forwardRef<
  WorldVfxHandle,
  { theme: WorldThemeConfig; weather: WeatherType }
>(function WorldVFX({ theme, weather }, ref) {
  const weatherMeshRef = useRef<THREE.InstancedMesh>(null);
  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const splashMeshRef = useRef<THREE.InstancedMesh>(null);
  const confettiMeshRef = useRef<THREE.InstancedMesh>(null);
  const skidMeshRef = useRef<THREE.InstancedMesh>(null);
  const speedLineMeshRef = useRef<THREE.InstancedMesh>(null);
  const shockRingRef = useRef<THREE.Mesh>(null);
  const hornRingRef = useRef<THREE.Mesh>(null);
  const revealRingRef = useRef<THREE.Mesh>(null);
  const splashRingRef = useRef<THREE.Mesh>(null);

  const weatherCenterRef = useRef(new THREE.Vector2(0, 13));
  const shockState = useRef({ active: false, time: 0, pos: new THREE.Vector3(74, 0.16, 44) });
  const hornState = useRef({ active: false, time: 0, pos: new THREE.Vector3(0, 0.6, 0) });
  const revealState = useRef({ active: false, time: 0, pos: new THREE.Vector3(0, 0.04, 13) });
  const splashRingState = useRef({ active: false, time: 0, pos: new THREE.Vector3(0, -0.02, 0) });
  const speedState = useRef({ pos: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1), intensity: 0 });

  const splashPool = useMemo(
    () =>
      Array.from({ length: SPLASH_COUNT }, () => ({
        pos: new THREE.Vector3(0, -30, 0),
        vel: new THREE.Vector3(),
        life: 0,
      })),
    []
  );
  const splashIdx = useRef(0);

  const weatherPool = useMemo(
    () =>
      Array.from({ length: WEATHER_COUNT }, (_, i) => ({
        x: ((i * 73) % 130) - 65,
        y: 2 + ((i * 37) % 28),
        z: ((i * 53) % 130) - 65,
        vx: (Math.random() - 0.5) * 1.4 + 1.8,
        vy: -1.4 - Math.random() * 1.6,
        rot: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
      })),
    []
  );

  const sparkPool = useMemo(
    () =>
      Array.from({ length: SPARK_COUNT }, () => ({
        pos: new THREE.Vector3(0, -30, 0),
        vel: new THREE.Vector3(),
        life: 0,
      })),
    []
  );
  const sparkIdx = useRef(0);

  const confettiPool = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, () => ({
        pos: new THREE.Vector3(0, -30, 0),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        life: 0,
      })),
    []
  );
  const confettiIdx = useRef(0);

  const skidPool = useMemo(
    () =>
      Array.from({ length: SKID_COUNT }, () => ({
        pos: new THREE.Vector3(0, -30, 0),
        yaw: 0,
        life: 0,
        offRoad: false,
      })),
    []
  );
  const skidIdx = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorTmp = useMemo(() => new THREE.Color(), []);

  useImperativeHandle(ref, () => ({
    triggerExplosion([x, y, z]) {
      shockState.current = { active: true, time: 0, pos: new THREE.Vector3(x, Math.max(0.18, y), z) };
      for (let i = 0; i < SPARK_COUNT; i++) {
        const s = sparkPool[sparkIdx.current % SPARK_COUNT];
        sparkIdx.current++;
        const angle = Math.random() * Math.PI * 2;
        const speed = 5 + Math.random() * 18;
        s.pos.set(x, y + 0.5, z);
        s.vel.set(Math.cos(angle) * speed, 6 + Math.random() * 14, Math.sin(angle) * speed);
        s.life = 1.0 + Math.random() * 0.4;
      }
    },
    triggerConfetti([x, y, z], count = 45) {
      for (let i = 0; i < count; i++) {
        const c = confettiPool[confettiIdx.current % CONFETTI_COUNT];
        confettiIdx.current++;
        const angle = Math.random() * Math.PI * 2;
        const rad = 2 + Math.random() * 9;
        c.pos.set(x, y + 1.0, z);
        c.vel.set(Math.cos(angle) * rad, 8 + Math.random() * 10, Math.sin(angle) * rad);
        c.rot.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        c.life = 2.0 + Math.random() * 0.8;
      }
    },
    addSkidMark([x, y, z], yaw, offRoad) {
      const m = skidPool[skidIdx.current % SKID_COUNT];
      skidIdx.current++;
      m.pos.set(x, Math.max(0.024, y), z);
      m.yaw = yaw;
      m.life = 1.0;
      m.offRoad = offRoad;
    },
    triggerHornPulse([x, y, z]) {
      hornState.current = { active: true, time: 0, pos: new THREE.Vector3(x, Math.max(0.25, y), z) };
    },
    triggerReveal([x, y, z]) {
      revealState.current = { active: true, time: 0, pos: new THREE.Vector3(x, Math.max(0.05, y), z) };
    },
    triggerWaterSplash([x, y, z], speedFactor = 1) {
      splashRingState.current = { active: true, time: 0, pos: new THREE.Vector3(x, -0.02, z) };
      const burst = Math.min(16, Math.max(4, Math.round(6 * speedFactor)));
      for (let i = 0; i < burst; i++) {
        const sp = splashPool[splashIdx.current % SPLASH_COUNT];
        splashIdx.current++;
        const a = Math.random() * Math.PI * 2;
        const spd = 2.0 + Math.random() * 5.0 * speedFactor;
        sp.pos.set(x + (Math.random() - 0.5) * 1.4, Math.max(0.0, y), z + (Math.random() - 0.5) * 1.4);
        sp.vel.set(Math.cos(a) * spd, 3.8 + Math.random() * 5.2, Math.sin(a) * spd);
        sp.life = 0.65 + Math.random() * 0.3;
      }
    },
    updateWeatherCenter(x, z) {
      weatherCenterRef.current.set(x, z);
    },
    updateSpeedStreaks([px, py, pz], [fx, fy, fz], intensity) {
      speedState.current.pos.set(px, py, pz);
      speedState.current.fwd.set(fx, fy, fz);
      speedState.current.intensity = intensity;
    },
  }));

  const speedOffsets = useMemo(
    () =>
      Array.from({ length: SPEED_LINE_COUNT }, (_, i) => ({
        rx: ((i * 37) % 100) / 10 - 5,
        ry: ((i * 19) % 40) / 10 + 0.4,
        rz: ((i * 53) % 140) / 10 - 7,
      })),
    []
  );

  // Apply instance colors cleanly and ensure shader compiles USE_INSTANCING_COLOR on first attach
  useEffect(() => {
    const syncColors = (
      mesh: THREE.InstancedMesh | null,
      count: number,
      pickColor: (idx: number) => void
    ) => {
      if (!mesh) return;
      const hadColorAttr = Boolean(mesh.instanceColor);
      for (let i = 0; i < count; i++) {
        pickColor(i);
        mesh.setColorAt(i, colorTmp);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      if (!hadColorAttr && mesh.material instanceof THREE.Material) {
        mesh.material.needsUpdate = true;
      }
    };

    syncColors(weatherMeshRef.current, WEATHER_COUNT, (i) => {
      if (weather === "rain") colorTmp.set("#bae6fd");
      else if (weather === "snow") colorTmp.set("#ffffff");
      else colorTmp.set(theme.leafColors[i % theme.leafColors.length]);
    });

    syncColors(confettiMeshRef.current, CONFETTI_COUNT, (i) => {
      colorTmp.copy(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
    });

    syncColors(sparkMeshRef.current, SPARK_COUNT, (i) => {
      colorTmp.set(i % 3 === 0 ? "#fef08a" : i % 3 === 1 ? "#f97316" : "#ef4444");
    });
  }, [theme, weather, colorTmp]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Weather Particle Field (Falling Leaves, Rain, Snow, or Clear Pollen)
    if (weatherMeshRef.current) {
      const isRain = weather === "rain";
      const isSnow = weather === "snow";
      const isClear = weather === "clear";
      const activeCount = isClear ? 80 : WEATHER_COUNT;

      for (let i = 0; i < WEATHER_COUNT; i++) {
        if (i >= activeCount) {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
          dummy.updateMatrix();
          weatherMeshRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        const p = weatherPool[i];
        if (isRain) {
          p.x += 2.2 * dt;
          p.y -= 24.0 * dt;
          p.z += 0.6 * dt;
          if (p.y < 0.2) {
            p.y = 24 + (i % 8);
            p.x = ((i * 73) % 130) - 65;
          }
          dummy.position.set(
            p.x + weatherCenterRef.current.x,
            p.y,
            p.z + weatherCenterRef.current.y
          );
          dummy.rotation.set(0, 0, -0.14);
          dummy.scale.set(0.035, 0.95, 0.035);
        } else if (isSnow) {
          p.x += Math.sin(t * 1.4 + p.phase) * 0.9 * dt + 0.6 * dt;
          p.y -= 2.6 * dt;
          p.z += Math.cos(t * 1.1 + p.phase) * 0.7 * dt;
          if (p.y < 0.2) p.y = 24 + (i % 6);
          dummy.position.set(
            p.x + weatherCenterRef.current.x,
            p.y,
            p.z + weatherCenterRef.current.y
          );
          dummy.rotation.set(t + p.rot, t * 0.7, 0);
          dummy.scale.set(0.16, 0.16, 0.16);
        } else {
          // Swirl Leaves Breeze / Clear golden pollen motes
          p.x += (p.vx + Math.sin(t * 1.2 + p.phase) * 1.1) * dt;
          p.y += (isClear ? 0.35 : p.vy) * dt;
          p.z += Math.cos(t * 0.9 + p.phase) * 0.85 * dt;
          if (p.x > 66) p.x = -66;
          if (p.y < 0.15 || p.y > 26) p.y = isClear ? 1 + (i % 10) : 20 + (i % 8);
          dummy.position.set(
            p.x + weatherCenterRef.current.x,
            p.y,
            p.z + weatherCenterRef.current.y
          );
          dummy.rotation.set(t * 2.2 + p.rot, t * 1.6, Math.sin(t * 2 + p.phase));
          if (isClear) {
            dummy.scale.set(0.08, 0.08, 0.08);
          } else {
            dummy.scale.set(0.24, 0.03, 0.16);
          }
        }
        dummy.updateMatrix();
        weatherMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      weatherMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. Explosion Shockwave Ring
    if (shockRingRef.current) {
      if (shockState.current.active) {
        shockState.current.time += dt;
        const progress = shockState.current.time / 0.65;
        if (progress >= 1) {
          shockState.current.active = false;
          shockRingRef.current.visible = false;
        } else {
          shockRingRef.current.visible = true;
          shockRingRef.current.position.copy(shockState.current.pos);
          const s = 1 + progress * 16;
          shockRingRef.current.scale.set(s, s, 1);
          const mat = shockRingRef.current.material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, (1 - progress) * 0.85);
        }
      } else {
        shockRingRef.current.visible = false;
      }
    }

    // 2B. Car Horn Sonic Wave Ring
    if (hornRingRef.current) {
      if (hornState.current.active) {
        hornState.current.time += dt;
        const p = hornState.current.time / 0.45;
        if (p >= 1) {
          hornState.current.active = false;
          hornRingRef.current.visible = false;
        } else {
          hornRingRef.current.visible = true;
          hornRingRef.current.position.copy(hornState.current.pos);
          const s = 0.8 + p * 6.5;
          hornRingRef.current.scale.set(s, s, 1);
          const hmat = hornRingRef.current.material as THREE.MeshBasicMaterial;
          hmat.opacity = Math.max(0, (1 - p) * 0.9);
        }
      } else {
        hornRingRef.current.visible = false;
      }
    }

    // 2C. Ground Reveal Expanding Wave + Speed Boost Lines
    if (revealRingRef.current) {
      if (revealState.current.active) {
        revealState.current.time += dt;
        const p = revealState.current.time / 1.35;
        if (p >= 1) {
          revealState.current.active = false;
          revealRingRef.current.visible = false;
        } else {
          revealRingRef.current.visible = true;
          revealRingRef.current.position.copy(revealState.current.pos);
          const s = 1 + p * 22;
          revealRingRef.current.scale.set(s, s, 1);
          const rmat = revealRingRef.current.material as THREE.MeshBasicMaterial;
          rmat.opacity = Math.max(0, (1 - p) * 0.78);
        }
      } else {
        revealRingRef.current.visible = false;
      }
    }

    if (speedLineMeshRef.current) {
      const inten = speedState.current.intensity;
      if (inten > 0.05) {
        const headingYaw = Math.atan2(speedState.current.fwd.x, speedState.current.fwd.z);
        for (let i = 0; i < SPEED_LINE_COUNT; i++) {
          const o = speedOffsets[i];
          const phase = ((t * 18 + i * 1.7) % 14) - 7;
          dummy.position.set(
            speedState.current.pos.x + o.rx * 1.15 - speedState.current.fwd.x * phase,
            speedState.current.pos.y + o.ry,
            speedState.current.pos.z + o.rz * 0.45 - speedState.current.fwd.z * phase
          );
          dummy.rotation.set(0, headingYaw, 0);
          dummy.scale.set(0.035, 0.035, 1.8 * inten);
          dummy.updateMatrix();
          speedLineMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      } else {
        for (let i = 0; i < SPEED_LINE_COUNT; i++) {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
          dummy.updateMatrix();
          speedLineMeshRef.current.setMatrixAt(i, dummy.matrix);
        }
      }
      speedLineMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Explosion Sparks
    if (sparkMeshRef.current) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        const s = sparkPool[i];
        if (s.life > 0) {
          s.life -= dt * 1.4;
          s.vel.y -= 24 * dt;
          s.pos.addScaledVector(s.vel, dt);
          if (s.pos.y < 0.15) {
            s.pos.y = 0.15;
            s.vel.y *= -0.35;
          }
          const sc = Math.max(0.01, s.life * 0.28);
          dummy.position.copy(s.pos);
          dummy.rotation.set(t * 8, t * 5, 0);
          dummy.scale.set(sc, sc, sc);
        } else {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      sparkMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Confetti Cannon
    if (confettiMeshRef.current) {
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const c = confettiPool[i];
        if (c.life > 0) {
          c.life -= dt * 0.75;
          c.vel.y -= 11 * dt;
          c.vel.x *= 0.99;
          c.vel.z *= 0.99;
          c.pos.addScaledVector(c.vel, dt);
          c.rot.x += dt * 7;
          c.rot.y += dt * 5;
          dummy.position.copy(c.pos);
          dummy.rotation.copy(c.rot);
          dummy.scale.set(0.24, 0.03, 0.14);
        } else {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        confettiMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      confettiMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Tire Drift Skid Marks
    if (skidMeshRef.current) {
      for (let i = 0; i < SKID_COUNT; i++) {
        const m = skidPool[i];
        if (m.life > 0) {
          m.life -= dt * 0.09;
          const w = Math.max(0.01, Math.min(1, m.life));
          dummy.position.copy(m.pos);
          dummy.rotation.set(-Math.PI / 2, 0, m.yaw);
          dummy.scale.set(0.26 * w, 0.75 * w, 1);
        } else {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        skidMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      skidMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 6. Dynamic Car-Water Splash Droplets & Expanding Ring
    if (splashMeshRef.current) {
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const sp = splashPool[i];
        if (sp.life > 0) {
          sp.life -= dt * 1.3;
          sp.vel.y -= 18 * dt;
          sp.pos.addScaledVector(sp.vel, dt);
          const s = Math.max(0.01, sp.life * 0.28);
          dummy.position.copy(sp.pos);
          dummy.scale.set(s, s, s);
        } else {
          dummy.position.set(0, -40, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        splashMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      splashMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (splashRingRef.current) {
      if (splashRingState.current.active) {
        splashRingState.current.time += dt;
        const prog = splashRingState.current.time / 0.75;
        if (prog >= 1) {
          splashRingState.current.active = false;
          splashRingRef.current.visible = false;
        } else {
          splashRingRef.current.visible = true;
          splashRingRef.current.position.copy(splashRingState.current.pos);
          const rs = 1.2 + prog * 5.8;
          splashRingRef.current.scale.set(rs, rs, 1);
          const mat = splashRingRef.current.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - prog) * 0.72;
        }
      }
    }
  });

  return (
    <>
      {/* Dynamic Weather Instanced Pool */}
      <instancedMesh ref={weatherMeshRef} args={[undefined, undefined, WEATHER_COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={weather === "rain" ? 0.55 : 0.88} />
      </instancedMesh>

      {/* Explosion Sparks */}
      <instancedMesh ref={sparkMeshRef} args={[undefined, undefined, SPARK_COUNT]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial />
      </instancedMesh>

      {/* Confetti Ribbons */}
      <instancedMesh ref={confettiMeshRef} args={[undefined, undefined, CONFETTI_COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial />
      </instancedMesh>

      {/* Tire Drift & Skid Tracks */}
      <instancedMesh ref={skidMeshRef} args={[undefined, undefined, SKID_COUNT]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={theme.isNight ? "#020617" : "#1e293b"} transparent opacity={0.42} />
      </instancedMesh>

      {/* Expanding Shockwave & Horn Sonic Rings */}
      <mesh ref={shockRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.75, 1.0, 40]} />
        <meshBasicMaterial color="#fb923c" transparent opacity={0.85} />
      </mesh>
      <mesh ref={hornRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.8, 1.0, 32]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.88} />
      </mesh>
      <mesh ref={revealRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.82, 1.0, 48]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} />
      </mesh>
      <instancedMesh ref={speedLineMeshRef} args={[undefined, undefined, SPEED_LINE_COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
      </instancedMesh>

      {/* Water Splash Droplets & Dynamic Lake Ring */}
      <instancedMesh ref={splashMeshRef} args={[undefined, undefined, SPLASH_COUNT]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.82} />
      </instancedMesh>
      <mesh ref={splashRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.8, 1.0, 32]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.7} />
      </mesh>
    </>
  );
});
