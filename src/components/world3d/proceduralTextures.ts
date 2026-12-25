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

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Rich procedural PBR Asphalt set (aggregate grain, subtle tar cracks, matte roughness map)
 * so road surfaces absorb light realistically instead of producing flat glare.
 */
export function createAsphaltPBR(repeatX = 1, repeatY = 38): PBRTextureSet {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;

  cCtx.fillStyle = "#262b34";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  // Roughness ~0.88–0.98 (high value = totally matte asphalt!)
  rCtx.fillStyle = "#ebebeb";
  rCtx.fillRect(0, 0, size, size);

  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 32000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = rand() > 0.72 ? 3 : 2;
    const v = 28 + Math.floor(rand() * 34);
    cCtx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 6})`;
    cCtx.fillRect(x, y, sz, sz);

    const bv = 95 + Math.floor(rand() * 90);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, sz, sz);

    const rv = 212 + Math.floor(rand() * 42);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, sz, sz);
  }

  // Subtle tire wear bands & worn tar seams
  cCtx.fillStyle = "rgba(18, 22, 28, 0.24)";
  cCtx.fillRect(110, 0, 74, size);
  cCtx.fillRect(328, 0, 74, size);
  rCtx.fillStyle = "rgba(195, 195, 195, 0.35)";
  rCtx.fillRect(110, 0, 74, size);
  rCtx.fillRect(328, 0, 74, size);

  // Subtle weathered cracks in bump + albedo
  cCtx.strokeStyle = "rgba(14, 17, 22, 0.45)";
  bCtx.strokeStyle = "rgb(45,45,45)";
  cCtx.lineWidth = 2;
  bCtx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    let cx = 60 + rand() * 390;
    let cy = rand() * size;
    cCtx.beginPath();
    bCtx.beginPath();
    cCtx.moveTo(cx, cy);
    bCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (rand() - 0.5) * 32;
      cy += rand() * 28;
      cCtx.lineTo(cx, cy);
      bCtx.lineTo(cx, cy);
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  // Crisp edge lines
  cCtx.fillStyle = "rgba(241, 245, 249, 0.55)";
  cCtx.fillRect(12, 0, 8, size);
  cCtx.fillRect(size - 20, 0, 8, size);

  const setup = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(colorCanvas, true),
    bumpMap: setup(bumpCanvas, false),
    roughnessMap: setup(roughCanvas, false),
  };
}

/**
 * Rich organic turf/clover PBR set multiplied cleanly with vertexColors (completely matte, zero glare!).
 */
export function createMeadowPBR(repeat = 46): PBRTextureSet {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  const bumpCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = bumpCanvas.width = roughCanvas.width = size;
  colorCanvas.height = bumpCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext("2d")!;
  const bCtx = bumpCanvas.getContext("2d")!;
  const rCtx = roughCanvas.getContext("2d")!;

  cCtx.fillStyle = "#e6ebe1";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = "#f2f2f2";
  rCtx.fillRect(0, 0, size, size);

  let seed = 314;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Organic soil/moss blotches
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 8 + rand() * 20;
    const shade = 205 + Math.floor(rand() * 44);
    cCtx.fillStyle = `rgba(${shade - 10}, ${shade}, ${shade - 16}, 0.16)`;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Fine directional blade hatch texture for convincing close-up ground detail
  for (let i = 0; i < 18000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dx = (rand() - 0.5) * 4;
    const dy = 3 + rand() * 5;
    const v = 185 + Math.floor(rand() * 68);
    cCtx.strokeStyle = `rgb(${v - 14}, ${v}, ${v - 20})`;
    cCtx.lineWidth = 1.1;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    cCtx.lineTo(x + dx, y + dy);
    cCtx.stroke();

    const bv = 75 + Math.floor(rand() * 140);
    bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + dx, y + dy);
    bCtx.stroke();

    const rv = 226 + Math.floor(rand() * 28);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  const setup = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: setup(colorCanvas, true),
    bumpMap: setup(bumpCanvas, false),
    roughnessMap: setup(roughCanvas, false),
  };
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
