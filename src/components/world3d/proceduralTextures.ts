import * as THREE from "three";

export function createAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#181d27";
  ctx.fillRect(0, 0, 512, 512);

  // Fine asphalt aggregate grain
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 18 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 10})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle shoulder lines
  ctx.fillStyle = "rgba(226, 232, 240, 0.25)";
  ctx.fillRect(10, 0, 6, 512);
  ctx.fillRect(496, 0, 6, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassGroundTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = isNight ? "#0d1b18" : "#1f3a2c";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const g = isNight ? 24 + Math.floor(Math.random() * 20) : 52 + Math.floor(Math.random() * 32);
    const r = Math.floor(g * 0.55);
    const b = Math.floor(g * 0.7);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(x, y, 3, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlazaTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 64;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      const shade = 28 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 20})`;
      ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrateTexture(accent: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 256, 256);

  // Outer metallic frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 18;
  ctx.strokeRect(10, 10, 236, 236);

  // Inner recessed panel
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(28, 28, 200, 200);

  // Cross brace
  ctx.strokeStyle = "#334155";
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
