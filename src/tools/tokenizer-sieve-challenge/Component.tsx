"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Token {
  id: number;
  text: string;
  x: number;
  y: number;
  speed: number;
  isTarget: boolean;
  color: string;
}

export default function TokenizerSieve() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [health, setHealth] = useState<number>(100);
  const [highScore, setHighScore] = useState<number>(0);
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokensRef = useRef<Token[]>([]);
  const scoreRef = useRef<number>(0);
  const healthRef = useRef<number>(100);
  const reqIdRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);

  scoreRef.current = score;
  healthRef.current = health;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tokenizer_high");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {}
  }, []);

  const startGame = () => {
    setScore(0);
    setHealth(100);
    tokensRef.current = [];
    scoreRef.current = 0;
    healthRef.current = 100;
    setGameState("playing");
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (gameState !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let hit = false;
    tokensRef.current = tokensRef.current.filter((t) => {
      const dist = Math.hypot(t.x - x, t.y - y);
      if (dist < 40) {
        hit = true;
        if (t.isTarget) {
          setScore((s) => s + 10);
        } else {
          setHealth((h) => Math.max(0, h - 15));
        }
        return false;
      }
      return true;
    });

    if (!hit) {
      // Penalty for missing
      setHealth((h) => Math.max(0, h - 5));
    }
  };

  const updateGame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const now = performance.now();
    if (now - lastSpawnRef.current > 900) {
      lastSpawnRef.current = now;
      const isTarget = Math.random() < 0.6;
      const texts = isTarget
        ? ["<script>XSS</script>", "MaxSub_99$", "DefenseAccess", "Token_Overflow", "API_Lockout"]
        : ["const x = 1;", "function()", "return true;", "import React", "<div>Hello</div>"];
      const text = texts[Math.floor(Math.random() * texts.length)];
      
      tokensRef.current.push({
        id: Math.random(),
        text,
        x: -50,
        y: Math.random() * (canvas.height - 80) + 40,
        speed: 2 + Math.random() * 2.5,
        isTarget,
        color: isTarget ? "#f43f5e" : "#38bdf8",
      });
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Update & draw tokens
    const nextTokens: Token[] = [];
    for (const t of tokensRef.current) {
      t.x += t.speed;
      if (t.x > canvas.width + 60) {
        // Escaped
        if (t.isTarget) {
          // Missed target penalty
          setHealth((h) => {
            const nextH = Math.max(0, h - 10);
            if (nextH <= 0) {
              setGameState("gameover");
            }
            return nextH;
          });
        }
      } else {
        nextTokens.push(t);
        ctx.fillStyle = t.color;
        ctx.font = "14px monospace";
        ctx.fillText(t.text, t.x, t.y);

        // Draw indicator ring
        ctx.beginPath();
        ctx.arc(t.x + 30, t.y - 4, 25, 0, Math.PI * 2);
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    tokensRef.current = nextTokens;

    if (healthRef.current <= 0) {
      setGameState("gameover");
      try {
        if (scoreRef.current > highScore) {
          setHighScore(scoreRef.current);
          localStorage.setItem("tokenizer_high", scoreRef.current.toString());
        }
      } catch {}
    } else if (gameState === "playing") {
      reqIdRef.current = requestAnimationFrame(updateGame);
    }
  }, [gameState, highScore]);

  useEffect(() => {
    if (gameState === "playing") {
      reqIdRef.current = requestAnimationFrame(updateGame);
    }
    return () => cancelAnimationFrame(reqIdRef.current);
  }, [gameState, updateGame]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-800">
      <div className="flex justify-between w-full max-w-lg mb-3 px-2">
        <div>
          <span className="text-slate-400 text-xs uppercase tracking-wider">Score</span>
          <div className="text-2xl font-bold text-cyan-400">{score}</div>
        </div>
        <div>
          <span className="text-slate-400 text-xs uppercase tracking-wider">Buffer Health</span>
          <div className="w-32 bg-slate-800 h-4 rounded-full overflow-hidden mt-1 border border-slate-700">
            <div
              className="bg-rose-500 h-full transition-all duration-150"
              style={{ width: `${health}%` }}
            />
          </div>
        </div>
        <div>
          <span className="text-slate-400 text-xs uppercase tracking-wider">High Score</span>
          <div className="text-2xl font-bold text-amber-400">{highScore}</div>
        </div>
      </div>

      <div className="relative w-full max-w-lg aspect-[16/9] bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
        {gameState === "start" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/9 p-6 text-center">
            <span className="text-5xl mb-3">✂️</span>
            <h2 className="text-2xl font-black text-cyan-400 mb-2">Tokenizer Sieve</h2>
            <p className="text-slate-300 text-sm max-w-xs mb-6">
              Tap/Click ONLY the red toxic tokens. Let the cyan code tokens pass safely!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-all shadow-lg"
            >
              Start Purge
            </button>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center">
            <span className="text-5xl mb-3">💥</span>
            <h2 className="text-2xl font-black text-rose-500 mb-2">Context Window Overflow!</h2>
            <p className="text-slate-300 text-sm mb-4">Final Score: <span className="text-cyan-400 font-bold">{score}</span></p>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-all shadow-lg"
            >
              Try Again
            </button>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={500}
          height={280}
          onClick={handleCanvasClick}
          onTouchStart={handleCanvasClick}
          className="w-full h-full cursor-crosshair"
        />
      </div>
    </div>
  );
}
