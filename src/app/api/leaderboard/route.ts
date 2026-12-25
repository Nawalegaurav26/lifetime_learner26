import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export interface VisitorScoreEntry {
  id: string;
  name: string;
  xp: number;
  distanceM: number;
  bestAirSec: number;
  updatedAt: string;
}

const DEFAULT_SCORES: VisitorScoreEntry[] = [
  { id: "v-1", name: "Gaurav (GNR_026)", xp: 3250, distanceM: 1120, bestAirSec: 1.45, updatedAt: "2026-12-25T06:00:00.000Z" },
  { id: "v-2", name: "CertiOwn Worker", xp: 2400, distanceM: 820, bestAirSec: 1.1, updatedAt: "2026-12-25T06:15:00.000Z" },
  { id: "v-3", name: "Gemini #7979", xp: 1850, distanceM: 640, bestAirSec: 0.92, updatedAt: "2026-12-25T06:30:00.000Z" },
];

const DATA_FILE = path.join(process.cwd(), "data", "visitor_leaderboard.json");
let memoryStore: VisitorScoreEntry[] = [...DEFAULT_SCORES];

async function readScores(): Promise<VisitorScoreEntry[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as VisitorScoreEntry[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // fallback to memory store
  }
  return memoryStore;
}

async function writeScores(entries: VisitorScoreEntry[]): Promise<void> {
  memoryStore = entries;
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(entries, null, 2), "utf8");
    await fs.rename(tmp, DATA_FILE);
  } catch {
    // ignore read-only fs
  }
}

export async function GET() {
  const entries = await readScores();
  return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      xp?: number;
      distanceM?: number;
      bestAirSec?: number;
    };
    const name = String(body.name ?? "").trim().replace(/\s+/g, " ").slice(0, 24) || "Guest Explorer";
    const xp = Math.max(0, Math.min(999999, Math.round(Number(body.xp) || 0)));
    const distanceM = Math.max(0, Math.min(99999, Math.round(Number(body.distanceM) || 0)));
    const bestAirSec = Math.max(0, Math.min(30, Number((Number(body.bestAirSec) || 0).toFixed(2))));

    if (xp <= 0) {
      return NextResponse.json({ error: "Drive around to earn XP before submitting." }, { status: 400 });
    }

    const entries = await readScores();
    const nextEntry: VisitorScoreEntry = {
      id: `xp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      xp,
      distanceM,
      bestAirSec,
      updatedAt: new Date().toISOString(),
    };
    const updated = [...entries, nextEntry]
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 10);
    await writeScores(updated);

    return NextResponse.json({ entry: nextEntry, entries: updated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
