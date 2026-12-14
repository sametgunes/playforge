"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface WaveNote {
  id: number;
  dir: number; // 0: Left (A), 1: Down (S), 2: Up (K), 3: Right (L)
  dist: number; // 1.0 (spawn) down to 0 (center)
  speed: number;
  hit: boolean;
}

const DIRS = [
  { label: "L-SHIFT", key: "A", arrow: "←", color: "#38bdf8" },
  { label: "SPACE-L", key: "S", arrow: "↓", color: "#34d399" },
  { label: "SPACE-R", key: "K", arrow: "↑", color: "#fbbf24" },
  { label: "ENTER", key: "L", arrow: "→", color: "#f43f5e" },
];

const PASSWORDS = ["ROOT_HASH", "AES256_KEY", "HCP_TOKEN", "MAC_SENSOR", "KRYPTOS_LOG"];

export default function SeismoKeyGame() {
  const [gameState, setGameState] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [noise, setNoise] = useState(0);
  const [decryptedChars, setDecryptedChars] = useState(0);
  const [passIdx, setPassIdx] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; color: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const notesRef = useRef<WaveNote[]>([]);
  const nextSpawnRef = useRef<number>(0);
  const noteIdCounter = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("seismokey_high");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {}
  }, []);

  const playTone = useCallback((freq: number, type: OscillatorType = "sine", dur = 0.08) => {
    if (!soundEnabled) return;
    try {
      const ctx = audioCtxRef.current || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }, [soundEnabled]);

  const triggerHit = useCallback((dirIndex: number) => {
    if (gameState !== "playing") return;
    const hitWindow = 0.22;
    let hitNote: WaveNote | null = null;
    let bestDiff = 999;

    notesRef.current.forEach((n) => {
      if (!n.hit && n.dir === dirIndex) {
        const diff = Math.abs(n.dist - 0.2);
        if (diff < hitWindow && diff < bestDiff) {
          bestDiff = diff;
          hitNote = n;
        }
      }
    });

    if (hitNote) {
      (hitNote as WaveNote).hit = true;
      const perfect = bestDiff < 0.08;
      const pts = perfect ? 150 : 80;
      playTone(perfect ? 620 : 440, "triangle", 0.1);
      setScore((s) => s + pts * (1 + Math.floor(combo / 10)));
      setCombo((c) => c + 1);
      setNoise((n) => Math.max(0, n - 4));
      setFeedback({
        text: perfect ? "PERFECT SYNC" : "INTERCEPTED",
        color: perfect ? "#38bdf8" : "#34d399",
      });

      setDecryptedChars((dc) => {
        const currentPass = PASSWORDS[passIdx % PASSWORDS.length];
        if (dc + 1 >= currentPass.length) {
          playTone(880, "square", 0.25);
          setPassIdx((p) => p + 1);
          return 0;
        }
        return dc + 1;
      });
    } else {
      playTone(140, "sawtooth", 0.15);
      setCombo(0);
      setNoise((n) => {
        const next = n + 12;
        if (next >= 100) setGameState("gameover");
        return Math.min(100, next);
      });
      setFeedback({ text: "NOISE DETECTED", color: "#f43f5e" });
    }
  }, [gameState, combo, passIdx, playTone]);

  const startGame = () => {
    notesRef.current = [];
    setScore(0);
    setCombo(0);
    setNoise(0);
    setDecryptedChars(0);
    setPassIdx(0);
    setFeedback(null);
    setGameState("playing");
    playTone(523.25, "sine", 0.2);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState !== "playing") return;
      const k = e.key.toUpperCase();
      if (k === "A" || k === "ARROWLEFT") triggerHit(0);
      else if (k === "S" || k === "ARROWDOWN") triggerHit(1);
      else if (k === "K" || k === "ARROWUP") triggerHit(2);
      else if (k === "L" || k === "ARROWRIGHT") triggerHit(3);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameState, triggerHit]);

  useEffect(() => {
    if (gameState !== "playing") return;
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loop = (t: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(cx, cy) - 20;

      if (t > nextSpawnRef.current) {
        const speed = 0.006 + Math.min(0.008, (score / 5000) * 0.004);
        notesRef.current.push({
          id: noteIdCounter.current++,
          dir: Math.floor(Math.random() * 4),
          dist: 1.0,
          speed,
          hit: false,
        });
        const interval = Math.max(380, 850 - combo * 12);
        nextSpawnRef.current = t + interval;
      }

      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, w, h);

      // Draw radar rings & sensor core
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.5;
      [0.8, 0.5, 0.2].forEach((ratio) => {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Sensor target threshold ring
      ctx.strokeStyle = "#38bdf888";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.2, 0, Math.PI * 2);
      ctx.stroke();

      // Axis lines
      DIRS.forEach((d, i) => {
        const angle = (i * Math.PI) / 2 + Math.PI;
        ctx.strokeStyle = "#334155";
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * maxR, cy + Math.sin(angle) * maxR);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Central Accelerometer Node
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();

      // Update and draw vibrational shockwaves
      notesRef.current.forEach((n) => {
        if (n.hit) return;
        n.dist -= n.speed;
        const angle = (n.dir * Math.PI) / 2 + Math.PI;
        const currentR = maxR * n.dist;
        const px = cx + Math.cos(angle) * currentR;
        const py = cy + Math.sin(angle) * currentR;
        const dirInfo = DIRS[n.dir];

        // Waveform arc
        ctx.strokeStyle = dirInfo.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.stroke();

        // Acoustic ripple
        ctx.fillStyle = dirInfo.color + "44";
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Check missed notes
      notesRef.current = notesRef.current.filter((n) => {
        if (n.hit) return false;
        if (n.dist < 0.05) {
          setCombo(0);
          setNoise((prev) => {
            const next = prev + 15;
            if (next >= 100) setGameState("gameover");
            return Math.min(100, next);
          });
          playTone(160, "sawtooth", 0.1);
          return false;
        }
        return true;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, score, combo, playTone]);

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      try { localStorage.setItem("seismokey_high", score.toString()); } catch {}
    }
  }, [score, highScore]);

  const activePass = PASSWORDS[passIdx % PASSWORDS.length];

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] w-full max-w-xl mx-auto p-4 bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-2xl font-mono">
      {/* Top Banner */}
      <div className="flex items-center justify-between w-full pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-cyan-400 text-xl">📡</span>
          <div>
            <h1 className="text-sm font-bold tracking-wider text-cyan-400 uppercase">SeismoKey Intercept</h1>
            <p className="text-xs text-slate-500">Acoustic Motion-Sensor Side Channel</p>
          </div>
        </div>
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="px-2 py-1 text-xs border rounded border-slate-700 bg-slate-900 text-slate-400 hover:text-cyan-300"
        >
          {soundEnabled ? "AUDIO ON" : "MUTED"}
        </button>
      </div>

      {/* Status Indicators */}
      <div className="grid grid-cols-3 gap-2 w-full my-3 text-center text-xs">
        <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg">
          <span className="text-slate-400 block">SCORE</span>
          <span className="text-lg font-bold text-white">{score}</span>
        </div>
        <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg">
          <span className="text-slate-400 block">COMBO</span>
          <span className="text-lg font-bold text-amber-400">{combo}x</span>
        </div>
        <div className="p-2 bg-slate-900 border border-slate-800 rounded-lg">
          <span className="text-slate-400 block">HIGH SCORE</span>
          <span className="text-lg font-bold text-cyan-400">{highScore}</span>
        </div>
      </div>

      {/* Decryption Target & Distortion Bar */}
      <div className="w-full space-y-2 mb-2 text-xs">
        <div className="flex justify-between items-center bg-slate-900/90 px-3 py-1.5 rounded-lg border border-slate-800">
          <span className="text-slate-400">PAYLOAD:</span>
          <span className="tracking-widest font-bold text-emerald-400">
            {activePass.slice(0, decryptedChars)}
            <span className="text-slate-600">{"_".repeat(activePass.length - decryptedChars)}</span>
          </span>
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
            <span>SENSOR DISTORTION</span>
            <span className={noise > 70 ? "text-rose-500 font-bold" : "text-slate-400"}>{noise}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                noise > 70 ? "bg-rose-500" : noise > 40 ? "bg-amber-400" : "bg-cyan-500"
              }`}
              style={{ width: `${noise}%` }}
            />
          </div>
        </div>
      </div>

      {/* Radar Canvas */}
      <div className="relative w-full aspect-square max-w-[340px] my-1 rounded-xl overflow-hidden border border-slate-800 bg-[#090d16]">
        <canvas ref={canvasRef} width={340} height={340} className="w-full h-full block" />

        {feedback && (
          <div
            className="absolute top-3 left-1/2 -translate-x-1/2 text-xs font-bold px-2 py-0.5 rounded shadow-lg pointer-events-none"
            style={{ color: feedback.color, backgroundColor: "#020617ee" }}
          >
            {feedback.text}
          </div>
        )}

        {gameState !== "playing" && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center">
            {gameState === "gameover" ? (
              <>
                <span className="text-rose-500 font-bold text-lg mb-1">SENSOR LOCKOUT</span>
                <p className="text-xs text-slate-400 mb-3">Signal noise threshold exceeded 100%.</p>
              </>
            ) : (
              <>
                <span className="text-cyan-400 font-bold text-base mb-1">SIDE-CHANNEL LISTENER</span>
                <p className="text-xs text-slate-400 mb-4 max-w-xs">
                  Intercept keystroke ripples as they reach the central sensor ring.
                </p>
              </>
            )}
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-lg shadow-lg shadow-cyan-500/20 active:scale-95 transition-all"
            >
              {gameState === "gameover" ? "RE-ESTABLISH LINK" : "ENGAGE SENSOR"}
            </button>
          </div>
        )}
      </div>

      {/* Controls / Touchpads */}
      <div className="grid grid-cols-4 gap-2 w-full mt-3">
        {DIRS.map((d, i) => (
          <button
            key={d.key}
            onClick={() => triggerHit(i)}
            disabled={gameState !== "playing"}
            className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-slate-900 border border-slate-800 active:scale-90 active:bg-slate-800 disabled:opacity-40 transition-all cursor-pointer"
            style={{ borderBottomColor: d.color, borderBottomWidth: "3px" }}
          >
            <span className="text-xs text-slate-400">{d.label}</span>
            <span className="text-base font-bold text-white mt-0.5">{d.key}</span>
            <span className="text-xs text-slate-500">{d.arrow}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
