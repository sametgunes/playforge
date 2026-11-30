"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/*  Audio (Web Audio API) — tiny synth, lazily created on first use     */
/* ------------------------------------------------------------------ */

function useBeeper() {
  const ctxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(false);

  const getCtx = () => {
    if (typeof window === "undefined") return null;
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      try {
        ctxRef.current = new AC();
      } catch {
        return null;
      }
    }
    return ctxRef.current;
  };

  const beep = useCallback(
    (freq: number, duration = 0.18, type: OscillatorType = "sine") => {
      if (mutedRef.current) return;
      const ctx = getCtx();
      if (!ctx) return;
      if (ctx.state === "suspended") void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        ctx.currentTime + duration
      );
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration + 0.02);
    },
    []
  );

  const setMuted = (m: boolean) => {
    mutedRef.current = m;
  };

  return { beep, setMuted };
}

/* ------------------------------------------------------------------ */
/*  Game logic                                                          */
/* ------------------------------------------------------------------ */

const GRID = 9; // 3x3
const TILE_TONES = [
  329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99,
];
const LS_KEY = "pf_memory_matrix_best";

type Phase = "idle" | "showing" | "input" | "won" | "lost";

export default function MemoryMatrix() {
  const { beep, setMuted } = useBeeper();

  const [sequence, setSequence] = useState<number[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [activeTile, setActiveTile] = useState<number | null>(null);
  const [level, setLevel] = useState(0);
  const [best, setBest] = useState(0);
  const [muted, setMutedState] = useState(false);

  const timeouts = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LS_KEY);
      if (raw) setBest(parseInt(raw, 10) || 0);
    } catch {
      /* ignore */
    }
    return clearTimers;
  }, []);

  const flashTile = useCallback(
    (tile: number, at: number, dur = 420) => {
      timeouts.current.push(
        setTimeout(() => {
          setActiveTile(tile);
          beep(TILE_TONES[tile], dur / 1000 - 0.05);
        }, at)
      );
      timeouts.current.push(
        setTimeout(() => setActiveTile(null), at + dur - 90)
      );
    },
    [beep]
  );

  const playSequence = useCallback(
    (seq: number[]) => {
      setPhase("showing");
      clearTimers();
      // speed up slightly as the sequence grows
      const step = Math.max(320, 620 - seq.length * 18);
      seq.forEach((tile, i) => flashTile(tile, 400 + i * step, step - 100));
      timeouts.current.push(
        setTimeout(() => {
          setPhase("input");
          setInputIndex(0);
        }, 400 + seq.length * step + 150)
      );
    },
    [flashTile]
  );

  const nextRound = useCallback(
    (prev: number[]) => {
      const next = [...prev, Math.floor(Math.random() * GRID)];
      setSequence(next);
      setLevel(next.length);
      playSequence(next);
    },
    [playSequence]
  );

  const start = () => {
    setPhase("idle");
    setSequence([]);
    setLevel(0);
    nextRound([]);
  };

  const handleTile = (tile: number) => {
    if (phase !== "input") return;
    setActiveTile(tile);
    timeouts.current.push(setTimeout(() => setActiveTile(null), 160));

    if (tile === sequence[inputIndex]) {
      beep(TILE_TONES[tile], 0.14);
      const nextIdx = inputIndex + 1;
      if (nextIdx === sequence.length) {
        // round cleared
        beep(880, 0.12, "triangle");
        timeouts.current.push(setTimeout(() => beep(1174, 0.16, "triangle"), 110));
        const reached = sequence.length;
        if (reached > best) {
          setBest(reached);
          try {
            window.localStorage.setItem(LS_KEY, String(reached));
          } catch {
            /* ignore */
          }
        }
        setPhase("won");
        timeouts.current.push(setTimeout(() => nextRound(sequence), 700));
      } else {
        setInputIndex(nextIdx);
      }
    } else {
      // wrong
      beep(110, 0.4, "sawtooth");
      setPhase("lost");
    }
  };

  const toggleMute = () => {
    const m = !muted;
    setMutedState(m);
    setMuted(m);
  };

  const tileColors = [
    "bg-rose-500",
    "bg-orange-500",
    "bg-amber-400",
    "bg-lime-500",
    "bg-emerald-500",
    "bg-cyan-500",
    "bg-blue-500",
    "bg-violet-500",
    "bg-fuchsia-500",
  ];

  const statusText =
    phase === "idle"
      ? "Press Start and repeat the pattern"
      : phase === "showing"
      ? "Watch closely…"
      : phase === "input"
      ? `Your turn — ${inputIndex}/${sequence.length}`
      : phase === "won"
      ? "Nice! Next level…"
      : `Game over — you reached level ${level}`;

  return (
    <div className="flex flex-col items-center gap-5">
      {/* HUD */}
      <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-bg-card px-4 py-3">
        <div className="text-center">
          <div className="text-xs uppercase tracking-wide text-slate-400">
            Level
          </div>
          <div className="text-2xl font-bold text-neon-cyan">{level}</div>
        </div>
        <div className="flex-1 text-center text-sm font-medium text-slate-200">
          {statusText}
        </div>
        <div className="text-center">
          <div className="text-xs uppercase tracking-wide text-slate-400">
            Best
          </div>
          <div className="text-2xl font-bold text-neon-purple">{best}</div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid aspect-square w-full max-w-md grid-cols-3 gap-3">
        {Array.from({ length: GRID }).map((_, i) => {
          const lit = activeTile === i;
          return (
            <button
              key={i}
              type="button"
              disabled={phase !== "input"}
              onClick={() => handleTile(i)}
              aria-label={`Tile ${i + 1}`}
              className={`aspect-square rounded-2xl border border-white/10 transition-all duration-150 ${
                tileColors[i]
              } ${
                lit
                  ? "scale-105 opacity-100 shadow-[0_0_30px_-4px_rgba(255,255,255,0.7)] ring-4 ring-white/70"
                  : "opacity-30 hover:opacity-60"
              } ${phase === "input" ? "cursor-pointer" : "cursor-default"}`}
            />
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={start}
          className="rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple px-8 py-2.5 text-sm font-semibold text-bg transition hover:brightness-110"
        >
          {phase === "idle" ? "▶ Start" : phase === "lost" ? "↻ Play again" : "↻ Restart"}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={muted}
          className="rounded-full border border-white/10 bg-bg-soft px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-bg-hover"
        >
          {muted ? "🔇 Muted" : "🔊 Sound"}
        </button>
      </div>
    </div>
  );
}
