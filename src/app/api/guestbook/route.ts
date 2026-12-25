import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export interface GuestbookEntry {
  id: string;
  author: string;
  message: string;
  createdAt: string;
}

const DEFAULT_ENTRIES: GuestbookEntry[] = [
  {
    id: "seed-1",
    author: "Gaurav (GNR_026)",
    message: "Welcome to my 3D Island! Drive around, smash bricks, hit the bowling alley & leave your mark here.",
    createdAt: "2026-12-25T06:00:00.000Z",
  },
  {
    id: "seed-2",
    author: "Pune Zonals Crew",
    message: "IIT Bombay Techfest x ICEM Pune MoU made campus history. Amazing interactive build!",
    createdAt: "2026-12-25T06:30:00.000Z",
  },
];

const DATA_FILE = path.join(process.cwd(), "data", "guestbook.json");
let memoryStore: GuestbookEntry[] = [...DEFAULT_ENTRIES];

async function readEntries(): Promise<GuestbookEntry[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as GuestbookEntry[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // fallback to memory store (e.g. first run or read-only serverless fs)
  }
  return memoryStore;
}

async function writeEntries(entries: GuestbookEntry[]): Promise<void> {
  memoryStore = entries;
  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    const tmp = `${DATA_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(entries, null, 2), "utf8");
    await fs.rename(tmp, DATA_FILE);
  } catch {
    // silently keep memoryStore on read-only serverless runtime
  }
}

export async function GET() {
  const entries = await readEntries();
  return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { author?: string; message?: string };
    const author = String(body.author ?? "").trim().replace(/\s+/g, " ").slice(0, 28) || "Anonymous Driver";
    const message = String(body.message ?? "").trim().replace(/\s+/g, " ").slice(0, 120);

    if (!message || message.length < 2) {
      return NextResponse.json({ error: "Please write a short message (2–120 chars)." }, { status: 400 });
    }

    const entries = await readEntries();
    const nextEntry: GuestbookEntry = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author,
      message,
      createdAt: new Date().toISOString(),
    };
    const updated = [nextEntry, ...entries].slice(0, 24);
    await writeEntries(updated);

    return NextResponse.json({ entry: nextEntry, entries: updated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
