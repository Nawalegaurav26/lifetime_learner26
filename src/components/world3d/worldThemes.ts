export type WorldThemeId = "terracotta" | "sunset" | "cyber" | "alpine";
export type WeatherType = "breeze" | "rain" | "snow" | "clear";

export interface WorldThemeConfig {
  id: WorldThemeId;
  label: string;
  swatch: string;
  isNight: boolean;
  bgColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  dirColor: string;
  dirIntensity: number;
  groundBase: string;
  groundRgbMultiplier: [number, number]; // [G factor, B factor] relative to base R
  hillColors: [string, string, string];
  grassColor: string;
  canopyColors: [string, string, string, string];
  leafColors: [string, string, string, string];
  dustColor: string;
}

export const WORLD_THEMES: Record<WorldThemeId, WorldThemeConfig> = {
  terracotta: {
    id: "terracotta",
    label: "Bruno Sun",
    swatch: "#e3a87d",
    isNight: false,
    bgColor: "#efd1b8",
    fogColor: "#efd1b8",
    fogNear: 185,
    fogFar: 490,
    sunPos: [120, 56, -95],
    hemiSky: "#fff7ed",
    hemiGround: "#9a6b48",
    hemiIntensity: 1.0,
    dirColor: "#fff7ed",
    dirIntensity: 2.25,
    groundBase: "#e3a87d",
    groundRgbMultiplier: [0.72, 0.52],
    hillColors: ["#c98b5b", "#b8794c", "#a96c43"],
    grassColor: "#65a30d",
    canopyColors: ["#15803d", "#166534", "#22c55e", "#4ade80"],
    leafColors: ["#f97316", "#f59e0b", "#65a30d", "#eab308"],
    dustColor: "#f5e6d3",
  },
  sunset: {
    id: "sunset",
    label: "Golden Hour",
    swatch: "#f97316",
    isNight: false,
    bgColor: "#f5b895",
    fogColor: "#f3b08e",
    fogNear: 175,
    fogFar: 470,
    sunPos: [130, 22, -98],
    hemiSky: "#fde68a",
    hemiGround: "#7c2d12",
    hemiIntensity: 0.88,
    dirColor: "#fdba74",
    dirIntensity: 2.4,
    groundBase: "#d88762",
    groundRgbMultiplier: [0.64, 0.45],
    hillColors: ["#9c4d3e", "#873e33", "#733329"],
    grassColor: "#d97706",
    canopyColors: ["#b45309", "#d97706", "#ea580c", "#f59e0b"],
    leafColors: ["#ef4444", "#f97316", "#facc15", "#dc2626"],
    dustColor: "#fed7aa",
  },
  cyber: {
    id: "cyber",
    label: "Cyber Night",
    swatch: "#0ea5e9",
    isNight: true,
    bgColor: "#040814",
    fogColor: "#040814",
    fogNear: 145,
    fogFar: 420,
    sunPos: [105, 110, -85],
    hemiSky: "#38bdf8",
    hemiGround: "#0f172a",
    hemiIntensity: 0.42,
    dirColor: "#93c5fd",
    dirIntensity: 0.65,
    groundBase: "#0f1724",
    groundRgbMultiplier: [0.85, 1.0],
    hillColors: ["#111827", "#0f172a", "#1e293b"],
    grassColor: "#115e59",
    canopyColors: ["#0f766e", "#115e59", "#0d9488", "#2dd4bf"],
    leafColors: ["#38bdf8", "#818cf8", "#22d3ee", "#a855f7"],
    dustColor: "#38bdf8",
  },
  alpine: {
    id: "alpine",
    label: "Alpine Mist",
    swatch: "#34d399",
    isNight: false,
    bgColor: "#cbd5e1",
    fogColor: "#d6e2ec",
    fogNear: 175,
    fogFar: 465,
    sunPos: [105, 72, -88],
    hemiSky: "#e0f2fe",
    hemiGround: "#3f6212",
    hemiIntensity: 0.94,
    dirColor: "#f8fafc",
    dirIntensity: 1.95,
    groundBase: "#93b497",
    groundRgbMultiplier: [1.14, 0.96],
    hillColors: ["#5f8a75", "#4c7260", "#3d5e4e"],
    grassColor: "#16a34a",
    canopyColors: ["#15803d", "#166534", "#059669", "#34d399"],
    leafColors: ["#22c55e", "#bbf7d0", "#fde047", "#38bdf8"],
    dustColor: "#e2e8f0",
  },
};

export const THEME_ORDER: WorldThemeId[] = ["terracotta", "sunset", "alpine", "cyber"];

export const WEATHER_MODES: { id: WeatherType; label: string }[] = [
  { id: "breeze", label: "Leaves" },
  { id: "rain", label: "Rain" },
  { id: "snow", label: "Snow" },
  { id: "clear", label: "Clear" },
];
