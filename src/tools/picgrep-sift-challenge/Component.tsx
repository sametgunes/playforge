"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface NodeItem {
  id: number;
  symbol: string;
  isTarget: boolean;
  isCorrupt: boolean;
}

const SYMBOLS = ["📁", "🖼️", "📂", "📄", "📊", "💻", "🔒", "⚡"];

export default function PicgrepChallenge() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [nodes, setNodes] = useState<NodeItem[]>([]);
  const [targetSymbol, setTargetSymbol] = useState<string>("📁");
  const [combo, setCombo] = useState<number>(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const generateWave = useCallback(() => {
    const newTarget = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
    setTargetSymbol(newTarget);

    const count = 12;
    const targetCount = 2 + Math.floor(Math.random() * 3);
    const newNodes: NodeItem[] = [];

    let targetsPlaced = 0;
    for (let i = 0; i < count; i++) {
      let symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
      let isTarget = false;

      if (targetsPlaced < targetCount && (count - i <= targetCount - targetsPlaced || Math.random() > 0.5)) {
        symbol = newTarget;
        isTarget = true;
        targetsPlaced++;
      } else if (symbol === newTarget) {
        symbol = SYMBOLS[(SYMBOLS.indexOf(newTarget) + 1) % SYMBOLS.length];
      }

      const isCorrupt = Math.random() < 0.2;

      newNodes.push({
        id: i,
        symbol,
        isTarget,
        isCorrupt,
      });
    }

    setNodes(newNodes.sort(() => Math.random() - 0.5));
  }, []);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setCombo(0);
    setGameState("playing");
    generateWave();
  };

  useEffect(() => {
    if (gameState === "playing") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setGameState("gameover");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [gameState]);

  const handleNodeClick = (node: NodeItem) => {
    if (gameState !== "playing") return;

    if (node.isCorrupt) {
      setCombo(0);
      setScore((s) => Math.max(0, s - 50));
      setTimeLeft((t) => Math.max(0, t - 3));
      generateWave();
      return;
    }

    if (node.isTarget) {
      const newCombo = combo + 1;
      setCombo(newCombo);
      setScore((s) => s + 100 * Math.min(newCombo, 5));
      generateWave();
    } else {
      setCombo(0);
      setScore((s) => Math.max(0, s - 20));
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[450px] bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-700 shadow-2xl max-w-lg mx-auto">
      <div className="w-full flex items-center justify-between mb-4 px-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔍</span>
          <h1 className="font-bold text-lg text-cyan-400">Picgrep Sift</h1>
        </div>
        {gameState === "playing" && (
          <div className="flex gap-4 text-sm">
            <span className="bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              ⏱️ <strong className="text-amber-400">{timeLeft}s</strong>
            </span>
            <span className="bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              ⭐ <strong className="text-emerald-400">{score}</strong>
            </span>
          </div>
        )}
      </div>

      {gameState === "start" && (
        <div className="flex flex-col items-center text-center p-6 bg-slate-800/60 rounded-xl border border-slate-700 w-full">
          <p className="text-slate-300 mb-6 text-sm">
            Scan incoming visual feeds. Filter out matching target symbols quickly while avoiding corrupted error blocks!
          </p>
          <button
            onClick={startGame}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 py-3 rounded-xl transition shadow-lg"
          >
            Start Sifting
          </button>
        </div>
      )}

      {gameState === "playing" && (
        <div className="w-full flex flex-col items-center">
          <div className="mb-4 bg-slate-800/80 px-4 py-2 rounded-xl border border-cyan-500/40 flex items-center gap-3">
            <span className="text-xs text-slate-400 uppercase tracking-wider">Target Pattern:</span>
            <span className="text-3xl animate-pulse">{targetSymbol}</span>
            {combo > 1 && (
              <span className="ml-auto text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-bold">
                {combo}x Streak
              </span>
            )}
          </div>

          <div className="grid grid-cols-4 gap-3 w-full max-w-sm">
            {nodes.map((node) => (
              <button
                key={node.id}
                onClick={() => handleNodeClick(node)}
                className={`h-16 rounded-xl text-2xl flex items-center justify-center transition transform active:scale-95 border ${
                  node.isCorrupt
                    ? "bg-rose-950/40 border-rose-600/50 hover:bg-rose-900/50"
                    : "bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-cyan-500"
                }`}
              >
                {node.isCorrupt ? "💥" : node.symbol}
              </button>
            ))}
          </div>
        </div>
      )}

      {gameState === "gameover" && (
        <div className="flex flex-col items-center text-center p-6 bg-slate-800/80 rounded-xl border border-slate-700 w-full">
          <h2 className="text-xl font-bold text-rose-400 mb-2">Scan Completed</h2>
          <p className="text-slate-300 text-sm mb-4">
            Final Score: <strong className="text-emerald-400 text-lg">{score}</strong>
          </p>
          <button
            onClick={startGame}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 py-3 rounded-xl transition shadow-lg"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
