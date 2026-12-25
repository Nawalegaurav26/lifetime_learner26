"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { type WorldThemeConfig } from "./worldThemes";
import { CURVED_ROAD_SPECS } from "./CurvedRoads";
import {
  getIslandCoastRatio,
  ISLAND_HALF_EXTENT,
  UPHILL_HILLS,
  WATER_BODIES,
} from "./waterPhysics";

// Fine, dense manicured meadow grass: 92×92 looping tufts × 3 curved 2-segment blades = 25,392 blades in 1 draw call!
const GRID_SUBDIV = 92;
const BLADES_PER_TUFT = 3;
const PATCH_SIZE = 56.0;
const TRAIL_COUNT = 24;

// Encode up to 8 hills as uniforms so GLSL vertex shader matches waterPhysics.ts getTerrainHeight() verbatim!
const MAX_HILLS = 6;
const MAX_LAKES = 4;

const GRASS_VERT = /* glsl */ `
  attribute float aRand;
  attribute vec2 aBladeInfo; // x = heightT (0 base, 0.5 mid, 1.0 tip), y = sideSign (-1, 0, 1)
  attribute float aYaw;      // fixed blade fan angle inside tuft

  uniform float uTime;
  uniform vec2 uCenter;
  uniform float uSize;
  uniform float uBladeWidth;
  uniform float uBladeHeight;
  uniform sampler2D uMask;
  uniform vec2 uCarPos;
  uniform vec4 uTrail[${TRAIL_COUNT}];
  uniform vec4 uHills[${MAX_HILLS}]; // x, z, radius, height
  uniform vec4 uLakes[${MAX_LAKES}]; // x, z, radius, depth
  uniform float uIslandHalf;

  varying float vTip;
  varying float vMask;
  varying float vFlat;
  varying float vWave;
  varying float vRand;

  float sstep(float e0, float e1, float x) {
    float t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  float sampleTerrainY(vec2 xz) {
    float h = 0.0;
    for (int i = 0; i < ${MAX_LAKES}; i++) {
      vec4 lk = uLakes[i];
      if (lk.z > 0.0) {
        float d = length(xz - lk.xy);
        if (d < lk.z * 1.15) {
          float f = 1.0 - sstep(lk.z * 0.45, lk.z * 1.05, d);
          h = min(h, -lk.w * f);
        }
      }
    }
    if (h >= -0.01) {
      float hillH = 0.0;
      for (int i = 0; i < ${MAX_HILLS}; i++) {
        vec4 hl = uHills[i];
        if (hl.z > 0.0) {
          float d = length(xz - hl.xy);
          if (d < hl.z) {
            float t = 1.0 - sstep(0.0, hl.z, d);
            hillH += hl.w * t * t;
          }
        }
      }
      if (hillH > 0.001) {
        float r = length(xz);
        float trackClear = sstep(106.0, 113.0, r) * (1.0 - sstep(130.0, 138.0, r));
        float aveClear = (1.0 - sstep(5.0, 11.0, abs(xz.x))) + (1.0 - sstep(5.0, 11.0, abs(xz.y)));
        float flatMask = max(0.0, 1.0 - min(1.0, trackClear + aveClear));
        h += hillH * flatMask;
      }
    }
    float nx = abs(xz.x) / uIslandHalf;
    float nz = abs(xz.y) / uIslandHalf;
    float ang = atan(xz.y, xz.x);
    float wobble = sin(ang * 5.0) * 0.018 + cos(ang * 3.0) * 0.014;
    float coast = pow(pow(nx, 6.0) + pow(nz, 6.0), 1.0 / 6.0) + wobble;
    if (coast > 0.962) {
      h -= sstep(0.962, 1.06, coast) * 2.4;
    }
    return h;
  }

  void main() {
    vec2 basePos = position.xz;

    // Looping world-locked mod grid centered smoothly on the car
    vec2 offset = mod(basePos - uCenter + uSize * 0.5, uSize) - uSize * 0.5;
    vec2 worldXZ = uCenter + offset;

    // Sample high-res 512×512 mask (0 = road/ramp/lake/beach/pad/building, 1 = meadow)
    vec2 maskUv = (worldXZ + 160.0) / 320.0;
    float maskVal = texture2D(uMask, maskUv).r;
    float terrainY = sampleTerrainY(worldXZ);

    // Real-time flattening from car chassis + wheel trail memory (Tracks.js inspired!)
    float flatten = 0.0;
    vec2 bendDir = vec2(0.0);

    vec2 toCar = worldXZ - uCarPos;
    float dCar = length(toCar);
    if (dCar < 2.45) {
      float f = 1.0 - smoothstep(0.65, 2.45, dCar);
      flatten = max(flatten, f);
      bendDir += normalize(toCar + vec2(0.001)) * f;
    }

    for (int i = 0; i < ${TRAIL_COUNT}; i++) {
      vec4 tr = uTrail[i];
      if (tr.z > 0.01) {
        vec2 dVec = worldXZ - tr.xy;
        float dist = length(dVec);
        if (dist < 2.0) {
          float f = (1.0 - smoothstep(0.45, 2.0, dist)) * tr.z;
          flatten = max(flatten, f);
          bendDir += normalize(dVec + vec2(0.001)) * f * 0.72;
        }
      }
    }

    float hT = aBladeInfo.x;      // 0 = root, 0.5 = mid, 1.0 = tip
    float sideSign = aBladeInfo.y;
    float bendPow = hT * hT;      // Natural graceful curved arch from base to tip

    // Fan direction in XZ plane for 3D tuft volume from every camera angle
    vec2 fanDir = vec2(cos(aYaw), sin(aYaw));
    vec2 bladeRight = vec2(-fanDir.y, fanDir.x);

    float hScale = (0.62 + aRand * 0.62) * smoothstep(0.18, 0.65, maskVal);
    float bladeLen = uBladeHeight * hScale * mix(1.0, 0.14, flatten);
    float widthTaper = (1.0 - hT * 0.88) * uBladeWidth * smoothstep(0.18, 0.65, maskVal);

    // Rolling diagonal wind wave sweeping across the island meadow
    float windPhase = worldXZ.x * 0.075 + worldXZ.y * 0.055 - uTime * 1.65;
    float gust = sin(windPhase) * 0.5 + 0.5;
    float swayAmp = (0.14 + gust * 0.24) * hScale;
    vec2 windDir = normalize(vec2(0.82, 0.57));
    float micro = sin(uTime * 3.1 + worldXZ.x * 0.35 + aRand * 6.28) * 0.08;

    // Arch blade slightly outward naturally + push with wind + bend away from car tires
    vec2 naturalLean = fanDir * (0.17 * hScale);
    vec2 dispXZ = (naturalLean + windDir * (swayAmp + micro) + bendDir * 0.78) * bendPow;

    // Slightly tuck root inside terrain (-0.03) so curved blades never float on slopes
    float yOffset = -0.03 + hT * bladeLen * (1.0 - 0.12 * bendPow * (0.5 + gust));

    vec3 finalPos = vec3(
      worldXZ.x + bladeRight.x * sideSign * widthTaper + fanDir.x * 0.07 + dispXZ.x,
      terrainY + yOffset,
      worldXZ.y + bladeRight.y * sideSign * widthTaper + fanDir.y * 0.07 + dispXZ.y
    );

    if (maskVal < 0.2 || terrainY < -0.04) {
      finalPos.y = -25.0;
    }

    vTip = hT;
    vMask = maskVal;
    vFlat = flatten;
    vWave = gust;
    vRand = aRand;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 1.0);
  }
`;

const GRASS_FRAG = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uMidColor;
  uniform vec3 uTipColor;
  uniform vec3 uWaveColor;
  uniform vec3 uFlatTint;

  varying float vTip;
  varying float vMask;
  varying float vFlat;
  varying float vWave;
  varying float vRand;

  void main() {
    if (vMask < 0.2) discard;

    // Lush base-to-mid-to-tip botanical gradient + slight per-tuft color variation
    vec3 lower = mix(uBaseColor, uMidColor, smoothstep(0.0, 0.55, vTip));
    vec3 col = mix(lower, uTipColor, smoothstep(0.42, 1.0, vTip));

    // Rolling sunlit diagonal wind wave highlight sweeping across blade tips
    col = mix(col, uWaveColor, vWave * smoothstep(0.35, 1.0, vTip) * 0.36);

    // Subtle organic meadow warmth variation
    col *= (0.9 + vRand * 0.22);

    // Tire track darkening / slight warm olive compression
    col = mix(col, uFlatTint, vFlat * 0.38);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createWorldGrassMaskTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const toPx = (v: number) => ((v + 160) / 320) * size;
  const rPx = (r: number) => (r / 320) * size;

  // White = lush meadow grass enabled
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  // Exclude outer coastal sandy beach rim and sea using exact superellipse ratio
  const imgData = ctx.getImageData(0, 0, size, size);
  const d = imgData.data;
  for (let py = 0; py < size; py++) {
    const wz = (py / size) * 320 - 160;
    for (let px = 0; px < size; px++) {
      const wx = (px / size) * 320 - 160;
      const coast = getIslandCoastRatio(wx, wz);
      if (coast > 0.915) {
        const idx = (py * size + px) * 4;
        d[idx] = 0;
        d[idx + 1] = 0;
        d[idx + 2] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);

  ctx.fillStyle = "#000000";
  ctx.strokeStyle = "#000000";

  // Main Cross Avenues
  ctx.fillRect(toPx(-6.8), 0, rPx(13.6), size);
  ctx.fillRect(0, toPx(-6.8), size, rPx(13.6));

  // Central Plaza & Inner Campus Ring (R=36)
  ctx.beginPath();
  ctx.arc(toPx(0), toPx(0), rPx(15.2), 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = rPx(9.2);
  ctx.beginPath();
  ctx.arc(toPx(0), toPx(0), rPx(36), 0, Math.PI * 2);
  ctx.stroke();

  // Outer Pune GP Track (R=115..129)
  ctx.lineWidth = rPx(19.5);
  ctx.beginPath();
  ctx.arc(toPx(0), toPx(0), rPx(122), 0, Math.PI * 2);
  ctx.stroke();

  // Curved Scenic Parkways
  CURVED_ROAD_SPECS.forEach((road) => {
    const curve = new THREE.CatmullRomCurve3(road.points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const pts = curve.getPoints(44);
    ctx.lineWidth = rPx(road.width + 2.8);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(toPx(p.x), toPx(p.z));
      else ctx.lineTo(toPx(p.x), toPx(p.z));
    });
    ctx.stroke();
  });

  // ALL 4 Lakes + Sandy Shoreline Beaches
  WATER_BODIES.forEach((w) => {
    ctx.beginPath();
    ctx.arc(toPx(w.x), toPx(w.z), rPx(w.radius + 3.2), 0, Math.PI * 2);
    ctx.fill();
  });

  // Floor Trigger Pads, Whisper Camp, AI Core, Fountain & Social Link Pads (ZERO grass poking through any pill!)
  [
    [0, 0, 5.2],       // Central Plaza Fountain
    [-31, -49, 5.5],   // Whisper Camp trigger
    [-35, -54, 4.2],   // Bonfire ring
    [-46, -62.5, 5.5], // Pier approach
    [-23, -84, 5.5],   // Guestbook LED Board apron
    [-14, 68, 4.2],    // GitHub
    [14, 68, 4.2],     // LinkedIn
    [18, 76, 4.2],     // Resume PDF
    [14, 56, 4.2],     // Email / Ping
    [18, -13.5, 3.8],  // AI Core Pad
    [41, -55, 3.8],    // Reset Pins Pad
    [64, 40, 4.0],     // Explode Pad
    [64, 48, 3.6],     // Rebuild Pad
    [66, -49, 5.8],    // Coding Lab Pad
    [-46, 67, 4.8],    // Chill Villa Pad
  ].forEach(([px, pz, rad]) => {
    ctx.beginPath();
    ctx.arc(toPx(px), toPx(pz), rPx(rad), 0, Math.PI * 2);
    ctx.fill();
  });

  // Buildings, Activities, Landmarks & ALL 4 Stunt Ramps (with generous cleared aprons!)
  const rects: [number, number, number, number][] = [
    [0, -82.5, 16, 12],
    [82.5, 0, 12, 16],
    [-82.5, 0, 12, 16],
    [0, 82.5, 16, 12],
    [-34, 87.5, 14, 10],
    [74, -56, 15, 13],
    [46, -62, 10, 26],   // Extended 22m Bowling Alley
    [-54, 74, 15, 13],
    [-78, 42, 24, 17],
    [74, 48, 36, 30],
    [-132, 132, 24, 24],
    [132, 132, 22, 22],
    [-132, -132, 22, 22],
    [132, -132, 28, 28],
    // ALL 4 Jump Ramps (generous footprints so ZERO grass grows through any ramp deck!)
    [24, -62, 9.6, 14.5],
    [-24, -62, 9.6, 14.5],
    [44, 24, 14.0, 9.6],
    [-24, 52, 9.6, 13.5],
  ];
  rects.forEach(([cx, cz, w, h]) => {
    ctx.fillRect(toPx(cx - w / 2), toPx(cz - h / 2), rPx(w), rPx(h));
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export function WorldGrass({
  theme,
  carPosRef,
}: {
  theme: WorldThemeConfig;
  carPosRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const maskTex = useMemo(() => createWorldGrassMaskTexture(), []);
  const trailBuf = useMemo(
    () => Array.from({ length: TRAIL_COUNT }, () => new THREE.Vector4(0, 0, 0, 0)),
    []
  );
  const trailIdxRef = useRef(0);
  const lastStampPos = useRef(new THREE.Vector2(999, 999));

  const hillUniforms = useMemo(() => {
    const arr = Array.from({ length: MAX_HILLS }, () => new THREE.Vector4(0, 0, 0, 0));
    UPHILL_HILLS.slice(0, MAX_HILLS).forEach((hl, i) => {
      arr[i].set(hl.x, hl.z, hl.radius, hl.height);
    });
    return arr;
  }, []);

  const lakeUniforms = useMemo(() => {
    const arr = Array.from({ length: MAX_LAKES }, () => new THREE.Vector4(0, 0, 0, 0));
    WATER_BODIES.slice(0, MAX_LAKES).forEach((lk, i) => {
      arr[i].set(lk.x, lk.z, lk.radius, lk.depth);
    });
    return arr;
  }, []);

  // Build 1 curved 2-segment blade × 3 fanned blades per tuft across GRID_SUBDIV × GRID_SUBDIV grid
  const geometry = useMemo(() => {
    const tuftCount = GRID_SUBDIV * GRID_SUBDIV;
    // Per blade: 5 vertices, 3 triangles (9 indices):
    // v0: base left (0, -1), v1: base right (0, 1), v2: mid left (0.52, -0.62), v3: mid right (0.52, 0.62), v4: tip (1.0, 0)
    const vertsPerBlade = 5;
    const trisPerBlade = 3;
    const totalVerts = tuftCount * BLADES_PER_TUFT * vertsPerBlade;
    const totalIndices = tuftCount * BLADES_PER_TUFT * trisPerBlade * 3;

    const positions = new Float32Array(totalVerts * 3);
    const rands = new Float32Array(totalVerts);
    const bladeInfo = new Float32Array(totalVerts * 2);
    const yaws = new Float32Array(totalVerts);
    const indices = new Uint32Array(totalIndices);

    const cell = PATCH_SIZE / GRID_SUBDIV;
    let seed = 107;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const localInfo: [number, number][] = [
      [0.0, -1.0],
      [0.0, 1.0],
      [0.52, -0.65],
      [0.52, 0.65],
      [1.0, 0.0],
    ];

    let vCursor = 0;
    let iCursor = 0;
    for (let ix = 0; ix < GRID_SUBDIV; ix++) {
      for (let iz = 0; iz < GRID_SUBDIV; iz++) {
        const px = (ix / GRID_SUBDIV - 0.5) * PATCH_SIZE + (rand() - 0.5) * cell * 0.92;
        const pz = (iz / GRID_SUBDIV - 0.5) * PATCH_SIZE + (rand() - 0.5) * cell * 0.92;
        const baseYaw = rand() * Math.PI * 2;
        const tuftRand = rand();

        for (let b = 0; b < BLADES_PER_TUFT; b++) {
          const yaw = baseYaw + (b / BLADES_PER_TUFT) * Math.PI * 2 + (rand() - 0.5) * 0.55;
          const bRand = (tuftRand + rand() * 0.45) % 1.0;
          const vBase = vCursor;

          for (let lv = 0; lv < vertsPerBlade; lv++) {
            const p3 = vCursor * 3;
            positions[p3] = px;
            positions[p3 + 1] = 0;
            positions[p3 + 2] = pz;

            rands[vCursor] = bRand;
            const b2 = vCursor * 2;
            bladeInfo[b2] = localInfo[lv][0];
            bladeInfo[b2 + 1] = localInfo[lv][1];
            yaws[vCursor] = yaw;
            vCursor++;
          }

          indices[iCursor++] = vBase + 0;
          indices[iCursor++] = vBase + 1;
          indices[iCursor++] = vBase + 2;
          indices[iCursor++] = vBase + 1;
          indices[iCursor++] = vBase + 3;
          indices[iCursor++] = vBase + 2;
          indices[iCursor++] = vBase + 2;
          indices[iCursor++] = vBase + 3;
          indices[iCursor++] = vBase + 4;
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rands, 1));
    geo.setAttribute("aBladeInfo", new THREE.BufferAttribute(bladeInfo, 2));
    geo.setAttribute("aYaw", new THREE.BufferAttribute(yaws, 1));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 420);
    return geo;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCenter: { value: new THREE.Vector2(0, 13) },
      uSize: { value: PATCH_SIZE },
      uBladeWidth: { value: 0.068 },
      uBladeHeight: { value: 0.27 },
      uMask: { value: maskTex },
      uCarPos: { value: new THREE.Vector2(0, 13) },
      uTrail: { value: trailBuf },
      uHills: { value: hillUniforms },
      uLakes: { value: lakeUniforms },
      uIslandHalf: { value: ISLAND_HALF_EXTENT },
      uBaseColor: { value: new THREE.Color("#1f4d18") },
      uMidColor: { value: new THREE.Color("#4f8f22") },
      uTipColor: { value: new THREE.Color("#a3d938") },
      uWaveColor: { value: new THREE.Color("#d9f99d") },
      uFlatTint: { value: new THREE.Color("#6b8c23") },
    }),
    [maskTex, trailBuf, hillUniforms, lakeUniforms]
  );

  useEffect(() => {
    if (theme.id === "sunset") {
      uniforms.uBaseColor.value.set("#5c3a14");
      uniforms.uMidColor.value.set("#b45309");
      uniforms.uTipColor.value.set("#fbbf24");
      uniforms.uWaveColor.value.set("#fef08a");
      uniforms.uFlatTint.value.set("#78350f");
    } else if (theme.isNight) {
      uniforms.uBaseColor.value.set("#0b262c");
      uniforms.uMidColor.value.set("#0f5156");
      uniforms.uTipColor.value.set("#2dd4bf");
      uniforms.uWaveColor.value.set("#99f6e4");
      uniforms.uFlatTint.value.set("#115e59");
    } else if (theme.id === "alpine") {
      uniforms.uBaseColor.value.set("#14452f");
      uniforms.uMidColor.value.set("#1f7a4c");
      uniforms.uTipColor.value.set("#4ade80");
      uniforms.uWaveColor.value.set("#bbf7d0");
      uniforms.uFlatTint.value.set("#3f6212");
    } else {
      // Rich Zelda/Bruno-inspired lush sunlit meadow greens!
      uniforms.uBaseColor.value.set("#1f4d18");
      uniforms.uMidColor.value.set("#4f8f22");
      uniforms.uTipColor.value.set("#a3d938");
      uniforms.uWaveColor.value.set("#dcfce7");
      uniforms.uFlatTint.value.set("#556b2f");
    }
  }, [theme, uniforms]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    uniforms.uTime.value += dt;

    const cx = carPosRef.current.x;
    const cz = carPosRef.current.z;
    uniforms.uCenter.value.set(cx, cz);
    uniforms.uCarPos.value.set(cx, cz);

    for (let i = 0; i < TRAIL_COUNT; i++) {
      if (trailBuf[i].z > 0) {
        trailBuf[i].z = Math.max(0, trailBuf[i].z - dt * 0.11);
      }
    }

    if (Math.hypot(cx - lastStampPos.current.x, cz - lastStampPos.current.y) > 1.35) {
      lastStampPos.current.set(cx, cz);
      const slot = trailBuf[trailIdxRef.current % TRAIL_COUNT];
      slot.set(cx, cz, 1.0, 0);
      trailIdxRef.current++;
    }
  });

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={GRASS_VERT}
        fragmentShader={GRASS_FRAG}
        uniforms={uniforms}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
