"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { type WorldThemeConfig } from "./worldThemes";

const WATER_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform float uWaveAmp;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float wave = sin(wp.x * 0.22 + uTime * 1.4) * cos(wp.z * 0.19 - uTime * 1.1) * uWaveAmp;
    wp.y += wave;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const LAKE_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform float uOpacity;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);

    // Subtle concentric + scrolling wind ripples inspired by folio-2025 WaterSurface
    float ripple1 = sin(r * 26.0 - uTime * 2.2 + sin(vWorldPos.x * 0.6 + uTime) * 1.4);
    float ripple2 = sin(vWorldPos.x * 0.55 + vWorldPos.z * 0.42 + uTime * 1.5);
    float shimmer = smoothstep(0.68, 0.98, (ripple1 * 0.5 + ripple2 * 0.5) * 0.5 + 0.5);

    // Animated shallow-to-deep tint
    vec3 baseCol = mix(uDeepColor, uShallowColor, smoothstep(0.05, 0.88, r));

    // Crisp shoreline foam rings pulsing against the sandy bank
    float shoreRing = smoothstep(0.76, 0.96, r) * (0.45 + 0.55 * sin(r * 42.0 - uTime * 3.0));
    float innerFoam = smoothstep(0.88, 0.99, r);
    vec3 col = mix(baseCol, uFoamColor, clamp(shoreRing * 0.42 + innerFoam * 0.72 + shimmer * 0.26, 0.0, 1.0));

    gl_FragColor = vec4(col, uOpacity);
  }
`;

const OCEAN_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;

  void main() {
    // Distance outside the square +-160m coastal island footprint
    vec2 d = max(abs(vWorldPos.xz) - vec2(159.0), 0.0);
    float distFromShore = length(d);

    float waveA = sin(vWorldPos.x * 0.14 + uTime * 1.25 + cos(vWorldPos.z * 0.09) * 1.5);
    float waveB = cos(vWorldPos.z * 0.16 - uTime * 1.05 + sin(vWorldPos.x * 0.11) * 1.3);
    float crest = smoothstep(0.65, 0.99, (waveA + waveB) * 0.25 + 0.5);

    float shoreBand = 1.0 - smoothstep(0.0, 26.0, distFromShore);
    float foamLine = (1.0 - smoothstep(0.0, 10.5, distFromShore)) *
      smoothstep(0.25, 0.95, sin(distFromShore * 1.1 - uTime * 2.2) * 0.5 + 0.5);

    vec3 col = mix(uDeepColor, uShallowColor, shoreBand);
    col = mix(col, uFoamColor, clamp(crest * 0.22 + foamLine * 0.65, 0.0, 1.0));

    gl_FragColor = vec4(col, 0.96);
  }
`;

function LilyPadsAndLotus({
  center,
  radius,
  count = 10,
}: {
  center: [number, number];
  radius: number;
  count?: number;
}) {
  const pads = useMemo(() => {
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + (i % 3) * 0.28;
      const rr = radius * (0.35 + ((i * 37) % 100) / 210);
      return {
        x: Math.cos(a) * rr,
        z: Math.sin(a) * rr,
        s: 0.45 + (i % 3) * 0.16,
        rot: i * 1.2,
        hasLotus: i % 3 === 0,
      };
    });
  }, [radius, count]);

  return (
    <group position={[center[0], 0.075, center[1]]}>
      {pads.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.rot, 0]} scale={[p.s, p.s, p.s]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.9, 14, 0, Math.PI * 1.85]} />
            <meshStandardMaterial color="#15803d" roughness={0.65} />
          </mesh>
          {p.hasLotus && (
            <mesh position={[0.1, 0.16, 0]}>
              <dodecahedronGeometry args={[0.28, 0]} />
              <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.22} roughness={0.4} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function BobbingRowboat({ pos, rotY }: { pos: [number, number]; rotY: number }) {
  const boatRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!boatRef.current) return;
    const t = state.clock.elapsedTime;
    boatRef.current.position.y = 0.22 + Math.sin(t * 1.9) * 0.05;
    boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.035;
    boatRef.current.rotation.x = Math.cos(t * 1.2) * 0.025;
  });

  return (
    <group ref={boatRef} position={[pos[0], 0.22, pos[1]]} rotation={[0, rotY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.42, 3.0]} />
        <meshStandardMaterial color="#92400e" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.95, 0.24, 2.5]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.25, -0.35]} castShadow>
        <boxGeometry args={[1.15, 0.08, 0.34]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.25, 0.55]} castShadow>
        <boxGeometry args={[1.15, 0.08, 0.34]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
    </group>
  );
}

function SwimmingKoiGroup({ center, radius }: { center: [number, number]; radius: number }) {
  const fishRefs = useRef<(THREE.Group | null)[]>([]);
  const configs = useMemo(
    () => [
      { speed: 0.48, rr: radius * 0.45, phase: 0, col: "#f97316" },
      { speed: -0.38, rr: radius * 0.58, phase: 2.1, col: "#facc15" },
      { speed: 0.42, rr: radius * 0.32, phase: 4.3, col: "#ef4444" },
      { speed: -0.52, rr: radius * 0.48, phase: 1.0, col: "#f8fafc" },
    ],
    [radius]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    configs.forEach((c, idx) => {
      const g = fishRefs.current[idx];
      if (!g) return;
      const a = t * c.speed + c.phase;
      g.position.set(
        center[0] + Math.cos(a) * c.rr,
        0.04,
        center[1] + Math.sin(a) * c.rr
      );
      g.rotation.y = c.speed > 0 ? -a : -a + Math.PI;
    });
  });

  return (
    <>
      {configs.map((c, idx) => (
        <group
          key={idx}
          ref={(el) => {
            fishRefs.current[idx] = el;
          }}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <capsuleGeometry args={[0.14, 0.45, 4, 8]} />
            <meshBasicMaterial color={c.col} />
          </mesh>
        </group>
      ))}
    </>
  );
}

export function WorldWater({ theme }: { theme: WorldThemeConfig }) {
  const lakeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: 0.04 },
      uShallowColor: { value: new THREE.Color(theme.isNight ? "#0369a1" : "#06b6d4") },
      uDeepColor: { value: new THREE.Color(theme.isNight ? "#082f49" : "#0369a1") },
      uFoamColor: { value: new THREE.Color(theme.isNight ? "#7dd3fc" : "#e0f2fe") },
      uOpacity: { value: 0.92 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const oceanUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: 0.25 },
      uShallowColor: { value: new THREE.Color(theme.isNight ? "#0284c7" : "#0ea5e9") },
      uDeepColor: { value: new THREE.Color(theme.isNight ? "#020617" : "#0c4a6e") },
      uFoamColor: { value: new THREE.Color(theme.isNight ? "#38bdf8" : "#f0f9ff") },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    lakeUniforms.uTime.value += dt;
    oceanUniforms.uTime.value += dt;

    lakeUniforms.uShallowColor.value.set(theme.isNight ? "#0284c7" : theme.id === "sunset" ? "#0891b2" : "#22d3ee");
    lakeUniforms.uDeepColor.value.set(theme.isNight ? "#0c192c" : "#0369a1");
    lakeUniforms.uFoamColor.value.set(theme.isNight ? "#7dd3fc" : theme.id === "sunset" ? "#ffedd5" : "#e0f2fe");

    oceanUniforms.uShallowColor.value.set(theme.isNight ? "#075985" : theme.id === "sunset" ? "#0e7490" : "#0ea5e9");
    oceanUniforms.uDeepColor.value.set(theme.isNight ? "#020617" : "#0c4a6e");
    oceanUniforms.uFoamColor.value.set(theme.isNight ? "#38bdf8" : theme.id === "sunset" ? "#fed7aa" : "#f0f9ff");
  });

  return (
    <>
      {/* Endless Coastal Ocean surrounding the +-160m Island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
        <planeGeometry args={[920, 920, 40, 40]} />
        <shaderMaterial
          vertexShader={WATER_VERT}
          fragmentShader={OCEAN_FRAG}
          uniforms={oceanUniforms}
          transparent
        />
      </mesh>

      {/* Sandy Beach Perimeter Skirt framing the +-160m Island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]} receiveShadow>
        <ringGeometry args={[158, 178, 4]} />
        <meshStandardMaterial color={theme.isNight ? "#475569" : "#d6b384"} roughness={0.95} />
      </mesh>
      {[
        { pos: [0, -0.22, -162] as [number, number, number], size: [332, 0.36, 10] as [number, number, number] },
        { pos: [0, -0.22, 162] as [number, number, number], size: [332, 0.36, 10] as [number, number, number] },
        { pos: [-162, -0.22, 0] as [number, number, number], size: [10, 0.36, 332] as [number, number, number] },
        { pos: [162, -0.22, 0] as [number, number, number], size: [10, 0.36, 332] as [number, number, number] },
      ].map((bank, i) => (
        <mesh key={`bank-${i}`} position={bank.pos} receiveShadow>
          <boxGeometry args={bank.size} />
          <meshStandardMaterial color={theme.isNight ? "#334155" : "#d6b384"} roughness={0.95} />
        </mesh>
      ))}

      {/* 1. NW WHISPER LAKE [-42, -78] R = 14m */}
      <group position={[-42, 0, -78]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
          <circleGeometry args={[15.6, 56]} />
          <meshStandardMaterial color={theme.isNight ? "#475569" : "#d6b384"} roughness={0.92} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <circleGeometry args={[14.0, 56]} />
          <shaderMaterial
            vertexShader={WATER_VERT}
            fragmentShader={LAKE_FRAG}
            uniforms={lakeUniforms}
            transparent
          />
        </mesh>
        {/* Lakeside Timber Pier */}
        <group position={[0, 0.24, 13.5]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[3.4, 0.22, 7.6]} />
            <meshStandardMaterial color="#78350f" roughness={0.85} />
          </mesh>
          {[-1.4, 1.4].map((px) =>
            [-3.2, 0, 3.2].map((pz) => (
              <mesh key={`${px}-${pz}`} position={[px, -0.18, pz]} castShadow>
                <cylinderGeometry args={[0.14, 0.16, 0.85, 8]} />
                <meshStandardMaterial color="#451a03" roughness={0.9} />
              </mesh>
            ))
          )}
        </group>
        {/* Shoreline Boulders */}
        {[
          [-13.5, -5], [-10, -11.5], [11.5, -9], [14.2, 2.2], [-14.2, 5.5],
        ].map(([rx, rz], idx) => (
          <mesh key={idx} position={[rx, 0.45, rz]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.85 + (idx % 3) * 0.28, 0]} />
            <meshStandardMaterial color="#64748b" roughness={0.92} />
          </mesh>
        ))}
      </group>
      <LilyPadsAndLotus center={[-42, -78]} radius={12.0} count={11} />
      <BobbingRowboat pos={[-35.5, -73.0]} rotY={0.65} />

      {/* 2. SE EMERALD LOTUS & KOI POND [44, 76] R = 11.5m */}
      <group position={[44, 0, 76]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
          <circleGeometry args={[12.9, 48]} />
          <meshStandardMaterial color={theme.isNight ? "#475569" : "#d6b384"} roughness={0.92} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <circleGeometry args={[11.5, 48]} />
          <shaderMaterial
            vertexShader={WATER_VERT}
            fragmentShader={LAKE_FRAG}
            uniforms={lakeUniforms}
            transparent
          />
        </mesh>
        {/* Viewing Deck */}
        <mesh position={[-9.5, 0.22, -4.5]} rotation={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.24, 2.8]} />
          <meshStandardMaterial color="#92400e" roughness={0.82} />
        </mesh>
        {[
          [11.0, -4.2], [8.5, 8.6], [-8.0, 9.2], [10.6, 3.0],
        ].map(([rx, rz], idx) => (
          <mesh key={idx} position={[rx, 0.4, rz]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.78 + (idx % 2) * 0.25, 0]} />
            <meshStandardMaterial color="#64748b" roughness={0.92} />
          </mesh>
        ))}
      </group>
      <LilyPadsAndLotus center={[44, 76]} radius={9.8} count={9} />
      <SwimmingKoiGroup center={[44, 76]} radius={8.5} />
    </>
  );
}
