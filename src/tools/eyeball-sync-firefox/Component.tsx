"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  lane: 0 | 1;
  y: number;
  speed: number;
  targetType: number;
}

export default function EyeballSyncGame() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(3);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const packetsRef = useRef<Packet[]>([]);
  const scoreRef = useRef<number>(0);
  const streakRef = useRef<number>(0);
  const healthRef = useRef<number>(3);
  const gameStateRef = useRef<"start" | "playing" | "gameover">("start");
  const reqIdRef = useRef<number>(0);
  const nextIdRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);

  scoreRef.current = score;
  streakRef.current = streak;
  healthRef.current = health;
  gameStateRef.current = gameState;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("eyeball_sync_high");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {
      // ignore
    }
  }, []);

  const triggerAction = useCallback((laneIndex: 0 | 1) => {
    if (gameStateRef.current !== "playing") return;

    const packets = packetsRef.current;
    const targetZoneY = 380;
    const hitWindow = 40;

    const index = packets.findIndex(
      (p) => p.lane === laneIndex && Math.abs(p.y - targetZoneY) <= hitWindow
    );

    if (index !== -1) {
      packets.splice(index, 1);
      setScore((s) => {
        const newScore = s + 10 + streakRef.current * 2;
        if (newScore > highScore) {
          setHighScore(newScore);
          try {
            localStorage.setItem("eyeball_sync_high", newScore.toString());
          } catch {
            // ignore
          }
        }
        return newScore;
      });
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
      setHealth((h) => {
        const nextH = h - 1;
        if (nextH <= 0) {
          setGameState("gameover");
        }
        return nextH;
      });
    }
  }, [highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        triggerAction(0);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        triggerAction(1);
      } else if (e.key === " " && gameStateRef.current !== "playing") {
        e.preventDefault();
        startGame();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerAction]);

  const startGame = () => {
    setScore(0);
    setStreak(0);
    setHealth(3);
    packetsRef.current = [];
    nextIdRef.current = 0;
    lastSpawnRef.current = performance.now();
    setGameState("playing");
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = time - lastTime;
      lastTime = time;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background grid
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();

      if (gameStateRef.current === "playing") {
        // Spawn packets
        if (time - lastSpawnRef.current > Math.max(500, 1400 - scoreRef.current * 3)) {
          lastSpawnRef.current = time;
          const lane = Math.random() < 0.5 ? 0 : 1;
          const speed = 2.5 + Math.min(3.5, scoreRef.current / 150);
          packetsRef.current.push({
            id: nextIdRef.current++,
            lane,
            y: 20,
            speed,
            targetType: Math.floor(Math.random() * 3),
          });
        }

        // Update packets
        const currentPackets = packetsRef.current;
        for (let i = currentPackets.length - 1; i >= 0; i--) {
          const p = currentPackets[i];
          p.y += p.speed;

          // Missed packet check
          if (p.y > 450) {
            currentPackets.splice(i, 1);
            setStreak(0);
            setHealth((h) => {
              const nextH = h - 1;
              if (nextH <= 0) {
                setGameState("gameover");
              }
              return nextH;
            });
          }
        }
      }

      // Draw target zone
      ctx.fillStyle = "rgba(56, 189, 248, 0.15)";
      ctx.fillRect(0, 360, canvas.width, 40);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 360, canvas.width, 40);

      // Draw packets
      packetsRef.current.forEach((p) => {
        const x = p.lane === 0 ? 100 : 300;
        ctx.fillStyle = p.lane === 0 ? "#a855f7" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(x, p.y, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.font = "12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.lane === 0 ? "L" : "R", x, p.y);
      });

      reqIdRef.current = requestAnimationFrame(loop);
    };

    reqIdRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(reqIdRef.current);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 p-4 select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col items-center">
        <div className="flex justify-between w-full mb-4 text-sm font-medium text-slate-400">
          <span>HighScore: <strong className="text-cyan-400">{highScore}</strong></span>
          <span>Streak: <strong className="text-purple-400">{streak}x</strong></span>
          <span>Lives: <strong className="text-rose-400">{ "❤️".repeat(Math.max(0, health)) }</strong></span>
        </div>

        <div className="relative w-[400px] h-[450px] bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
          <canvas
            ref={canvasRef}
            width={400}
            height={450}
            className="w-full h-full block"
          />

          {gameState === "start" && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="text-5xl mb-3">👁️</div>
              <h1 className="text-2xl font-bold text-cyan-400 mb-2">Eyeball Sync</h1>
              <p className="text-slate-300 text-sm mb-6">
                Match parallel data packets as they hit the target zone. Use Left/Right arrows or on-screen buttons.
              </p>
              <button
                onClick={startGame}
                className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-all shadow-lg shadow-cyan-500/25"
              >
                Start Syncing
              </button>
            </div>
          )}

          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="text-5xl mb-3">💥</div>
              <h2 className="text-2xl font-bold text-rose-400 mb-1">Connection Dropped</h2>
              <p className="text-slate-400 text-sm mb-4">Final Score: <strong className="text-white">{score}</strong></p>
              <button
                onClick={startGame}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-purple-600/25"
              >
                Re-Establish Link
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 w-full mt-4">
          <button
            onClick={() => triggerAction(0)}
            className="py-4 bg-purple-900/50 hover:bg-purple-800/60 active:scale-95 border border-purple-700/50 rounded-xl font-bold text-purple-300 transition-all"
          >
            Lane A (Left / A)
          </button>
          <button
            onClick={() => triggerAction(1)}
            className="py-4 bg-cyan-900/50 hover:bg-cyan-800/60 active:scale-95 border border-cyan-700/50 rounded-xl font-bold text-cyan-300 transition-all"
          >
            Lane B (Right / D)
          </button>
        </div>
      </div>
    </div>
  );
}
