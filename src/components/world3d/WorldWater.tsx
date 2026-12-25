"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { type WorldThemeConfig } from "./worldThemes";
import { ISLAND_SEA_Y, WATER_BODIES } from "./waterPhysics";

const WATER_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform float uWaveAmp;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float wave = sin(wp.x * 0.18 + uTime * 1.4) * cos(wp.z * 0.16 - uTime * 1.15) * uWaveAmp;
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

    float ripple1 = sin(r * 28.0 - uTime * 2.2 + sin(vWorldPos.x * 0.55 + uTime) * 1.4);
    float ripple2 = sin(vWorldPos.x * 0.5 + vWorldPos.z * 0.42 + uTime * 1.45);
    float shimmer = smoothstep(0.66, 0.98, (ripple1 * 0.5 + ripple2 * 0.5) * 0.5 + 0.5);

    vec3 baseCol = mix(uDeepColor, uShallowColor, smoothstep(0.08, 0.9, r));

    float shoreRing = smoothstep(0.75, 0.96, r) * (0.45 + 0.55 * sin(r * 42.0 - uTime * 2.8));
    float innerFoam = smoothstep(0.89, 0.99, r);
    vec3 col = mix(baseCol, uFoamColor, clamp(shoreRing * 0.42 + innerFoam * 0.72 + shimmer * 0.24, 0.0, 1.0));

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
    // Superellipse coast distance matching waterPhysics.ts getIslandCoastRatio
    float nx = abs(vWorldPos.x) / 158.0;
    float nz = abs(vWorldPos.z) / 158.0;
    float angle = atan(vWorldPos.z, vWorldPos.x);
    float wobble = sin(angle * 5.0) * 0.018 + cos(angle * 3.0) * 0.014;
    float coast = pow(pow(nx, 6.0) + pow(nz, 6.0), 1.0 / 6.0) + wobble;

    float dShore = max(0.0, (coast - 0.96) * 158.0);
    float waveA = sin(vWorldPos.x * 0.12 + uTime * 1.2 + cos(vWorldPos.z * 0.09) * 1.5);
    float waveB = cos(vWorldPos.z * 0.14 - uTime * 1.0 + sin(vWorldPos.x * 0.1) * 1.3);
    float crest = smoothstep(0.64, 0.99, (waveA + waveB) * 0.25 + 0.5);

    float shallowBand = 1.0 - smoothstep(0.0, 28.0, dShore);
    float foam = (1.0 - smoothstep(0.0, 11.0, dShore)) *
      smoothstep(0.28, 0.96, sin(dShore * 1.1 - uTime * 2.2) * 0.5 + 0.5);

    vec3 col = mix(uDeepColor, uShallowColor, shallowBand);
    col = mix(col, uFoamColor, clamp(crest * 0.22 + foam * 0.72, 0.0, 1.0));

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
      const rr = radius * (0.42 + ((i * 37) % 100) / 220);
      return {
        x: Math.cos(a) * rr,
        z: Math.sin(a) * rr,
        s: 0.42 + (i % 3) * 0.14,
        rot: i * 1.2,
        hasLotus: i % 3 === 0,
      };
    });
  }, [radius, count]);

  return (
    <group position={[center[0], -0.055, center[1]]}>
      {pads.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.rot, 0]} scale={[p.s, p.s, p.s]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.85, 14, 0, Math.PI * 1.85]} />
            <meshStandardMaterial color="#15803d" roughness={0.65} />
          </mesh>
          {p.hasLotus && (
            <group position={[0.08, 0.12, 0]}>
              {[0, 1, 2, 3, 4].map((pi) => {
                const pa = (pi / 5) * Math.PI * 2;
                return (
                  <mesh key={pi} position={[Math.cos(pa) * 0.14, 0, Math.sin(pa) * 0.14]} rotation={[0.4, -pa, 0]}>
                    <coneGeometry args={[0.1, 0.26, 4]} />
                    <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.2} roughness={0.4} />
                  </mesh>
                );
              })}
              <mesh position={[0, 0.06, 0]}>
                <sphereGeometry args={[0.08, 6, 6]} />
                <meshBasicMaterial color="#facc15" />
              </mesh>
            </group>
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
    boatRef.current.position.y = 0.08 + Math.sin(t * 1.9) * 0.045;
    boatRef.current.rotation.z = Math.sin(t * 1.5) * 0.03;
    boatRef.current.rotation.x = Math.cos(t * 1.2) * 0.02;
  });

  return (
    <group ref={boatRef} position={[pos[0], 0.08, pos[1]]} rotation={[0, rotY, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.35, 0.42, 3.2]} />
        <meshStandardMaterial color="#92400e" roughness={0.76} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[1.0, 0.22, 2.7]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.26, -0.45]} castShadow>
        <boxGeometry args={[1.2, 0.08, 0.36]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.26, 0.55]} castShadow>
        <boxGeometry args={[1.2, 0.08, 0.36]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
    </group>
  );
}

/**
 * Articulated multi-part Koi Fish with dorsal fin, fluttering pectoral fins,
 * calico/kohaku markings, and sinusoidal swimming tail wag!
 */
function DetailedKoiSchool({
  center,
  radius,
  count = 5,
}: {
  center: [number, number];
  radius: number;
  count?: number;
}) {
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const tailRefs = useRef<(THREE.Group | null)[]>([]);
  const finLRefs = useRef<(THREE.Mesh | null)[]>([]);
  const finRRefs = useRef<(THREE.Mesh | null)[]>([]);

  const fishConfigs = useMemo(() => {
    const palettes: [string, string, string][] = [
      ["#f8fafc", "#ef4444", "#f97316"], // Kohaku Red-White
      ["#f97316", "#facc15", "#ffffff"], // Gold-Orange Koi
      ["#f8fafc", "#0f172a", "#ef4444"], // Sanke Tri-color
      ["#facc15", "#f59e0b", "#fef08a"], // Golden Yamabuki
      ["#fb7185", "#f8fafc", "#e11d48"], // Sakura Koi
    ];
    return Array.from({ length: count }, (_, idx) => {
      const [body, spot, fin] = palettes[idx % palettes.length];
      return {
        speed: (idx % 2 === 0 ? 1 : -1) * (0.28 + (idx % 3) * 0.1),
        rr: radius * (0.28 + ((idx * 23) % 42) / 100),
        phase: (idx / count) * Math.PI * 2,
        scale: 0.72 + (idx % 3) * 0.18,
        body,
        spot,
        fin,
      };
    });
  }, [radius, count]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    fishConfigs.forEach((c, i) => {
      const g = groupRefs.current[i];
      if (!g) return;
      const a = t * c.speed + c.phase;
      const x = center[0] + Math.cos(a) * c.rr;
      const z = center[1] + Math.sin(a) * c.rr;
      g.position.set(x, -0.96 + Math.sin(t * 1.4 + i) * 0.05, z);
      const headingYaw = c.speed > 0 ? -a : -a + Math.PI;
      g.rotation.y = headingYaw + Math.sin(t * 6.0 + i * 1.7) * 0.07;

      const tail = tailRefs.current[i];
      if (tail) tail.rotation.y = Math.sin(t * 7.8 + i * 1.7) * 0.36;
      const fL = finLRefs.current[i];
      const fR = finRRefs.current[i];
      if (fL) fL.rotation.z = 0.2 + Math.sin(t * 5.2 + i) * 0.18;
      if (fR) fR.rotation.z = -0.2 - Math.sin(t * 5.2 + i) * 0.18;
    });
  });

  return (
    <>
      {fishConfigs.map((c, idx) => (
        <group
          key={idx}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
          scale={[c.scale, c.scale, c.scale]}
        >
          {/* Tapered Streamlined Body */}
          <mesh scale={[0.42, 0.36, 1.0]}>
            <sphereGeometry args={[0.55, 12, 10]} />
            <meshStandardMaterial color={c.body} roughness={0.28} metalness={0.12} />
          </mesh>
          {/* Calico Dorsal Color Markings */}
          <mesh position={[0, 0.12, -0.1]} scale={[0.34, 0.22, 0.56]}>
            <sphereGeometry args={[0.48, 10, 8]} />
            <meshStandardMaterial color={c.spot} roughness={0.3} />
          </mesh>
          {/* Tiny Eyes */}
          <mesh position={[0.14, 0.06, 0.42]}>
            <sphereGeometry args={[0.045, 6, 6]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
          <mesh position={[-0.14, 0.06, 0.42]}>
            <sphereGeometry args={[0.045, 6, 6]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
          {/* Dorsal Top Fin Crest */}
          <mesh position={[0, 0.24, -0.05]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.04, 0.26, 0.52]} />
            <meshStandardMaterial color={c.fin} transparent opacity={0.85} roughness={0.35} />
          </mesh>
          {/* Fluttering Pectoral Fins */}
          <mesh
            ref={(el) => {
              finLRefs.current[idx] = el;
            }}
            position={[0.26, -0.04, 0.18]}
            rotation={[0, -0.45, 0.25]}
          >
            <boxGeometry args={[0.34, 0.03, 0.24]} />
            <meshStandardMaterial color={c.fin} transparent opacity={0.8} roughness={0.35} />
          </mesh>
          <mesh
            ref={(el) => {
              finRRefs.current[idx] = el;
            }}
            position={[-0.26, -0.04, 0.18]}
            rotation={[0, 0.45, -0.25]}
          >
            <boxGeometry args={[0.34, 0.03, 0.24]} />
            <meshStandardMaterial color={c.fin} transparent opacity={0.8} roughness={0.35} />
          </mesh>
          {/* Articulated Wagging Caudal Tail Fin */}
          <group
            ref={(el) => {
              tailRefs.current[idx] = el;
            }}
            position={[0, 0, -0.48]}
          >
            <mesh position={[0, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.22, 0.48, 4]} />
              <meshStandardMaterial color={c.fin} transparent opacity={0.88} roughness={0.35} />
            </mesh>
          </group>
        </group>
      ))}
    </>
  );
}

export function WorldWater({ theme }: { theme: WorldThemeConfig }) {
  const lakeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: 0.035 },
      uShallowColor: { value: new THREE.Color("#22d3ee") },
      uDeepColor: { value: new THREE.Color("#0369a1") },
      uFoamColor: { value: new THREE.Color("#e0f2fe") },
      uOpacity: { value: 0.62 },
    }),
    []
  );

  const oceanUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: 0.24 },
      uShallowColor: { value: new THREE.Color("#0ea5e9") },
      uDeepColor: { value: new THREE.Color("#0c4a6e") },
      uFoamColor: { value: new THREE.Color("#f0f9ff") },
    }),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    lakeUniforms.uTime.value += dt;
    oceanUniforms.uTime.value += dt;

    lakeUniforms.uShallowColor.value.set(
      theme.isNight ? "#0284c7" : theme.id === "sunset" ? "#0891b2" : "#22d3ee"
    );
    lakeUniforms.uDeepColor.value.set(theme.isNight ? "#0c192c" : "#0369a1");
    lakeUniforms.uFoamColor.value.set(
      theme.isNight ? "#7dd3fc" : theme.id === "sunset" ? "#ffedd5" : "#e0f2fe"
    );

    oceanUniforms.uShallowColor.value.set(
      theme.isNight ? "#075985" : theme.id === "sunset" ? "#0e7490" : "#0ea5e9"
    );
    oceanUniforms.uDeepColor.value.set(theme.isNight ? "#020617" : "#0c4a6e");
    oceanUniforms.uFoamColor.value.set(
      theme.isNight ? "#38bdf8" : theme.id === "sunset" ? "#fed7aa" : "#f0f9ff"
    );
  });

  return (
    <>
      {/* Endless Animated Ocean Surrounding the Entire Natural Sloping Island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ISLAND_SEA_Y, 0]}>
        <planeGeometry args={[1200, 1200, 48, 48]} />
        <shaderMaterial
          vertexShader={WATER_VERT}
          fragmentShader={OCEAN_FRAG}
          uniforms={oceanUniforms}
          transparent
        />
      </mesh>

      {/* Render ALL 4 Real Lakes (1 Big Lagoon + 3 Scenic Lakes) from shared WATER_BODIES */}
      {WATER_BODIES.map((lk) => (
        <group key={lk.id}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[lk.x, lk.surfaceY, lk.z]}>
            <circleGeometry args={[lk.radius, 56]} />
            <shaderMaterial
              vertexShader={WATER_VERT}
              fragmentShader={LAKE_FRAG}
              uniforms={lakeUniforms}
              transparent
              depthWrite={false}
            />
          </mesh>
          {/* Shoreline accent boulders */}
          {[0, 1.3, 2.7, 4.1, 5.2].map((ang, bi) => (
            <mesh
              key={bi}
              position={[
                lk.x + Math.cos(ang) * (lk.radius + 0.6),
                0.22,
                lk.z + Math.sin(ang) * (lk.radius + 0.6),
              ]}
              castShadow
              receiveShadow
            >
              <dodecahedronGeometry args={[0.78 + (bi % 2) * 0.25, 0]} />
              <meshStandardMaterial color="#64748b" roughness={0.92} />
            </mesh>
          ))}
          <LilyPadsAndLotus
            center={[lk.x, lk.z]}
            radius={lk.radius * 0.85}
            count={lk.id === "whisper" ? 13 : 9}
          />
          <DetailedKoiSchool
            center={[lk.x, lk.z]}
            radius={lk.radius * 0.78}
            count={lk.id === "whisper" ? 7 : 5}
          />
        </group>
      ))}

      {/* Grand Whisper Lagoon Timber Fishing Pier & Bobbing Rowboat */}
      <group position={[-46, 0.22, -62.5]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.22, 8.2]} />
          <meshStandardMaterial color="#78350f" roughness={0.85} />
        </mesh>
        {[-1.4, 1.4].map((px) =>
          [-3.4, 0, 3.4].map((pz) => (
            <mesh key={`${px}-${pz}`} position={[px, -0.25, pz]} castShadow>
              <cylinderGeometry args={[0.14, 0.16, 1.0, 8]} />
              <meshStandardMaterial color="#451a03" roughness={0.9} />
            </mesh>
          ))
        )}
      </group>
      <BobbingRowboat pos={[-39.5, -70.0]} rotY={0.65} />

      {/* Emerald Lotus Lake Viewing Deck */}
      <mesh position={[35.5, 0.22, 72.5]} rotation={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.24, 2.8]} />
        <meshStandardMaterial color="#92400e" roughness={0.82} />
      </mesh>
    </>
  );
}
