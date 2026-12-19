"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Block {
  id: number;
  lane: number;
  y: number;
  corrupt: boolean;
  pieceId: number;
  hit: boolean;
}

export default function SwarmTriage() {
  const [gameState, setGameState] = useState<"IDLE" | "PLAYING" | "GAMEOVER">("IDLE");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [throughput, setThroughput] = useState<number>(1.2);
  const [flashMsg, setFlashMsg] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const blocksRef = useRef<Block[]>([]);
  const nextIdRef = useRef<number>(1);
  const lastSpawnRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const healthRef = useRef<number>(100);
  const multRef = useRef<number>(1);
  const stateRef = useRef<"IDLE" | "PLAYING" | "GAMEOVER">("IDLE");
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("swarm_triage_hi");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {}
  }, []);

  const playBeep = useCallback((freq: number, type: OscillatorType = "sine", dur: number = 0.08) => {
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
  }, []);

  const showNotice = (msg: string) => {
    setFlashMsg(msg);
    setTimeout(() => setFlashMsg((cur) => (cur === msg ? null : cur)), 700);
  };

  const startGame = () => {
    blocksRef.current = [];
    scoreRef.current = 0;
    healthRef.current = 100;
    multRef.current = 1;
    stateRef.current = "PLAYING";
    setScore(0);
    setHealth(100);
    setMultiplier(1);
    setThroughput(1.2);
    setGameState("PLAYING");
    lastSpawnRef.current = performance.now();
    playBeep(440, "sine", 0.15);
  };

  const endGame = useCallback(() => {
    stateRef.current = "GAMEOVER";
    setGameState("GAMEOVER");
    playBeep(120, "sawtooth", 0.4);
    setHighScore((prev) => {
      const best = Math.max(prev, scoreRef.current);
      try { localStorage.setItem("swarm_triage_hi", best.toString()); } catch {}
      return best;
    });
  }, [playBeep]);

  const handleLaneAction = useCallback((laneIndex: number) => {
    if (stateRef.current !== "PLAYING") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const triageY = canvas.height - 70;
    const hitWindow = 45;

    const target = blocksRef.current.find(
      (b) => !b.hit && b.lane === laneIndex && Math.abs(b.y - triageY) <= hitWindow
    );

    if (target) {
      target.hit = true;
      if (target.corrupt) {
        healthRef.current = Math.max(0, healthRef.current - 25);
        multRef.current = 1;
        setHealth(healthRef.current);
        setMultiplier(1);
        playBeep(90, "sawtooth", 0.25);
        showNotice("CORRUPT INGEST -25%");
        if (healthRef.current <= 0) endGame();
      } else {
        const points = 100 * multRef.current;
        scoreRef.current += points;
        multRef.current = Math.min(8, multRef.current + 1);
        setScore(scoreRef.current);
        setMultiplier(multRef.current);
        setThroughput((t) => Number((t + 0.15).toFixed(2)));
        playBeep(350 + laneIndex * 120, "triangle", 0.08);
      }
    } else {
      multRef.current = 1;
      setMultiplier(1);
      playBeep(180, "square", 0.05);
    }
  }, [endGame, playBeep]);

  const handlePurge = useCallback(() => {
    if (stateRef.current !== "PLAYING") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const triageY = canvas.height - 70;
    const hitWindow = 65;

    let purgedAny = false;
    blocksRef.current.forEach((b) => {
      if (!b.hit && b.corrupt && Math.abs(b.y - triageY) <= hitWindow) {
        b.hit = true;
        purgedAny = true;
      }
    });

    if (purgedAny) {
      scoreRef.current += 250 * multRef.current;
      setScore(scoreRef.current);
      playBeep(880, "sawtooth", 0.15);
      showNotice("HASH PURGED! +250");
    } else {
      playBeep(140, "noise" as OscillatorType, 0.05);
    }
  }, [playBeep]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        handlePurge();
      } else if (e.key === "d" || e.key === "D" || e.key === "1") handleLaneAction(0);
      else if (e.key === "f" || e.key === "F" || e.key === "2") handleLaneAction(1);
      else if (e.key === "j" || e.key === "J" || e.key === "3") handleLaneAction(2);
      else if (e.key === "k" || e.key === "K" || e.key === "4") handleLaneAction(3);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleLaneAction, handlePurge]);

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const laneColors = ["#06b6d4", "#10b981", "#8b5cf6", "#f59e0b"];

    const loop = (timestamp: number) => {
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const laneWidth = canvas.width / 4;
      const triageY = canvas.height - 70;

      // Draw lanes
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(i * laneWidth, 0);
        ctx.lineTo(i * laneWidth, canvas.height);
        ctx.stroke();
      }

      // Triage Band Target
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.fillRect(0, triageY - 24, canvas.width, 48);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(4, triageY - 24, canvas.width - 8, 48);
      ctx.setLineDash([]);

      if (stateRef.current === "PLAYING") {
        const baseSpeed = 2.4 + Math.min(scoreRef.current / 4000, 3.5);
        const spawnInterval = Math.max(380, 850 - scoreRef.current / 30);

        if (timestamp - lastSpawnRef.current > spawnInterval) {
          const lane = Math.floor(Math.random() * 4);
          const isCorrupt = Math.random() < 0.28;
          blocksRef.current.push({
            id: nextIdRef.current++,
            lane,
            y: -20,
            corrupt: isCorrupt,
            pieceId: Math.floor(Math.random() * 900) + 100,
            hit: false,
          });
          lastSpawnRef.current = timestamp;
        }

        for (let i = blocksRef.current.length - 1; i >= 0; i--) {
          const b = blocksRef.current[i];
          b.y += baseSpeed;

          if (!b.hit) {
            const cx = b.lane * laneWidth + laneWidth / 2;
            ctx.save();
            if (b.corrupt) {
              ctx.fillStyle = "#ef4444";
              ctx.shadowColor = "#f87171";
              ctx.shadowBlur = 10;
            } else {
              ctx.fillStyle = laneColors[b.lane];
              ctx.shadowColor = laneColors[b.lane];
              ctx.shadowBlur = 6;
            }
            ctx.beginPath();
            ctx.roundRect(cx - 24, b.y - 12, 48, 24, 6);
            ctx.fill();
            ctx.restore();

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 10px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(b.corrupt ? "ERR" : `#${b.pieceId}`, cx, b.y);
          }

          // Missed checks
          if (b.y > canvas.height + 15) {
            if (!b.hit && !b.corrupt) {
              healthRef.current = Math.max(0, healthRef.current - 8);
              multRef.current = 1;
              setHealth(healthRef.current);
              setMultiplier(1);
              if (healthRef.current <= 0) endGame();
            }
            blocksRef.current.splice(i, 1);
          }
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [endGame]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] w-full max-w-lg mx-auto p-4 bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-2xl select-none font-sans">
      <div className="w-full flex items-center justify-between mb-2 px-1 text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>SWARM SPEED: <strong className="text-cyan-400">{throughput} Gbps</strong></span>
        </div>
        <div>RATIO MULT: <strong className="text-amber-400">{multiplier}x</strong></div>
      </div>

      <div className="w-full flex items-center justify-between mb-3 px-1">
        <div className="text-lg font-bold tracking-tight text-white">
          PEER CHUNKS: <span className="text-emerald-400 font-mono">{score}</span>
        </div>
        <div className="text-xs font-mono text-slate-400">
          RECORD: <span className="text-amber-300 font-bold">{highScore}</span>
        </div>
      </div>

      {/* Health / Integrity Bar */}
      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden mb-3 border border-slate-700/60">
        <div
          className={`h-full transition-all duration-150 ${
            health > 50 ? "bg-emerald-500" : health > 25 ? "bg-amber-500" : "bg-red-500"
          }`}
          style={{ width: `${health}%` }}
        />
      </div>

      {/* Main Canvas Area */}
      <div className="relative w-full aspect-[4/5] max-h-[380px] bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
        <canvas ref={canvasRef} width={340} height={400} className="w-full h-full block" />

        {flashMsg && (
          <div className="absolute top-4 bg-red-950/90 border border-red-500/50 text-red-300 px-3 py-1 rounded-md text-xs font-mono font-bold animate-bounce shadow-lg pointer-events-none">
            {flashMsg}
          </div>
        )}

        {gameState === "IDLE" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-3xl mb-1">⚡</div>
            <h2 className="text-xl font-bold text-cyan-300 mb-1 tracking-wide">SWARM SEED TRIAGE</h2>
            <p className="text-xs text-slate-300 mb-4 max-w-xs leading-relaxed">
              Route incoming pieces into lanes. Catch verified blocks in the target ring. PURGE corrupted hashes before memory breach!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl text-sm transition-transform active:scale-95 shadow-lg shadow-cyan-500/25"
            >
              CONNECT TO SWARM
            </button>
          </div>
        )}

        {gameState === "GAMEOVER" && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-red-400 text-3xl font-black mb-1">SWARM COLLAPSE</div>
            <p className="text-xs text-slate-400 mb-2 font-mono">CACHE INTEGRITY DEPLETED</p>
            <div className="text-2xl font-bold text-white mb-4 font-mono">
              SCORE: <span className="text-emerald-400">{score}</span>
            </div>
            <button
              onClick={startGame}
              className="px-6 py-2 bg-gradient-to-r from-emerald-400 to-cyan-500 hover:from-emerald-300 hover:to-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition-transform active:scale-95 shadow-md shadow-emerald-500/20"
            >
              RESTART PEER NODE
            </button>
          </div>
        )}
      </div>

      {/* Mobile & Desktop Action Controls */}
      <div className="w-full grid grid-cols-4 gap-2 mt-3">
        {["D / 1", "F / 2", "J / 3", "K / 4"].map((keyLabel, idx) => (
          <button
            key={idx}
            onPointerDown={(e) => {
              e.preventDefault();
              handleLaneAction(idx);
            }}
            className="flex flex-col items-center justify-center py-2.5 bg-slate-800/90 hover:bg-slate-700/80 active:bg-cyan-600 active:text-slate-950 rounded-xl border border-slate-700 text-xs font-mono font-bold transition-all"
          >
            <span>LANE {idx + 1}</span>
            <span className="text-[10px] text-slate-400">[{keyLabel}]</span>
          </button>
        ))}
      </div>

      {/* Purge Controller Bar */}
      <button
        onPointerDown={(e) => {
          e.preventDefault();
          handlePurge();
        }}
        className="w-full mt-2 py-3 bg-gradient-to-r from-red-600/80 to-rose-700/80 hover:from-red-500 hover:to-rose-600 active:scale-[0.98] border border-red-500/40 rounded-xl text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/40"
      >
        <span>⚠️ HASH PURGE</span>
        <span className="text-[10px] opacity-75">[SPACEBAR]</span>
      </button>
    </div>
  );
}