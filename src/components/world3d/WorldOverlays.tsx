"use client";

import { useState } from "react";
import {
  X,
  Compass,
  Trophy,
  Palette,
  Gamepad2,
  MapPin,
  Flag,
  Terminal,
  Flame,
  Volume2,
  VolumeX,
  Camera,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { WORLD_ZONES } from "./worldData";
import { CAR_COLORS } from "./SportsCarModel";
import {
  THEME_ORDER,
  WEATHER_MODES,
  WORLD_THEMES,
  type WeatherType,
  type WorldThemeId,
} from "./worldThemes";
import { UPHILL_HILLS, WATER_BODIES } from "./waterPhysics";
import { type LeaderboardEntry, type MissionItem } from "./MiniGameModals";
import { type GuestbookMsg, type VisitorRankRow } from "./WorldBillboards";

export interface MapMarkerSpec {
  id: string;
  label: string;
  x: number;
  z: number;
  spawnPos: [number, number, number];
  yaw?: number;
  color: string;
  category: "zone" | "activity";
}

const WORLD_HALF = 160;
const toPct = (v: number) => Math.max(9, Math.min(91, ((v + WORLD_HALF) / (WORLD_HALF * 2)) * 100));

// Carefully offset visual map pin coords so ZERO buttons overlap or clip edge borders
const ACTIVITY_PINS: MapMarkerSpec[] = [
  { id: "lab", label: "Coding Lab", x: 96, z: -50, spawnPos: [62, 1.3, -46], color: "#06b6d4", category: "activity" },
  { id: "bowling", label: "Bowling", x: 44, z: -58, spawnPos: [46, 1.3, -53], yaw: 0, color: "#fbbf24", category: "activity" },
  { id: "whisper", label: "Whisper Lagoon", x: -60, z: -80, spawnPos: [-46, 1.3, -48], yaw: 0, color: "#0ea5e9", category: "activity" },
  { id: "mirror", label: "Mirror Lake", x: 38, z: -98, spawnPos: [20, 1.3, -78], yaw: -Math.PI / 2, color: "#38bdf8", category: "activity" },
  { id: "sunset", label: "Sunset Cove", x: -94, z: -44, spawnPos: [-62, 1.3, -40], yaw: Math.PI / 2, color: "#0284c7", category: "activity" },
  { id: "pond", label: "Lotus Lake", x: 58, z: 78, spawnPos: [46, 1.3, 56], yaw: Math.PI, color: "#22d3ee", category: "activity" },
  { id: "soccer", label: "Soccer Pitch", x: -86, z: 42, spawnPos: [-64, 1.3, 42], color: "#22c55e", category: "activity" },
  { id: "explode", label: "TNT Yard", x: 88, z: 44, spawnPos: [60, 1.3, 40], color: "#ef4444", category: "activity" },
  { id: "startgrid", label: "Pune GP Grid", x: 0, z: -124, spawnPos: [-12, 1.3, -122], yaw: -Math.PI / 2, color: "#f59e0b", category: "activity" },
  { id: "lighthouse", label: "Lighthouse", x: -122, z: -128, spawnPos: [-116, 1.3, -116], yaw: Math.PI / 4, color: "#f43f5e", category: "activity" },
  { id: "wind", label: "Turbines", x: 124, z: -128, spawnPos: [116, 1.3, -116], yaw: -Math.PI / 4, color: "#e2e8f0", category: "activity" },
  { id: "sakura", label: "Sakura", x: -124, z: 128, spawnPos: [-116, 1.3, 116], yaw: Math.PI * 0.75, color: "#f472b6", category: "activity" },
  { id: "tower", label: "Lookout", x: 124, z: 128, spawnPos: [104, 1.3, 108], yaw: -Math.PI * 0.75, color: "#fbbf24", category: "activity" },
];

export function WorldMapModal({
  roverPos,
  carYaw,
  orbsRemaining,
  onFastTravel,
  onClose,
}: {
  roverPos: [number, number];
  carYaw: number;
  orbsRemaining: { id: string; position: [number, number, number] }[];
  onFastTravel: (pos: [number, number, number], yaw?: number) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 font-mono"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-amber-400/40 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-widest">
            <Compass size={16} /> Gaurav&apos;s Island Map (320m × 320m) — Click any pin to fast travel
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 md:p-6">
          <div className="relative aspect-square w-full max-w-[460px] mx-auto rounded-2xl bg-[#0c4a6e] border-2 border-sky-400/35 overflow-hidden shadow-inner">
            {/* Rounded Natural Island Landmass over Deep Blue Ocean */}
            <div className="absolute inset-[2.5%] rounded-[42px] bg-[#447a20] border-[6px] border-[#d9b77c]/90 shadow-lg pointer-events-none" />

            {/* Cross Avenues */}
            <div className="absolute left-1/2 top-[11%] bottom-[11%] w-4 -translate-x-1/2 bg-slate-700/90" />
            <div className="absolute top-1/2 left-[11%] right-[11%] h-4 -translate-y-1/2 bg-slate-700/90" />

            {/* Outer R=122m Race Circuit & Inner R=36m Campus Ring */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[11px] border-slate-700/90 pointer-events-none"
              style={{ width: "76.3%", height: "76.3%" }}
            />
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-slate-700/80 pointer-events-none"
              style={{ width: "22.5%", height: "22.5%" }}
            />
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-amber-400/50 pointer-events-none"
              style={{ width: "76.3%", height: "76.3%" }}
            />

            {/* 5 Natural Grassy Hills */}
            {UPHILL_HILLS.map((hl, idx) => (
              <div
                key={`hill-${idx}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-400/25 border border-lime-200/45 pointer-events-none"
                style={{
                  left: `${((hl.x + WORLD_HALF) / (WORLD_HALF * 2)) * 100}%`,
                  top: `${((hl.z + WORLD_HALF) / (WORLD_HALF * 2)) * 100}%`,
                  width: `${(hl.radius / WORLD_HALF) * 100}%`,
                  height: `${(hl.radius / WORLD_HALF) * 100}%`,
                }}
              />
            ))}

            {/* ALL 4 Scenic Lakes (1 Big Lagoon + 3 Lakes) */}
            {WATER_BODIES.map((w) => (
              <div
                key={`water-${w.id}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-400/75 border-2 border-[#d9b77c] shadow-inner pointer-events-none"
                style={{
                  left: `${((w.x + WORLD_HALF) / (WORLD_HALF * 2)) * 100}%`,
                  top: `${((w.z + WORLD_HALF) / (WORLD_HALF * 2)) * 100}%`,
                  width: `${(w.radius / WORLD_HALF) * 100}%`,
                  height: `${(w.radius / WORLD_HALF) * 100}%`,
                }}
              />
            ))}
            <div
              className="absolute rounded bg-emerald-600/70 border border-emerald-200/70 pointer-events-none"
              style={{ left: "22.8%", top: "61.3%", width: "5.8%", height: "3.8%" }}
            />

            {/* Remaining Orbs */}
            {orbsRemaining.map((o) => (
              <div
                key={o.id}
                className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow-300 shadow-[0_0_8px_#fde047]"
                style={{ left: `${toPct(o.position[0])}%`, top: `${toPct(o.position[2])}%` }}
                title="Knowledge Orb"
              />
            ))}

            {/* 5 Main Portfolio Zone Pins */}
            {WORLD_ZONES.map((z) => {
              const px = z.id === "achievements" ? -52 : z.position[0];
              const pz = z.id === "achievements" ? 96 : z.position[2];
              return (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  onFastTravel(z.spawnOffset);
                  onClose();
                }}
                style={{ left: `${toPct(px)}%`, top: `${toPct(pz)}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
              >
                <span
                  className="px-2 py-0.5 rounded-md bg-slate-950/90 border text-[10px] font-black uppercase tracking-wider whitespace-nowrap group-hover:scale-110 transition-transform shadow-lg"
                  style={{ borderColor: z.color, color: z.color }}
                >
                  {z.id}
                </span>
              </button>
              );
            })}

            {/* 7 Playground / Activity Pins */}
            {ACTIVITY_PINS.map((pin) => (
              <button
                key={pin.id}
                type="button"
                onClick={() => {
                  onFastTravel(pin.spawnPos, pin.yaw ?? 0);
                  onClose();
                }}
                style={{ left: `${toPct(pin.x)}%`, top: `${toPct(pin.z)}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-700 hover:border-white text-[9px] text-slate-200 whitespace-nowrap z-10 hover:scale-110 transition-transform"
              >
                <MapPin size={9} style={{ color: pin.color }} />
                <span>{pin.label}</span>
              </button>
            ))}

            {/* Player Rotating Vehicle Indicator */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
              style={{
                left: `${toPct(roverPos[0])}%`,
                top: `${toPct(roverPos[1])}%`,
                transform: `translate(-50%, -50%) rotate(${-carYaw}rad)`,
              }}
            >
              <div className="w-4 h-5 rounded-sm bg-cyan-400 border-2 border-white shadow-[0_0_12px_#22d3ee]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GameMenuModal({
  missions,
  carColor,
  onCarColorChange,
  themeId,
  onThemeChange,
  weather,
  onWeatherChange,
  cameraMode,
  onCameraCycle,
  soundEnabled,
  onToggleSound,
  leaderboard,
  bestWpm,
  bestTrapSpeed,
  goalsScored,
  onStartRace,
  onOpenLab,
  onExplode,
  onJumpTo,
  guestbookMessages,
  onPostGuestbook,
  visitorScores,
  currentXp,
  distanceM,
  bestAirSec,
  onSubmitXpScore,
  initialTab = "quests",
  onClose,
}: {
  missions: MissionItem[];
  carColor: string;
  onCarColorChange: (hex: string) => void;
  themeId: WorldThemeId;
  onThemeChange: (id: WorldThemeId) => void;
  weather: WeatherType;
  onWeatherChange: (w: WeatherType) => void;
  cameraMode: "iso" | "chase" | "action";
  onCameraCycle: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  leaderboard: LeaderboardEntry[];
  bestWpm: number;
  bestTrapSpeed: number;
  goalsScored: number;
  onStartRace: () => void;
  onOpenLab: () => void;
  onExplode: () => void;
  onJumpTo: (pos: [number, number, number]) => void;
  guestbookMessages: GuestbookMsg[];
  onPostGuestbook: (author: string, message: string) => Promise<string | null>;
  visitorScores: VisitorRankRow[];
  currentXp: number;
  distanceM: number;
  bestAirSec: number;
  onSubmitXpScore: (name: string) => Promise<string | null>;
  initialTab?: "quests" | "garage" | "race" | "guestbook" | "controls";
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"quests" | "garage" | "race" | "guestbook" | "controls">(initialTab);
  const [gbAuthor, setGbAuthor] = useState("");
  const [gbMsg, setGbMsg] = useState("");
  const [gbStatus, setGbStatus] = useState<string | null>(null);
  const [gbBusy, setGbBusy] = useState(false);
  const [xpName, setXpName] = useState("");
  const [xpStatus, setXpStatus] = useState<string | null>(null);
  const [xpBusy, setXpBusy] = useState(false);
  const doneCount = missions.filter((m) => m.done).length;
  const pct = Math.round((doneCount / Math.max(1, missions.length)) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 font-mono"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase tracking-widest">
            <Sparkles size={16} /> Gaurav&apos;s World Menu // GNR_026
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pt-3 flex flex-wrap gap-2 border-b border-slate-800 bg-slate-950/50">
          {[
            { id: "quests", label: `Quests (${doneCount}/${missions.length})`, icon: <CheckCircle2 size={13} /> },
            { id: "guestbook", label: `Guestbook (${guestbookMessages.length})`, icon: <Flame size={13} /> },
            { id: "race", label: "Rankings & Lab", icon: <Trophy size={13} /> },
            { id: "garage", label: "Garage & Env", icon: <Palette size={13} /> },
            { id: "controls", label: "Controls", icon: <Gamepad2 size={13} /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors ${
                tab === t.id
                  ? "border-amber-400 text-amber-300"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-4">
          {tab === "quests" && (
            <>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Island Discovery &amp; Stunts</span>
                  <span className="text-amber-300 font-bold">{pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <div className="space-y-2">
                {missions.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      m.done ? "bg-emerald-500/10 border-emerald-500/40" : "bg-slate-950/70 border-slate-800"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className={`mt-0.5 shrink-0 ${m.done ? "text-emerald-400" : "text-slate-600"}`} />
                      <div>
                        <p className={`text-xs font-bold ${m.done ? "text-emerald-200 line-through" : "text-slate-100"}`}>{m.label}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{m.hint}</p>
                      </div>
                    </div>
                    {m.jumpPos && !m.done && (
                      <button
                        type="button"
                        onClick={() => {
                          onJumpTo(m.jumpPos!);
                          onClose();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-300 hover:bg-amber-500/30 shrink-0"
                      >
                        Go ↗
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "garage" && (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-bold text-slate-300 mb-2">MH12 GNR Paint Finish</p>
                <div className="flex flex-wrap gap-2">
                  {CAR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onCarColorChange(c.hex)}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
                        carColor === c.hex ? "border-white bg-slate-800 text-white" : "border-slate-700 bg-slate-950 text-slate-300"
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-300 mb-2">Atmosphere Theme (T)</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {THEME_ORDER.map((id) => {
                    const t = WORLD_THEMES[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onThemeChange(id)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                          themeId === id ? "border-amber-400 bg-amber-500/15 text-amber-200" : "border-slate-800 bg-slate-950 text-slate-300"
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.swatch }} />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-300 mb-2">Weather (V)</p>
                <div className="grid grid-cols-4 gap-2">
                  {WEATHER_MODES.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onWeatherChange(w.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold ${
                        weather === w.id ? "border-sky-400 bg-sky-500/20 text-sky-200" : "border-slate-800 bg-slate-950 text-slate-300"
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={onCameraCycle}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200"
                >
                  <Camera size={14} /> Camera: {cameraMode.toUpperCase()} (C)
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200"
                >
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />} Sound: {soundEnabled ? "ON" : "MUTE"}
                </button>
              </div>
            </div>
          )}

          {tab === "race" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-black text-cyan-300">{bestTrapSpeed} KM/H</div>
                  <div className="text-[10px] text-slate-400 uppercase mt-0.5">Speed Trap</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-black text-amber-300">{bestWpm} WPM</div>
                  <div className="text-[10px] text-slate-400 uppercase mt-0.5">Coding Lab</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-lg font-black text-emerald-300">{goalsScored}</div>
                  <div className="text-[10px] text-slate-400 uppercase mt-0.5">Soccer Goals</div>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">Public Island Explorer XP Leaderboard</p>
                <div className="flex flex-wrap gap-2 items-center p-3 rounded-xl bg-slate-950 border border-amber-400/30">
                  <div className="text-[11px] text-slate-300 w-full">
                    Your run: <strong className="text-emerald-300">{currentXp} XP</strong> • <strong className="text-cyan-300">{distanceM}m</strong> • Best air <strong className="text-amber-300">{bestAirSec.toFixed(2)}s</strong>
                  </div>
                  <input
                    id="xp-submit-name"
                    name="xp-submit-name"
                    type="text"
                    value={xpName}
                    onChange={(e) => setXpName(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder="Your display name"
                    maxLength={24}
                    className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={xpBusy}
                    onClick={async () => {
                      setXpBusy(true);
                      const err = await onSubmitXpScore(xpName);
                      setXpStatus(err ?? "Published to central leaderboard!");
                      setXpBusy(false);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-black disabled:opacity-50"
                  >
                    {xpBusy ? "Saving..." : "Submit XP"}
                  </button>
                  {xpStatus && <p className="w-full text-[11px] text-emerald-300">{xpStatus}</p>}
                </div>
                {visitorScores.slice(0, 5).map((row, idx) => (
                  <div key={row.id} className="flex justify-between px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <span className="text-slate-200"><strong className="text-amber-400 mr-2">#{idx + 1}</strong>{row.name} <span className="text-slate-500">({row.distanceM}m)</span></span>
                    <span className="font-bold text-emerald-300">{row.xp} XP</span>
                  </div>
                ))}
              </div>
              <div className="space-y-2 pt-2">
                <p className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider">Pune GP Top Laps</p>
                {leaderboard.map((entry, idx) => (
                  <div key={`${entry.name}-${idx}`} className="flex justify-between px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <span className="text-slate-200"><strong className="text-amber-400 mr-2">#{idx + 1}</strong>{entry.name}</span>
                    <span className="font-bold text-cyan-300">{entry.scoreLabel}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" onClick={() => { onStartRace(); onClose(); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black">
                  <Flag size={14} /> Start 3-2-1 GP Race
                </button>
                <button type="button" onClick={() => { onOpenLab(); onClose(); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500 text-slate-950 text-xs font-black">
                  <Terminal size={14} /> Coding &amp; Typing Lab
                </button>
                <button type="button" onClick={() => { onExplode(); onClose(); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/50 text-rose-300 text-xs font-bold">
                  <Flame size={14} /> Detonate SE Yard
                </button>
              </div>
            </div>
          )}

          {tab === "guestbook" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-sky-400/35 space-y-2.5">
                <p className="text-xs font-bold text-sky-300">Post to the Giant Lakeside Digital Screen (Visible to All Visitors!)</p>
                <input
                  id="guestbook-author"
                  name="guestbook-author"
                  type="text"
                  value={gbAuthor}
                  onChange={(e) => setGbAuthor(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Your name (optional)"
                  maxLength={28}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <textarea
                  id="guestbook-message"
                  name="guestbook-message"
                  value={gbMsg}
                  onChange={(e) => setGbMsg(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="Write a public remark or feedback for everyone visiting Gaurav's island..."
                  maxLength={120}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white resize-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">{gbMsg.length}/120 chars • +200 XP bonus</span>
                  <button
                    type="button"
                    disabled={gbBusy}
                    onClick={async () => {
                      setGbBusy(true);
                      const err = await onPostGuestbook(gbAuthor, gbMsg);
                      if (err) {
                        setGbStatus(err);
                      } else {
                        setGbMsg("");
                        setGbStatus("Posted live to the Whisper Lagoon LED screen!");
                      }
                      setGbBusy(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-sky-400 text-slate-950 text-xs font-black hover:bg-sky-300 disabled:opacity-50"
                  >
                    {gbBusy ? "Posting..." : "Post Public Message"}
                  </button>
                </div>
                {gbStatus && <p className="text-[11px] text-emerald-300">{gbStatus}</p>}
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {guestbookMessages.map((m) => (
                  <div key={m.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex justify-between gap-2 mb-1">
                      <span className="font-bold text-sky-300">@{m.author}</span>
                      <span className="text-[10px] text-slate-500">{m.createdAt.slice(0, 10)}</span>
                    </div>
                    <p className="text-slate-200">{m.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "controls" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                ["WASD / Arrows", "Drive & Steer"],
                ["Click & Hold Ground", "Mouse Pointer Steering"],
                ["Mouse Wheel", "Smooth Camera Zoom In / Out"],
                ["Space", "Handbrake & Power Drift"],
                ["Shift", "Nitro Boost + Speed Lines"],
                ["F / H / X", "Bunny-Hop / Horn / Explode Yard"],
                ["G / M / Esc", "Guestbook Screen / Map / Menu"],
                ["C / T / V / R", "Camera / Theme / Weather / Reset"],
              ].map(([k, desc]) => (
                <div key={k} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-300">{k}</span>
                  <span className="text-slate-300 text-right">{desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
