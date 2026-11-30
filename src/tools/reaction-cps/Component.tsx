"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

type Mode = "reaction" | "cps";

const LS_KEY = "pf_reaction_cps_best";

interface Bests {
  reaction: number | null; // ms, lower is better
  cps: number | null; // clicks per second, higher is better
}

function loadBests(): Bests {
  if (typeof window === "undefined") return { reaction: null, cps: null };
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return { reaction: null, cps: null };
    const parsed = JSON.parse(raw) as Partial<Bests>;
    return {
      reaction:
        typeof parsed.reaction === "number" ? parsed.reaction : null,
      cps: typeof parsed.cps === "number" ? parsed.cps : null,
    };
  } catch {
    return { reaction: null, cps: null };
  }
}

function saveBests(b: Bests) {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(b));
  } catch {
    /* storage blocked — ignore */
  }
}

/* ------------------------------------------------------------------ */
/*  Reaction mode                                                      */
/* ------------------------------------------------------------------ */

type ReactionState = "idle" | "waiting" | "ready" | "result" | "tooSoon";

function ReactionGame({
  best,
  onNewBest,
}: {
  best: number | null;
  onNewBest: (ms: number) => void;
}) {
  const [state, setState] = useState<ReactionState>("idle");
  const [result, setResult] = useState<number | null>(null);
  const startRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const arm = useCallback(() => {
    setResult(null);
    setState("waiting");
    const delay = 1200 + Math.random() * 2800; // 1.2s – 4s
    clearTimer();
    timerRef.current = setTimeout(() => {
      startRef.current = performance.now();
      setState("ready");
    }, delay);
  }, []);

  const handleClick = () => {
    if (state === "idle" || state === "result" || state === "tooSoon") {
      arm();
      return;
    }
    if (state === "waiting") {
      // clicked before green
      clearTimer();
      setState("tooSoon");
      return;
    }
    if (state === "ready") {
      const ms = Math.round(performance.now() - startRef.current);
      setResult(ms);
      setState("result");
      if (best === null || ms < best) onNewBest(ms);
    }
  };

  useEffect(() => () => clearTimer(), []);

  const palette: Record<ReactionState, string> = {
    idle: "from-slate-700 to-slate-800",
    waiting: "from-rose-600 to-red-700",
    ready: "from-emerald-500 to-green-600",
    result: "from-cyan-600 to-blue-700",
    tooSoon: "from-amber-500 to-orange-600",
  };

  const label: Record<ReactionState, string> = {
    idle: "Click to start",
    waiting: "Wait for green…",
    ready: "CLICK!",
    result: result !== null ? `${result} ms` : "",
    tooSoon: "Too soon! Click to retry",
  };

  const sub: Record<ReactionState, string> = {
    idle: "Test your reflexes",
    waiting: "…don't click yet",
    ready: "right now!",
    result:
      result !== null
        ? result < 200
          ? "⚡ Lightning fast"
          : result < 280
          ? "🔥 Great reflexes"
          : result < 400
          ? "👍 Solid"
          : "🐢 Keep practising"
        : "",
    tooSoon: "You jumped the gun",
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label[state]}
      className={`flex h-[60vh] max-h-[560px] min-h-[320px] w-full select-none flex-col items-center justify-center gap-3 rounded-2xl bg-gradient-to-br ${palette[state]} text-center text-white transition-colors duration-150 focus:outline-none focus:ring-4 focus:ring-cyan-400/40`}
    >
      <span className="text-4xl font-extrabold tracking-tight sm:text-6xl">
        {label[state]}
      </span>
      <span className="text-base font-medium text-white/80 sm:text-lg">
        {sub[state]}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  CPS mode                                                           */
/* ------------------------------------------------------------------ */

const CPS_DURATION = 5; // seconds

function CpsGame({
  best,
  onNewBest,
}: {
  best: number | null;
  onNewBest: (cps: number) => void;
}) {
  const [clicks, setClicks] = useState(0);
  const [remaining, setRemaining] = useState(CPS_DURATION);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const rafRef = useRef<number | null>(null);
  const endAtRef = useRef(0);

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setRunning(false);
    setFinished(true);
  }, []);

  const tick = useCallback(() => {
    const left = Math.max(0, (endAtRef.current - performance.now()) / 1000);
    setRemaining(left);
    if (left <= 0) {
      stop();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [stop]);

  const handleArea = () => {
    if (finished) {
      // reset
      setFinished(false);
      setClicks(0);
      setRemaining(CPS_DURATION);
      return;
    }
    if (!running) {
      setRunning(true);
      setClicks(1);
      endAtRef.current = performance.now() + CPS_DURATION * 1000;
      rafRef.current = requestAnimationFrame(tick);
      return;
    }
    setClicks((c) => c + 1);
  };

  const cps = finished ? +(clicks / CPS_DURATION).toFixed(2) : 0;

  useEffect(() => {
    if (finished && cps > 0 && (best === null || cps > best)) onNewBest(cps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  const liveCps = running
    ? +(clicks / Math.max(0.001, CPS_DURATION - remaining)).toFixed(1)
    : 0;

  return (
    <button
      type="button"
      onClick={handleArea}
      className="relative flex h-[60vh] max-h-[560px] min-h-[320px] w-full select-none flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-700 to-fuchsia-800 text-center text-white focus:outline-none focus:ring-4 focus:ring-fuchsia-400/40"
    >
      {!running && !finished && (
        <>
          <span className="text-4xl font-extrabold sm:text-6xl">Click Speed</span>
          <span className="text-lg text-white/80">
            Click as fast as you can for {CPS_DURATION} seconds
          </span>
          <span className="mt-2 rounded-full bg-white/15 px-4 py-1 text-sm">
            Tap anywhere to begin
          </span>
        </>
      )}

      {running && (
        <>
          <span className="text-7xl font-black tabular-nums sm:text-8xl">
            {clicks}
          </span>
          <span className="text-xl text-white/85">clicks</span>
          <div className="mt-4 h-2 w-3/4 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-75"
              style={{ width: `${(remaining / CPS_DURATION) * 100}%` }}
            />
          </div>
          <span className="mt-2 text-sm text-white/70">
            {remaining.toFixed(1)}s left · {liveCps} CPS
          </span>
        </>
      )}

      {finished && (
        <>
          <span className="text-2xl text-white/80">Your score</span>
          <span className="text-7xl font-black tabular-nums sm:text-8xl">
            {cps}
          </span>
          <span className="text-xl text-white/85">clicks / second</span>
          <span className="mt-3 rounded-full bg-white/15 px-4 py-1 text-sm">
            Tap to try again
          </span>
        </>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Shell with mode switch, best scores, share                         */
/* ------------------------------------------------------------------ */

export default function ReactionCps() {
  const [mode, setMode] = useState<Mode>("reaction");
  const [bests, setBests] = useState<Bests>({ reaction: null, cps: null });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setBests(loadBests());
  }, []);

  const setReactionBest = (ms: number) =>
    setBests((prev) => {
      const next = { ...prev, reaction: ms };
      saveBests(next);
      return next;
    });

  const setCpsBest = (cps: number) =>
    setBests((prev) => {
      const next = { ...prev, cps };
      saveBests(next);
      return next;
    });

  const share = async () => {
    const parts: string[] = [];
    if (bests.reaction !== null)
      parts.push(`⚡ Reaction: ${bests.reaction}ms`);
    if (bests.cps !== null) parts.push(`🖱️ Click speed: ${bests.cps} CPS`);
    const text =
      parts.length > 0
        ? `My best scores on Reaction & CPS Test — ${parts.join(
            " · "
          )}. Can you beat me?`
        : "Test your reaction time and click speed!";
    const url = typeof window !== "undefined" ? window.location.href : "";

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Reaction & CPS Test", text, url });
        return;
      } catch {
        /* user cancelled — fall through to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Mode switch */}
      <div className="flex items-center justify-center gap-2">
        <div className="inline-flex rounded-full bg-bg-soft p-1">
          {(["reaction", "cps"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                mode === m
                  ? "bg-neon-cyan text-bg shadow-glow"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {m === "reaction" ? "⚡ Reaction" : "🖱️ Click Speed"}
            </button>
          ))}
        </div>
      </div>

      {mode === "reaction" ? (
        <ReactionGame best={bests.reaction} onNewBest={setReactionBest} />
      ) : (
        <CpsGame best={bests.cps} onNewBest={setCpsBest} />
      )}

      {/* Scoreboard */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/5 bg-bg-card p-4 text-center">
          <div className="text-xs uppercase tracking-wide text-slate-400">
            Best reaction
          </div>
          <div className="text-2xl font-bold text-neon-cyan">
            {bests.reaction !== null ? `${bests.reaction} ms` : "—"}
          </div>
        </div>
        <div className="rounded-xl border border-white/5 bg-bg-card p-4 text-center">
          <div className="text-xs uppercase tracking-wide text-slate-400">
            Best click speed
          </div>
          <div className="text-2xl font-bold text-neon-purple">
            {bests.cps !== null ? `${bests.cps} CPS` : "—"}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={share}
        className="mx-auto rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple px-6 py-2.5 text-sm font-semibold text-bg transition hover:brightness-110"
      >
        {copied ? "✓ Copied to clipboard" : "📣 Share my scores"}
      </button>
    </div>
  );
}
