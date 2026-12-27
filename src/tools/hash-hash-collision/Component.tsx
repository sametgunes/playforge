"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export default function HashCollisionLab() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover" | "win">("start");
  const [level, setLevel] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [targetHash, setTargetHash] = useState<number[]>([]);
  const [currentHash, setCurrentHash] = useState<number[]>([]);
  const [movesLeft, setMovesLeft] = useState<number>(15);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const generateRandomHash = (size: number): number[] => {
    const arr: number[] = [];
    for (let i = 0; i < size; i++) {
      arr.push(Math.floor(Math.random() * 16));
    }
    return arr;
  };

  const startLevel = (lvl: number) => {
    const size = Math.min(4 + Math.floor(lvl / 2), 10);
    const target = generateRandomHash(size);
    const current = target.map((val) => (val + Math.floor(Math.random() * 5) + 1) % 16);
    setTargetHash(target);
    setCurrentHash(current);
    setMovesLeft(10 + size * 2);
    setTimeLeft(Math.max(15, 35 - lvl * 2));
    setGameState("playing");
  };

  const startGame = () => {
    setLevel(1);
    setScore(0);
    startLevel(1);
  };

  const handleByteClick = (index: number) => {
    if (gameState !== "playing") return;

    setCurrentHash((prev) => {
      const next = [...prev];
      next[index] = (next[index] + 1) % 16;
      return next;
    });

    setMovesLeft((prev) => prev - 1);
  };

  const checkCollision = useCallback(() => {
    if (gameState !== "playing") return;

    const isMatch = currentHash.every((val, idx) => val === targetHash[idx]);

    if (isMatch) {
      const bonus = timeLeft * 10 + movesLeft * 5;
      setScore((prev) => prev + 100 + bonus);
      if (level >= 5) {
        setGameState("win");
      } else {
        setLevel((prev) => prev + 1);
        startLevel(level + 1);
      }
    } else if (movesLeft <= 0 || timeLeft <= 0) {
      setGameState("gameover");
    }
  }, [currentHash, targetHash, gameState, timeLeft, movesLeft, level]);

  useEffect(() => {
    if (gameState === "playing") {
      checkCollision();
    }
  }, [currentHash, movesLeft, checkCollision, gameState]);

  useEffect(() => {
    if (gameState === "playing") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setGameState("gameover");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100 p-4 select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col items-center">
        <div className="flex items-center justify-between w-full mb-6 border-b border-slate-800 pb-4">
          <h1 className="text-xl font-bold tracking-wider text-cyan-400 flex items-center gap-2">
            <span>🔐</span> Hash Collision Lab
          </h1>
          {gameState === "playing" && (
            <div className="text-sm font-mono text-slate-400">
              Lvl: <span className="text-cyan-400 font-bold">{level}</span>
            </div>
          )}
        </div>

        {gameState === "start" && (
          <div className="flex flex-col items-center text-center py-8 w-full">
            <p className="text-slate-400 text-sm mb-6 px-4">
              Manipulate cryptographic blocks to forge matching signatures before security locks you out.
            </p>
            <button
              onClick={startGame}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 py-3 rounded-xl transition shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              Initialize Terminal
            </button>
          </div>
        )}

        {gameState === "playing" && (
          <div className="w-full flex flex-col items-center">
            <div className="flex justify-between w-full mb-4 text-xs font-mono text-slate-400 bg-slate-950 p-3 rounded-lg border border-slate-800">
              <div>TIME: <span className="text-amber-400 font-bold">{timeLeft}s</span></div>
              <div>MOVES: <span className="text-cyan-400 font-bold">{movesLeft}</span></div>
              <div>SCORE: <span className="text-emerald-400 font-bold">{score}</span></div>
            </div>

            <div className="w-full mb-6">
              <div className="text-xs font-mono text-slate-500 mb-1">TARGET SIGNATURE</div>
              <div className="flex gap-1 justify-center bg-slate-950 p-3 rounded-lg border border-slate-800 flex-wrap">
                {targetHash.map((val, i) => (
                  <span key={i} className="w-7 h-7 flex items-center justify-center font-mono font-bold bg-slate-900 text-cyan-400 rounded border border-slate-800 text-sm">
                    {val.toString(16).toUpperCase()}
                  </span>
                ))}
              </div>
            </div>

            <div className="w-full mb-8">
              <div className="text-xs font-mono text-slate-500 mb-1">MUTABLE HASH BLOCK (CLICK TO INCREMENT)</div>
              <div className="flex gap-1 justify-center bg-slate-950 p-3 rounded-lg border border-slate-800 flex-wrap">
                {currentHash.map((val, i) => {
                  const isMatch = val === targetHash[i];
                  return (
                    <button
                      key={i}
                      onClick={() => handleByteClick(i)}
                      className={`w-8 h-8 flex items-center justify-center font-mono font-bold rounded border transition cursor-pointer text-sm ${
                        isMatch
                          ? "bg-emerald-950/50 border-emerald-500 text-emerald-400 shadow-sm shadow-emerald-500/20"
                          : "bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-500"
                      }`}
                    >
                      {val.toString(16).toUpperCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-xs text-slate-500 text-center">
              Match all blocks to current target signature to crack the session.
            </p>
          </div>
        )}

        {(gameState === "gameover" || gameState === "win") && (
          <div className="flex flex-col items-center text-center py-8 w-full">
            <div className="text-4xl mb-3">{gameState === "win" ? "🎉" : "🚨"}</div>
            <h2 className="text-lg font-bold mb-1">
              {gameState === "win" ? "All Blocks Breached!" : "Security Lockout!"}
            </h2>
            <p className="text-slate-400 text-sm mb-6">
              Final Score: <strong className="text-cyan-400">{score}</strong>
            </p>
            <button
              onClick={startGame}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 py-3 rounded-xl transition shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              Re-enter Terminal
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
