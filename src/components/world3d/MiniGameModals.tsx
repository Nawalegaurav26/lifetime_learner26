"use client";

import { useEffect, useState } from "react";
import { X, Keyboard, Code2, Trophy, RotateCcw, CheckCircle2, XCircle, Flame, Home, Compass } from "lucide-react";
import { soundEngine } from "./soundEngine";

export interface LeaderboardEntry {
  name: string;
  scoreLabel: string;
  numericValue: number;
}

export interface MissionItem {
  id: string;
  label: string;
  done: boolean;
  hint: string;
  jumpPos?: [number, number, number];
}

const TYPING_PROMPTS = [
  "celery -A certiown.worker worker --loglevel=info --concurrency=4",
  "docker compose up --build -d nginx flask_app redis_broker",
  "const vehicle = world.createVehicleController(chassisBody);",
  "npx next build && git push origin feature/3d-portfolio",
  "SELECT id, recipient, verified_at FROM certiown_records WHERE status = 'VALID';",
];

const CODING_QUIZ = [
  {
    q: "Why does Gaurav's CertiOwn offload PDF generation & SMTP dispatch to Celery + Redis?",
    options: [
      "To store CSS stylesheets in memory",
      "To keep Flask web requests non-blocking during large institutional batches",
      "To bypass HTTPS certificates",
    ],
    answer: 1,
  },
  {
    q: "Which official role did Gaurav hold for IIT Bombay Techfest at ICEM, Pune?",
    options: [
      "External Catering Vendor",
      "Rank 5 All-India College Ambassador & Pune Zonals MoU SPOC",
      "Database Administrator only",
    ],
    answer: 1,
  },
  {
    q: "Which Google student program cohort was Gaurav (GID: 7979) selected for in 2026?",
    options: ["Google Student Ambassador — Team Gemini", "Android Studio Hardware QA", "YouTube Partner Support"],
    answer: 0,
  },
  {
    q: "What makes CertiOwn's server-side ID lookup safer than trusting client-side PDF metadata?",
    options: [
      "PDFs are always encrypted by browsers",
      "Users can edit local PDF files, whereas server records remain authoritative",
      "Server lookup disables all network traffic",
    ],
    answer: 1,
  },
  {
    q: "In Next.js App Router, why load this Rapier3D Three.js world with `ssr: false`?",
    options: [
      "Browser WebGL and WASM canvas APIs execute on the client",
      "Next.js blocks TypeScript on the server",
      "CSS Tailwind requires client-side rendering",
    ],
    answer: 0,
  },
];

export function ComputerLabModal({
  onClose,
  bestWpm,
  onNewBestWpm,
}: {
  onClose: () => void;
  bestWpm: number;
  onNewBestWpm: (wpm: number) => void;
}) {
  const [tab, setTab] = useState<"typing" | "quiz">("typing");

  // Typing Game State
  const [promptIdx, setPromptIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [startTime, setStartTime] = useState<number | null>(null);
  const [finishedWpm, setFinishedWpm] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState(100);

  // Coding Quiz State
  const [qIdx, setQIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [quizDone, setQuizDone] = useState(false);

  const targetText = TYPING_PROMPTS[promptIdx];

  const handleTypingChange = (val: string) => {
    if (finishedWpm !== null) return;
    if (!startTime && val.length > 0) {
      setStartTime(performance.now());
    }
    setTyped(val);

    // Compute live accuracy & play tactile typing feedback
    let correct = 0;
    for (let i = 0; i < val.length; i++) {
      if (val[i] === targetText[i]) correct++;
    }
    setAccuracy(val.length === 0 ? 100 : Math.round((correct / val.length) * 100));

    if (val.length > typed.length) {
      const lastIdx = val.length - 1;
      if (val[lastIdx] === targetText[lastIdx]) {
        soundEngine.playClick();
      } else {
        soundEngine.playError();
      }
    }

    // Completed prompt
    if (val === targetText && startTime) {
      const minutes = Math.max(0.01, (performance.now() - startTime) / 60000);
      const words = targetText.length / 5;
      const wpm = Math.round(words / minutes);
      setFinishedWpm(wpm);
      soundEngine.playFanfare();
      if (wpm > bestWpm) onNewBestWpm(wpm);
    }
  };

  const resetTyping = (nextPrompt = false) => {
    if (nextPrompt) setPromptIdx((i) => (i + 1) % TYPING_PROMPTS.length);
    setTyped("");
    setStartTime(null);
    setFinishedWpm(null);
    setAccuracy(100);
  };

  const handleAnswer = (optIdx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(optIdx);
    if (optIdx === CODING_QUIZ[qIdx].answer) {
      setQuizScore((s) => s + 1);
      soundEngine.playOrb();
    } else {
      soundEngine.playError();
    }
    setTimeout(() => {
      if (qIdx + 1 < CODING_QUIZ.length) {
        setQIdx((i) => i + 1);
        setSelectedOpt(null);
      } else {
        setQuizDone(true);
        soundEngine.playFanfare();
      }
    }, 650);
  };

  const resetQuiz = () => {
    setQIdx(0);
    setQuizScore(0);
    setSelectedOpt(null);
    setQuizDone(false);
  };

  // Stop global driving keys from firing while modal is open
  useEffect(() => {
    const stopKeys = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", stopKeys);
    return () => window.removeEventListener("keydown", stopKeys);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-2xl overflow-hidden font-mono">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-400 text-[10px] font-black uppercase tracking-widest">
              COMPUTER LAB
            </span>
            <span className="text-xs text-slate-400">Best Speed: <strong className="text-amber-400">{bestWpm} WPM</strong></span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close Computer Lab"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setTab("typing")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${
              tab === "typing"
                ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                : "bg-slate-950/50 border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Keyboard size={14} /> Fast Typing Speed
          </button>
          <button
            type="button"
            onClick={() => setTab("quiz")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${
              tab === "quiz"
                ? "bg-indigo-500/20 border-indigo-400 text-indigo-300"
                : "bg-slate-950/50 border-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Code2 size={14} /> Coding Test (5 Qs)
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          {tab === "typing" ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm leading-relaxed select-text">
                {targetText.split("").map((ch, idx) => {
                  const typedCh = typed[idx];
                  const cls =
                    typedCh === undefined
                      ? "text-slate-400"
                      : typedCh === ch
                      ? "text-emerald-400"
                      : "text-rose-400 bg-rose-500/20";
                  return (
                    <span key={idx} className={cls}>
                      {ch}
                    </span>
                  );
                })}
              </div>

              <input
                type="text"
                autoFocus
                value={typed}
                onChange={(e) => handleTypingChange(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Start typing the command above..."
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-400"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-slate-400">
                    Accuracy: <strong className="text-cyan-300">{accuracy}%</strong>
                  </span>
                  {finishedWpm !== null && (
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold">
                      Done! {finishedWpm} WPM
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => resetTyping(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-xs text-slate-200 hover:bg-slate-700"
                  >
                    <RotateCcw size={13} /> Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => resetTyping(true)}
                    className="px-3 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold hover:bg-cyan-400"
                  >
                    Next Snippet
                  </button>
                </div>
              </div>
            </div>
          ) : quizDone ? (
            <div className="text-center py-6 space-y-4">
              <Trophy size={40} className="mx-auto text-amber-400" />
              <h3 className="text-xl font-bold text-white">
                Coding Test Score: {quizScore} / {CODING_QUIZ.length}
              </h3>
              <p className="text-xs text-slate-400">
                {quizScore >= 4
                  ? "Systems Architect grade unlocked!"
                  : "Good run — try again to hit 5/5!"}
              </p>
              <button
                type="button"
                onClick={resetQuiz}
                className="px-5 py-2.5 rounded-lg bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider hover:bg-indigo-400"
              >
                Retake Coding Test
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Question {qIdx + 1} of {CODING_QUIZ.length}</span>
                <span>Score: <strong className="text-indigo-300">{quizScore}</strong></span>
              </div>
              <h3 className="text-base font-bold text-white">{CODING_QUIZ[qIdx].q}</h3>
              <div className="space-y-2.5">
                {CODING_QUIZ[qIdx].options.map((opt, idx) => {
                  const isCorrect = idx === CODING_QUIZ[qIdx].answer;
                  const chosen = selectedOpt === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAnswer(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                        selectedOpt === null
                          ? "bg-slate-950 border-slate-800 text-slate-200 hover:border-indigo-400"
                          : isCorrect
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                          : chosen
                          ? "bg-rose-500/20 border-rose-400 text-rose-200"
                          : "bg-slate-950/50 border-slate-800 text-slate-500"
                      }`}
                    >
                      <span>{opt}</span>
                      {selectedOpt !== null && isCorrect && <CheckCircle2 size={15} className="text-emerald-400" />}
                      {selectedOpt !== null && chosen && !isCorrect && <XCircle size={15} className="text-rose-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface WhisperNote {
  author: string;
  message: string;
}

const DEFAULT_WHISPERS: WhisperNote[] = [
  { author: "Gaurav (GNR_026)", message: "Late-night builds from ICEM Pune — drive to the East Lab for CertiOwn or test the red EXPLODE pad!" },
  { author: "Pune Zonals Crew", message: "IIT Bombay x ICEM Pune MoU made campus history. GG!" },
];

export function CampfireOrHouseCard({
  mode,
  onToggleNight,
  isNight,
}: {
  mode: "bonfire" | "house";
  onToggleNight: () => void;
  isNight: boolean;
}) {
  const [whispers, setWhispers] = useState<WhisperNote[]>(() => {
    if (typeof window === "undefined") return DEFAULT_WHISPERS;
    try {
      const saved = localStorage.getItem("gaurav-3d-whispers-v1");
      return saved ? (JSON.parse(saved) as WhisperNote[]) : DEFAULT_WHISPERS;
    } catch {
      return DEFAULT_WHISPERS;
    }
  });
  const [noteInput, setNoteInput] = useState("");

  const addWhisper = () => {
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    const next = [{ author: "Driver", message: trimmed }, ...whispers].slice(0, 6);
    setWhispers(next);
    setNoteInput("");
    soundEngine.playOrb();
    try {
      localStorage.setItem("gaurav-3d-whispers-v1", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="fixed bottom-24 md:bottom-6 left-4 right-4 md:left-6 md:right-auto md:w-[410px] z-20 p-5 rounded-2xl bg-slate-950/92 border border-orange-400/50 backdrop-blur-xl shadow-2xl font-mono">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.25em] text-orange-400">
          {mode === "bonfire" ? <Flame size={14} /> : <Home size={14} />}
          {mode === "bonfire" ? "PUNE LAKESIDE WHISPERS" : "GAURAV'S STUDY VILLA"}
        </div>
        <button
          type="button"
          onClick={onToggleNight}
          className="px-2.5 py-1 rounded-md bg-orange-500/20 border border-orange-400/60 text-[10px] font-bold text-orange-300 hover:bg-orange-500/30 transition-colors"
        >
          {isNight ? "Day Mode" : "Night Mode"}
        </button>
      </div>
      <h3 className="text-base font-bold text-white mb-1.5">
        {mode === "bonfire" ? "Leave a Campfire Note" : "Lifetime Learner // Study Desk"}
      </h3>
      {mode === "bonfire" ? (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Warm up by the water and leave a note in the sand for fellow builders.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") addWhisper();
              }}
              placeholder="Write a quick message..."
              maxLength={90}
              className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
            />
            <button
              type="button"
              onClick={addWhisper}
              className="px-3 py-1.5 rounded-lg bg-orange-500 text-slate-950 text-xs font-bold hover:bg-orange-400"
            >
              Post
            </button>
          </div>
          <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
            {whispers.map((w, i) => (
              <div key={i} className="p-2 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px]">
                <span className="text-orange-300 font-bold">{w.author}: </span>
                <span className="text-slate-300">{w.message}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-300 leading-relaxed">
          From ICEM Pune GATE CS prep &amp; BCI research notes to shipping CertiOwn and SDETM — take a lap around the SW pitch next door or jump across the 5 portfolio districts!
        </p>
      )}
    </div>
  );
}

export function MissionsModal({
  missions,
  onJump,
  onClose,
}: {
  missions: MissionItem[];
  onJump: (pos: [number, number, number]) => void;
  onClose: () => void;
}) {
  const completed = missions.filter((m) => m.done).length;
  const pct = Math.round((completed / Math.max(1, missions.length)) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 font-mono">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-cyan-500/40 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-black uppercase tracking-widest">
            <Compass size={16} /> World Explorer Missions ({completed}/{missions.length})
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>World Completion</span>
              <span className="text-cyan-300 font-bold">{pct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {missions.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  m.done
                    ? "bg-emerald-500/10 border-emerald-500/40"
                    : "bg-slate-950/70 border-slate-800"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    size={16}
                    className={`mt-0.5 shrink-0 ${m.done ? "text-emerald-400" : "text-slate-600"}`}
                  />
                  <div>
                    <p className={`text-xs font-bold ${m.done ? "text-emerald-200 line-through" : "text-slate-100"}`}>
                      {m.label}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{m.hint}</p>
                  </div>
                </div>
                {m.jumpPos && !m.done && (
                  <button
                    type="button"
                    onClick={() => {
                      onJump(m.jumpPos!);
                      onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/30 shrink-0"
                  >
                    Go ↗
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
