import * as THREE from "three";
import { type WorldThemeConfig } from "./worldThemes";

export function createAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#2b303a";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 35 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp road edge markings
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.fillRect(10, 0, 7, 512);
  ctx.fillRect(495, 0, 7, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWarmTerrainTexture(theme: WorldThemeConfig): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = theme.groundBase;
  ctx.fillRect(0, 0, 512, 512);

  const [gMul, bMul] = theme.groundRgbMultiplier;
  for (let i = 0; i < 22000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    if (theme.isNight) {
      const v = 20 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgb(${Math.floor(v * 0.65)}, ${Math.floor(v * gMul)}, ${Math.floor(v * bMul)})`;
    } else if (theme.id === "alpine") {
      const v = 132 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${Math.min(255, Math.floor(v * 0.92))}, ${Math.min(255, Math.floor(v * gMul))}, ${Math.min(255, Math.floor(v * bMul))})`;
    } else {
      const base = 198 + Math.floor(Math.random() * 36);
      ctx.fillStyle = `rgb(${base}, ${Math.floor(base * gMul)}, ${Math.floor(base * bMul)})`;
    }
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Neutral near-white organic turf grain texture for multiplying cleanly with vertexColors
 * (lush green meadows, sunlit olive hills, golden sandy lake/ocean beaches).
 */
export function createTerrainGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f2f2ef";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 224 + Math.floor(Math.random() * 31);
    ctx.fillStyle = `rgb(${v}, ${v}, ${Math.max(200, v - 4)})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(44, 44);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlazaTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 64;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      const shade = 212 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
      ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrateTexture(accent: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#d97706";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = "#b45309";
  ctx.fillRect(28, 28, 200, 200);

  ctx.strokeStyle = "#92400e";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(28, 28);
  ctx.lineTo(228, 228);
  ctx.moveTo(228, 28);
  ctx.lineTo(28, 228);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
