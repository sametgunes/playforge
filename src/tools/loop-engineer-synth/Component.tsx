"use client";
import { useState, useEffect, useRef, useCallback } from "react";

export default function LoopEngineerSynth() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [stability, setStability] = useState<number>(100);
  const [angle, setAngle] = useState<number>(0);
  const [targetAngle, setTargetAngle] = useState<number>(180);

  const audioContextRef = useRef<AudioContext | null>(null);
  const requestRef = useRef<number>(0);
  const stabilityRef = useRef<number>(100);
  const scoreRef = useRef<number>(0);
  const streakRef = useRef<number>(0);
  const angleRef = useRef<number>(0);
  const targetAngleRef = useRef<number>(180);

  stabilityRef.current = stability;
  scoreRef.current = score;
  streakRef.current = streak;
  angleRef.current = angle;
  targetAngleRef.current = targetAngle;

  const playTone = useCallback((freq: number, type: OscillatorType = "sine") => {
    try {
      if (!audioContextRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioContextRef.current = new AudioContextClass();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {
      // Ignore audio constraints
    }
  }, []);

  const spawnNewTarget = useCallback(() => {
    const randomOffset = Math.floor(Math.random() * 240) + 60;
    setTargetAngle((prev) => (prev + randomOffset) % 360);
  }, []);

  const startGame = () => {
    setScore(0);
    setStreak(0);
    setStability(100);
    setAngle(0);
    spawnNewTarget();
    setGameState("playing");
  };

  const handleTap = useCallback(() => {
    if (gameState !== "playing") {
      startGame();
      return;
    }

    const diff = Math.abs((angleRef.current - targetAngleRef.current + 540) % 360 - 180);
    if (diff < 25) {
      // Success
      playTone(440 + streakRef.current * 30, "triangle");
      setScore((s) => s + 10 + streakRef.current * 2);
      setStreak((st) => st + 1);
      setStability((stab) => Math.min(100, stab + 10));
      spawnNewTarget();
    } else {
      // Miss
      playTone(150, "sawtooth");
      setStreak(0);
      setStability((stab) => {
        const next = stab - 25;
        if (next <= 0) {
          setGameState("gameover");
          return 0;
        }
        return next;
      });
    }
  }, [gameState, playTone, spawnNewTarget]);

  useEffect(() => {
    if (gameState !== "playing") return;

    let lastTime = performance.now();
    const animate = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      setAngle((prev) => (prev + delta * 120) % 360);

      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleTap]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] w-full max-w-xl mx-auto p-6 bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 select-none">
      <div className="flex items-center justify-between w-full mb-4 px-2">
        <div>
          <h2 className="text-xl font-black tracking-wider text-cyan-400">LOOP ENGINEER</h2>
          <p className="text-xs text-slate-400">Synchronize audio frequencies</p>
        </div>
        <div className="text-right">
          <div className="text-sm text-slate-400">Score</div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">{score}</div>
        </div>
      </div>

      <div className="w-full bg-slate-800 h-3 rounded-full mb-6 overflow-hidden border border-slate-700">
        <div
          className="bg-gradient-to-r from-red-500 via-amber-500 to-cyan-400 h-full transition-all duration-150"
          style={{ width: `${stability}%` }}
        />
      </div>

      <div
        onClick={handleTap}
        className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full border-4 border-slate-700 bg-slate-950 flex items-center justify-center cursor-pointer shadow-inner overflow-hidden group"
      >
        {/* Target Indicator */}
        <div
          className="absolute w-full h-full pointer-events-none"
          style={{ transform: `rotate(${targetAngle}deg)` }}
        >
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-6 h-6 bg-cyan-500 rounded-full shadow-[0_0_15px_rgba(6,182,212,0.8)] border-2 border-white animate-pulse" />
        </div>

        {/* Rotating Orbital */}
        <div
          className="absolute w-full h-full pointer-events-none"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <div className="absolute top-8 left-1/2 -translate-x-1/2 w-4 h-4 bg-emerald-400 rounded-full shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
        </div>

        {/* Center UI */}
        <div className="absolute text-center z-10">
          {gameState === "start" && (
            <div className="p-4">
              <p className="text-lg font-bold text-cyan-300 mb-2">TAP TO START</p>
              <p className="text-xs text-slate-400">Press Space or Tap when nodes align</p>
            </div>
          )}
          {gameState === "playing" && (
            <div>
              <div className="text-3xl font-black font-mono text-cyan-400">{streak}x</div>
              <div className="text-xs text-slate-400 tracking-wider">STREAK</div>
            </div>
          )}
          {gameState === "gameover" && (
            <div>
              <p className="text-red-400 font-bold text-lg">LOOP COLLAPSED</p>
              <p className="text-xs text-slate-300 mt-1">Tap to Retry</p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 text-center">
        <button
          onClick={handleTap}
          className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-black rounded-xl shadow-lg transition-transform active:scale-95 cursor-pointer"
        >
          {gameState === "playing" ? "TAP BEAT" : "START ENGINE"}
        </button>
      </div>
    </div>
  );
}