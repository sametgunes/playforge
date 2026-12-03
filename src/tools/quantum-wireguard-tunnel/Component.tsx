"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  targetNode: number;
  progress: number;
  speed: number;
  color: string;
}

const NODE_COLORS = ["text-cyan-400", "text-emerald-400", "text-fuchsia-400", "text-amber-400"];
const BG_COLORS = ["bg-cyan-950/40", "bg-emerald-950/40", "bg-fuchsia-950/40", "bg-amber-950/40"];
const BORDER_COLORS = ["border-cyan-500", "border-emerald-500", "border-fuchsia-500", "border-amber-500"];

export default function QuantumWireguardGame() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [stability, setStability] = useState<number>(100);
  const [streak, setStreak] = useState<number>(0);

  const packetsRef = useRef<Packet[]>([]);
  const nextIdRef = useRef<number>(1);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);

  const startGame = () => {
    setScore(0);
    setStability(100);
    setStreak(0);
    packetsRef.current = [];
    nextIdRef.current = 1;
    setGameState("playing");
  };

  const handleNodeClick = (nodeIndex: number) => {
    if (gameState !== "playing") return;

    const packets = packetsRef.current;
    const matchedIndex = packets.findIndex((p) => p.targetNode === nodeIndex);

    if (matchedIndex !== -1) {
      packets.splice(matchedIndex, 1);
      setScore((s) => s + 10 + streak * 2);
      setStreak((st) => st + 1);
      setStability((prev) => Math.min(100, prev + 3));
    } else {
      setStreak(0);
      setStability((prev) => Math.max(0, prev - 10));
    }
  };

  const updateGame = useCallback((time: number) => {
    if (!lastTimeRef.current) lastTimeRef.current = time;
    const delta = time - lastTimeRef.current;
    lastTimeRef.current = time;

    if (gameState === "playing") {
      spawnTimerRef.current += delta;
      if (spawnTimerRef.current > 1200 - Math.min(600, score * 3)) {
        spawnTimerRef.current = 0;
        const targetNode = Math.floor(Math.random() * 4);
        packetsRef.current.push({
          id: nextIdRef.current++,
          targetNode,
          progress: 0,
          speed: 0.35 + Math.min(0.4, score * 0.002),
          color: NODE_COLORS[targetNode],
        });
      }

      setStability((prev) => {
        const next = prev - delta * 0.015;
        if (next <= 0) {
          setGameState("gameover");
          return 0;
        }
        return next;
      });

      const packets = packetsRef.current;
      for (let i = packets.length - 1; i >= 0; i--) {
        packets[i].progress += packets[i].speed * (delta / 16);
        if (packets[i].progress >= 100) {
          packets.splice(i, 1);
          setStability((s) => Math.max(0, s - 15));
          setStreak(0);
        }
      }

      setScore((s) => s);
    }

    requestRef.current = requestAnimationFrame(updateGame);
  }, [gameState, score]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(updateGame);
    return () => cancelAnimationFrame(requestRef.current);
  }, [updateGame]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-800 shadow-2xl select-none w-full max-w-xl mx-auto">
      <div className="flex justify-between items-center w-full mb-4 px-2">
        <div>
          <h1 className="text-xl font-black tracking-wider text-cyan-400">🛡️ QUANTUM WIREGUARD</h1>
          <p className="text-xs text-slate-400">Secure tunnels against decoherence</p>
        </div>
        {gameState === "playing" && (
          <div className="text-right">
            <div className="text-lg font-bold text-emerald-400">Score: {score}</div>
            <div className="text-xs text-fuchsia-400">Streak: {streak}x</div>
          </div>
        )}
      </div>

      {gameState === "playing" && (
        <div className="w-full bg-slate-800 h-3 rounded-full mb-6 overflow-hidden border border-slate-700">
          <div
            className={`h-full transition-all duration-100 ${
              stability > 50 ? "bg-emerald-500" : stability > 20 ? "bg-amber-500" : "bg-rose-500 animate-pulse"
            }`}
            style={{ width: `${stability}%` }}
          />
        </div>
      )}

      {gameState === "start" && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-slate-300 max-w-sm mb-6">
            Data packets are streaming down unencrypted channels. Tap the correct Quantum Node matching each packet's signature before stability collapses!
          </p>
          <button
            onClick={startGame}
            className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg transition-transform active:scale-95"
          >
            Initialize Tunnel
          </button>
        </div>
      )}

      {gameState === "playing" && (
        <div className="relative w-full h-80 bg-slate-950/70 rounded-xl border border-slate-800 overflow-hidden flex flex-col justify-between p-4">
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
            <div className="w-48 h-48 rounded-full border-4 border-dashed border-cyan-400 animate-spin" />
          </div>

          <div className="relative z-10 flex flex-col gap-2">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-widest text-center">Incoming Packets</div>
            <div className="flex gap-2 justify-center min-h-[40px] flex-wrap">
              {packetsRef.current.map((p) => (
                <div
                  key={p.id}
                  className={`px-3 py-1 rounded-md text-xs font-mono font-bold bg-slate-900 border ${BORDER_COLORS[p.targetNode]} ${p.color} animate-pulse shadow-md flex items-center gap-1`}
                >
                  <span>pkt#{p.id}</span>
                  <span className="text-[10px] text-slate-400">({Math.round(p.progress)}%)</span>
                </div>
              ))}
              {packetsRef.current.length === 0 && (
                <span className="text-xs text-slate-600 italic">Secure stream stable...</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 relative z-10 mt-auto">
            {[0, 1, 2, 3].map((nodeIdx) => (
              <button
                key={nodeIdx}
                onClick={() => handleNodeClick(nodeIdx)}
                className={`p-4 rounded-xl border ${BORDER_COLORS[nodeIdx]} ${BG_COLORS[nodeIdx]} hover:bg-slate-800 transition-all active:scale-95 flex flex-col items-center justify-center shadow-md cursor-pointer`}
              >
                <span className={`text-sm font-bold ${NODE_COLORS[nodeIdx]}`}>
                  Node 0{nodeIdx + 1}
                </span>
                <span className="text-[10px] text-slate-400 mt-1">Tap to Route</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {gameState === "gameover" && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <h2 className="text-2xl font-black text-rose-500 mb-2">TUNNEL DECOHERED</h2>
          <p className="text-sm text-slate-300 mb-1">Post-quantum keys collapsed under heavy load.</p>
          <p className="text-lg font-bold text-cyan-400 mb-6">Final Score: {score}</p>
          <button
            onClick={startGame}
            className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg transition-transform active:scale-95"
          >
            Re-establish Link
          </button>
        </div>
      )}
    </div>
  );
}
