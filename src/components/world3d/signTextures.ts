import * as THREE from "three";

export interface BannerSpec {
  width?: number;
  height?: number;
  bg?: string;
  border?: string;
  accent?: string;
  eyebrow?: string;
  title: string;
  lines?: string[];
  footer?: string;
}

/**
 * Generates crisp procedural CanvasTextures for Bruno-style physical 3D billboards,
 * exhibition monoliths, milestone cards, and painted floor zone labels.
 */
export function createBannerTexture({
  width = 512,
  height = 256,
  bg = "#0f172a",
  border = "#38bdf8",
  accent = "#38bdf8",
  eyebrow,
  title,
  lines = [],
  footer,
}: BannerSpec): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = border;
  ctx.lineWidth = Math.max(4, Math.round(height * 0.025));
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Subtle corner accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 10, height - 32);

  let y = eyebrow ? 50 : 62;
  if (eyebrow) {
    ctx.fillStyle = accent;
    ctx.font = `800 ${Math.round(height * 0.09)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(eyebrow, 42, y);
    y += Math.round(height * 0.17);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${Math.round(height * 0.14)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(title, 42, y);
  y += Math.round(height * 0.14);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = `500 ${Math.round(height * 0.082)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  lines.slice(0, 3).forEach((line) => {
    ctx.fillText(line, 42, y);
    y += Math.round(height * 0.115);
  });

  if (footer) {
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(height * 0.078)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(footer, 42, height - 26);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createGroundLabelTexture(label: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 100, 18);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 38px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createLeaderboardBoardTexture(
  entries: { name: string; scoreLabel: string }[],
  bestWpm: number
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 492);

  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(10, 10, 1004, 88);
  ctx.fillStyle = "#090d16";
  ctx.font = "900 40px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("PUNE GP // GAURAV CIRCUIT TOP LAPS", 40, 68);

  const top = entries.slice(0, 5);
  top.forEach((row, i) => {
    const ry = 148 + i * 64;
    ctx.fillStyle = i === 0 ? "rgba(245, 158, 11, 0.16)" : "rgba(30, 41, 59, 0.55)";
    ctx.fillRect(36, ry - 36, 952, 52);

    ctx.fillStyle = i === 0 ? "#fbbf24" : "#94a3b8";
    ctx.font = "900 30px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`#${i + 1}`, 56, ry);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(row.name.slice(0, 26), 140, ry);

    ctx.fillStyle = "#22d3ee";
    ctx.textAlign = "right";
    ctx.fillText(row.scoreLabel, 964, ry);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 24px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`CODING LAB RECORD: ${bestWpm} WPM • ICEM PUNE`, 40, 476);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createSpeedTrapBoardTexture(bestKmh: number, triggered: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = triggered ? "#1e1b4b" : "#090d16";
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = triggered ? "#facc15" : "#22d3ee";
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "800 26px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText("RADAR SPEED TRAP", 256, 56);

  ctx.fillStyle = triggered ? "#facc15" : "#22d3ee";
  ctx.font = "900 96px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${bestKmh}`, 256, 158);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "700 26px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("TOP RECORD KM/H", 256, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
