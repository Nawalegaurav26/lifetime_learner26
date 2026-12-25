"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { createAsphaltPBR } from "./proceduralTextures";

export interface CurvedRoadSpec {
  id: string;
  width: number;
  points: [number, number][];
}

// Smooth S-curved scenic parkways replacing rigid straight 45° diagonal strips
export const CURVED_ROAD_SPECS: CurvedRoadSpec[] = [
  {
    id: "parkway-ne",
    width: 5.8,
    points: [
      [25, -25],
      [46, -34],
      [66, -36],
      [72, -44],
      [88, -48],
      [96, -72],
      [108, -98],
      [120, -118],
    ],
  },
  {
    id: "parkway-nw",
    width: 5.8,
    points: [
      [-25, -25],
      [-40, -39],
      [-60, -56],
      [-80, -78],
      [-104, -102],
      [-120, -120],
    ],
  },
  {
    id: "parkway-sw",
    width: 5.8,
    points: [
      [-25, 25],
      [-40, 42],
      [-58, 58],
      [-78, 80],
      [-102, 102],
      [-120, 120],
    ],
  },
  {
    id: "parkway-se",
    width: 5.8,
    points: [
      [25, 25],
      [44, 38],
      [64, 52],
      [84, 72],
      [104, 100],
      [120, 120],
    ],
  },
];

function createCurvedRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Curb shoulders + textured dark tarmac
  ctx.fillStyle = "#64748b";
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = "#333b4a";
  ctx.fillRect(14, 0, 228, 512);

  for (let i = 0; i < 6500; i++) {
    const x = 14 + Math.random() * 228;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp edge lines & dashed center marker
  ctx.fillStyle = "rgba(248,250,252,0.55)";
  ctx.fillRect(22, 0, 6, 512);
  ctx.fillRect(228, 0, 6, 512);

  ctx.fillStyle = "rgba(250,204,21,0.75)";
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(124, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRibbonGeometry(points: [number, number][], width: number, segments = 48): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0.009, z))
  );
  const length = curve.getLength();
  const halfW = width * 0.5;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    side.crossVectors(up, tangent).normalize();

    const lx = p.x - side.x * halfW;
    const lz = p.z - side.z * halfW;
    const rx = p.x + side.x * halfW;
    const rz = p.z + side.z * halfW;

    positions.push(lx, 0.009, lz, rx, 0.009, rz);
    normals.push(0, 1, 0, 0, 1, 0);

    const vCoord = (t * length) / 14.0;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function CurvedRoads({ isRain = false }: { isRain?: boolean }) {
  const roadTex = useMemo(() => createCurvedRoadTexture(), []);
  const roadPbr = useMemo(() => createAsphaltPBR(1, 2), []);
  const geometries = useMemo(
    () => CURVED_ROAD_SPECS.map((s) => ({ id: s.id, geo: buildRibbonGeometry(s.points, s.width, 52) })),
    []
  );

  return (
    <group>
      {geometries.map(({ id, geo }) => (
        <mesh key={id} geometry={geo} receiveShadow>
          <meshStandardMaterial
            map={roadTex}
            bumpMap={roadPbr.bumpMap}
            bumpScale={0.04}
            roughnessMap={roadPbr.roughnessMap}
            roughness={isRain ? 0.62 : 0.94}
            metalness={isRain ? 0.14 : 0.0}
          />
        </mesh>
      ))}
      {/* Smooth circular intersection apron caps so curved junctions blend cleanly */}
      {[
        [25, -25], [-25, -25], [-25, 25], [25, 25],
      ].map(([x, z], i) => (
        <mesh key={`junc-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.011, z]} receiveShadow>
          <circleGeometry args={[3.9, 24]} />
          <meshStandardMaterial
            color="#2b313c"
            roughnessMap={roadPbr.roughnessMap}
            roughness={isRain ? 0.62 : 0.94}
            metalness={0.0}
          />
        </mesh>
      ))}
    </group>
  );
}
