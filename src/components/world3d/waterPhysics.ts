export interface WaterBodySpec {
  id: string;
  label: string;
  x: number;
  z: number;
  radius: number;
  depth: number;
  surfaceY: number;
}

export interface HillSpec {
  x: number;
  z: number;
  radius: number;
  height: number;
}

// 4 Enlarged & Deeper Real Lakes (1 Big Lagoon + 3 Scenic Lakes) — ALL verified clear of roads, track & buildings!
export const WATER_BODIES: WaterBodySpec[] = [
  { id: "whisper", label: "Grand Whisper Lagoon", x: -48, z: -79, radius: 20.5, depth: 2.65, surfaceY: -0.08 },
  { id: "lotus", label: "Emerald Lotus Lake", x: 48, z: 79, radius: 16.0, depth: 2.2, surfaceY: -0.08 },
  { id: "mirror", label: "Crystal Mirror Lake", x: 39, z: -89, radius: 14.0, depth: 2.1, surfaceY: -0.08 },
  { id: "sunset", label: "West Sunset Cove", x: -82, z: -41, radius: 15.0, depth: 2.15, surfaceY: -0.08 },
];

// Drivable natural grassy hills ("uphill" slopes) in wide open campus meadows — ALL clear of roads, lakes & track!
export const UPHILL_HILLS: HillSpec[] = [
  { x: 62, z: -84, radius: 18, height: 4.2 },
  { x: 94, z: -30, radius: 15, height: 3.6 },
  { x: 92, z: 24, radius: 14, height: 3.8 },
  { x: -96, z: 18, radius: 15, height: 3.4 },
  { x: 26, z: 96, radius: 14, height: 3.4 },
];

export const ISLAND_SEA_Y = -0.52;
export const ISLAND_HALF_EXTENT = 158;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Superellipse radial metric (0 at center, ~1.0 at natural rounded coastline).
 * Keeps all 4 outer landmark bluffs (+-132, +-132) high & dry while rounding the island organically.
 */
export function getIslandCoastRatio(x: number, z: number): number {
  const p = 6.0;
  const nx = Math.abs(x) / ISLAND_HALF_EXTENT;
  const nz = Math.abs(z) / ISLAND_HALF_EXTENT;
  const base = Math.pow(Math.pow(nx, p) + Math.pow(nz, p), 1 / p);
  const angle = Math.atan2(z, x);
  const wobble = Math.sin(angle * 5.0) * 0.018 + Math.cos(angle * 3.0) * 0.014;
  return base + wobble;
}

/**
 * Exact shared heightfield function for BOTH Rapier3D physics AND visual terrain mesh.
 * Combines: (1) flat roads/buildings/track, (2) 4 carved lake basins, (3) rolling uphill meadows,
 * and (4) smooth natural sloping sandy coastline dropping into the surrounding sea (no seawalls!).
 */
export function getTerrainHeight(x: number, z: number): number {
  let h = 0;

  // 1. Carve 4 real sloped lake basins beneath water surface
  for (const w of WATER_BODIES) {
    const dist = Math.hypot(x - w.x, z - w.z);
    if (dist < w.radius * 1.15) {
      const factor = 1 - smoothstep(w.radius * 0.45, w.radius * 1.05, dist);
      h = Math.min(h, -w.depth * factor);
    }
  }

  // 2. Add rolling drivable grassy hills (suppressed smoothly near roads, track, buildings & lakes)
  if (h >= -0.01) {
    let hillH = 0;
    for (const hill of UPHILL_HILLS) {
      const d = Math.hypot(x - hill.x, z - hill.z);
      if (d < hill.radius) {
        const t = 1 - smoothstep(0, hill.radius, d);
        hillH += hill.height * t * t;
      }
    }
    if (hillH > 0.001) {
      // Flatten gently near GP Track (R=115..129), Inner Ring (R=36), and straight avenues
      const r = Math.hypot(x, z);
      const trackClear = smoothstep(106, 113, r) * (1 - smoothstep(130, 138, r));
      const aveClear = (1 - smoothstep(5, 11, Math.abs(x))) + (1 - smoothstep(5, 11, Math.abs(z)));
      const flatMask = Math.max(0, 1 - Math.min(1, trackClear + aveClear));
      h += hillH * flatMask;
    }
  }

  // 3. Natural sloping sandy coastline dipping below sea level around the rounded island perimeter
  const coast = getIslandCoastRatio(x, z);
  if (coast > 0.962) {
    const shoreDrop = smoothstep(0.962, 1.06, coast);
    h -= shoreDrop * 2.4;
  }

  return h;
}

/**
 * Returns water depth (> 0) at (x, z) if submerged beneath ANY lake OR the surrounding ocean sea.
 */
export function getWaterDepthAt(x: number, z: number): number {
  const bedY = getTerrainHeight(x, z);
  let maxDepth = 0;

  for (const w of WATER_BODIES) {
    const dist = Math.hypot(x - w.x, z - w.z);
    if (dist < w.radius * 1.04) {
      maxDepth = Math.max(maxDepth, w.surfaceY - bedY);
    }
  }

  // Surrounding coastal ocean surf
  if (bedY < ISLAND_SEA_Y) {
    maxDepth = Math.max(maxDepth, ISLAND_SEA_Y - bedY);
  }

  return maxDepth;
}
