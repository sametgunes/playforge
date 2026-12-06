"use client";
import { useState, useEffect, useRef, useCallback } from "react";

export default function CartwheelSerpentine() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ snakeY: 200, velocity: 0, isRolling: false, obstacles: [] as { x: number; y: number; w: number; h: number }[], frame: 0 });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("snake_high");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {}
  }, []);

  const jump = useCallback(() => {
    if (gameState === "start") {
      setGameState("playing");
      setScore(0);
      stateRef.current = { snakeY: 250, velocity: -10, isRolling: true, obstacles: [], frame: 0 };
    } else if (gameState === "playing") {
      stateRef.current.velocity = -9;
      stateRef.current.isRolling = true;
    } else if (gameState === "gameover") {
      setGameState("playing");
      setScore(0);
      stateRef.current = { snakeY: 250, velocity: -10, isRolling: true, obstacles: [], frame: 0 };
    }
  }, [gameState]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [jump]);

  useEffect(() => {
    if (gameState !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const s = stateRef.current;
      s.frame++;
      s.velocity += 0.5;
      s.snakeY += s.velocity;

      if (s.snakeY > 320) {
        s.snakeY = 320;
        s.velocity = 0;
        s.isRolling = false;
      }
      if (s.snakeY < 20) {
        s.snakeY = 20;
        s.velocity = 0;
      }

      if (s.frame % 90 === 0) {
        s.obstacles.push({ x: canvas.width, y: 300, w: 30, h: 40 });
      }

      for (let i = s.obstacles.length - 1; i >= 0; i--) {
        s.obstacles[i].x -= 4;
        if (s.obstacles[i].x + s.obstacles[i].w < 0) {
          s.obstacles.splice(i, 1);
          setScore((prev) => prev + 10);
        }

        const snakeBox = { x: 70, y: s.snakeY, w: 35, h: 35 };
        const obs = s.obstacles[i];
        if (
          snakeBox.x < obs.x + obs.w &&
          snakeBox.x + snakeBox.w > obs.x &&
          snakeBox.y < obs.y + obs.h &&
          snakeBox.y + snakeBox.h > obs.y
        ) {
          setGameState("gameover");
          setHighScore((prev) => {
            const next = Math.max(prev, score);
            try { localStorage.setItem("snake_high", next.toString()); } catch {}
            return next;
          });
        }
      }

      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 335, canvas.width, 65);

      ctx.fillStyle = "#10b981";
      ctx.save();
      ctx.translate(87.5, s.snakeY + 17.5);
      if (s.isRolling) {
        ctx.rotate((s.frame * 0.2) % (Math.PI * 2));
      }
      ctx.fillRect(-17.5, -17.5, 35, 35);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(5, -5, 6, 6);
      ctx.restore();

      ctx.fillStyle = "#f43f5e";
      s.obstacles.forEach((obs) => {
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
      });

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, score]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white p-4 font-sans">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl text-center">
        <h1 className="text-2xl font-black mb-1 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
          🐍 Cartwheel Serpentine
        </h1>
        <p className="text-slate-400 text-sm mb-4">
          Escape desert hazards using high-speed tumbling physics!
        </p>
        <div className="relative mb-4 overflow-hidden rounded-xl border border-slate-700 bg-slate-950 cursor-pointer" onClick={jump}>
          <canvas ref={canvasRef} width={380} height={400} className="w-full h-auto block" />
          {gameState !== "playing" && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6">
              <h2 className="text-3xl font-bold text-emerald-400 mb-2">
                {gameState === "start" ? "Ready to Roll?" : "Game Over!"}
              </h2>
              <p className="text-slate-300 text-sm mb-4">
                {gameState === "start" ? "Tap or press Space to start jumping." : `Final Score: ${score}`}
              </p>
              <button className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition shadow-lg">
                {gameState === "start" ? "Start Game" : "Play Again"}
              </button>
            </div>
          )}
        </div>
        <div className="flex justify-between items-center text-sm font-semibold text-slate-300 px-2">
          <div>Score: <span className="text-emerald-400">{score}</span></div>
          <div>High Score: <span className="text-cyan-400">{highScore}</span></div>
        </div>
      </div>
    </div>
  );
}