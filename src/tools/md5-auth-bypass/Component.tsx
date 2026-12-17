"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  type: "md5" | "secure" | "malicious";
  user: string;
  x: number;
  y: number;
  speed: number;
}

export default function MD5AuthBypass() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [streak, setStreak] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const packetsRef = useRef<Packet[]>([]);
  const requestRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);
  const nextIdRef = useRef<number>(1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("md5_highscore");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {
      // ignore storage errors
    }
  }, []);

  const startGame = () => {
    setGameState("playing");
    setScore(0);
    setHealth(100);
    setStreak(0);
    packetsRef.current = [];
    lastSpawnRef.current = performance.now();
  };

  const handleAction = useCallback((actionType: "patch" | "drop" | "auth") => {
    if (gameState !== "playing") return;
    const packets = packetsRef.current;
    if (packets.length === 0) return;

    // Target the oldest packet (closest to bottom/gate)
    const target = packets.reduce((prev, curr) => (curr.y > prev.y ? curr : prev), packets[0]);

    let correct = false;
    if (actionType === "patch" && target.type === "md5") correct = true;
    if (actionType === "drop" && target.type === "malicious") correct = true;
    if (actionType === "auth" && target.type === "secure") correct = true;

    if (correct) {
      packetsRef.current = packets.filter((p) => p.id !== target.id);
      setScore((s) => {
        const newScore = s + 100 * (streak + 1);
        if (newScore > highScore) {
          setHighScore(newScore);
          try {
            localStorage.setItem("md5_highscore", newScore.toString());
          } catch {}
        }
        return newScore;
      });
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
      setHealth((h) => {
        const nh = h - 20;
        if (nh <= 0) setGameState("gameover");
        return Math.max(0, nh);
      });
    }
  }, [gameState, highScore, streak]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "a" || e.key === "1") handleAction("patch");
      if (e.key === "s" || e.key === "2") handleAction("drop");
      if (e.key === "d" || e.key === "3") handleAction("auth");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleAction]);

  const updateGame = useCallback((time: number) => {
    if (gameState !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (time - lastSpawnRef.current > 1200 - Math.min(600, score / 5)) {
      lastSpawnRef.current = time;
      const types: ("md5" | "secure" | "malicious")[] = ["md5", "secure", "malicious"];
      const type = types[Math.floor(Math.random() * types.length)];
      const users = ["root@db", "admin@cluster", "guest@node", "sys_daemon", "api_v2"];
      const user = users[Math.floor(Math.random() * users.length)];

      packetsRef.current.push({
        id: nextIdRef.current++,
        type,
        user,
        x: Math.random() * (canvas.width - 120) + 60,
        y: 20,
        speed: 1.2 + Math.min(2.5, score / 2000),
      });
    }

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 80);
    ctx.lineTo(canvas.width, canvas.height - 80);
    ctx.stroke();

    const nextPackets: Packet[] = [];
    for (const p of packetsRef.current) {
      p.y += p.speed;
      if (p.y >= canvas.height - 80) {
        setHealth((h) => {
          const nh = h - 15;
          if (nh <= 0) setGameState("gameover");
          return Math.max(0, nh);
        });
        setStreak(0);
      } else {
        nextPackets.push(p);

        ctx.fillStyle = p.type === "md5" ? "#f59e0b" : p.type === "malicious" ? "#ef4444" : "#10b981";
        ctx.fillRect(p.x - 50, p.y - 15, 100, 30);

        ctx.fillStyle = "#ffffff";
        ctx.font = "11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`${p.type.toUpperCase()}`, p.x, p.y - 3);
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "9px monospace";
        ctx.fillText(p.user, p.x, p.y + 10);
      }
    }
    packetsRef.current = nextPackets;

    requestRef.current = requestAnimationFrame(updateGame);
  }, [gameState, score]);

  useEffect(() => {
    if (gameState === "playing") {
      requestRef.current = requestAnimationFrame(updateGame);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, updateGame]);

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-950 text-slate-100 rounded-2xl max-w-xl mx-auto shadow-2xl border border-slate-800">
      <div className="w-full flex justify-between items-center mb-4 px-2">
        <div>
          <h1 className="text-xl font-black tracking-wider text-cyan-400">MD5 AUTH BYPASS</h1>
          <p className="text-xs text-slate-400">Secure the database cluster</p>
        </div>
        <div className="text-right">
          <div className="text-sm font-bold text-amber-400">Score: {score}</div>
          <div className="text-xs text-slate-400">High: {highScore}</div>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900 flex flex-col items-center">
        {gameState === "start" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/9ematrix p-6 text-center backdrop-blur-sm">
            <div className="text-4xl mb-2">🛡️</div>
            <h2 className="text-lg font-bold text-cyan-300 mb-2">Incoming DB Traffic Detected</h2>
            <p className="text-xs text-slate-300 mb-6 max-w-xs">
              Patch vulnerable MD5 logins, drop malicious brute-forcers, and authorize secure sessions before they breach the gateway!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg shadow-lg transition transform active:scale-95"
            >
              Start Operation
            </button>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center backdrop-blur-sm">
            <div className="text-4xl mb-2">💥</div>
            <h2 className="text-lg font-bold text-red-400 mb-1">Gateway Breached!</h2>
            <p className="text-xs text-slate-300 mb-4">Final Score: <span className="font-bold text-amber-400">{score}</span></p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg shadow-lg transition transform active:scale-95"
            >
              Reboot Gateway
            </button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={480} 
          height={320}
          className="w-full max-w-[480px] h-[320px] bg-slate-900 block"
        />

        <div className="w-full bg-slate-950 p-2 flex items-center justify-between border-t border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Integrity:</span>
            <div className="w-24 h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${health}%` }}
              />
            </div>
          </div>
          <div className="text-cyan-400 font-mono">Streak: x{streak}</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full mt-4">
        <button
          onClick={() => handleAction("patch")}
          className="flex flex-col items-center justify-center p-3 bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 rounded-xl text-amber-300 transition active:scale-95"
        >
          <span className="text-xs font-bold">PATCH MD5</span>
          <span className="text-[10px] text-amber-400/70">[Key A / 1]</span>
        </button>
        <button
          onClick={() => handleAction("drop")}
          className="flex flex-col items-center justify-center p-3 bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 rounded-xl text-red-300 transition active:scale-95"
        >
          <span className="text-xs font-bold">DROP ATTACK</span>
          <span className="text-[10px] text-red-400/70">[Key S / 2]</span>
        </button>
        <button
          onClick={() => handleAction("auth")}
          className="flex flex-col items-center justify-center p-3 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 rounded-xl text-emerald-300 transition active:scale-95"
        >
          <span className="text-xs font-bold">ALLOW SECURE</span>
          <span className="text-[10px] text-emerald-400/70">[Key D / 3]</span>
        </button>
      </div>
    </div>
  );
}