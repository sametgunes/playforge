"use client";
import { useState, useEffect, useRef, useCallback } from "react";

export default function GraffitiWallRunner() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [tags, setTags] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    playerLane: 1,
    playerY: 0,
    isJumping: false,
    jumpVelocity: 0,
    obstacles: [] as { id: number; lane: number; z: number; type: string }[],
    speed: 0.08,
    scoreAcc: 0,
    nextObstacleDist: 0,
  });

  const startGame = () => {
    stateRef.current = {
      playerLane: 1,
      playerY: 0,
      isJumping: false,
      jumpVelocity: 0,
      obstacles: [],
      speed: 0.08,
      scoreAcc: 0,
      nextObstacleDist: 2,
    };
    setScore(0);
    setTags(0);
    setGameState("playing");
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (gameState !== "playing") return;
    const s = stateRef.current;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      s.playerLane = Math.max(0, s.playerLane - 1);
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      s.playerLane = Math.min(2, s.playerLane + 1);
    } else if ((e.key === "ArrowUp" || e.key === " " || e.key === "w" || e.key === "W") && !s.isJumping) {
      s.isJumping = true;
      s.jumpVelocity = 0.25;
    }
  }, [gameState]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (gameState !== "playing") return;
    let animationFrameId: number;
    let idCounter = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = () => {
      const s = stateRef.current;
      
      // Update physics
      s.scoreAcc += s.speed * 10;
      setScore(Math.floor(s.scoreAcc));

      if (s.isJumping) {
        s.playerY += s.jumpVelocity;
        s.jumpVelocity -= 0.015;
        if (s.playerY <= 0) {
          s.playerY = 0;
          s.isJumping = false;
        }
      }

      s.nextObstacleDist -= s.speed;
      if (s.nextObstacleDist <= 0) {
        const lane = Math.floor(Math.random() * 3);
        const type = Math.random() > 0.4 ? "barrier" : "tag";
        s.obstacles.push({ id: idCounter++, lane, z: 4, type });
        s.nextObstacleDist = 1.5 + Math.random() * 2;
      }

      for (let i = s.obstacles.length - 1; i >= 0; i--) {
        const obs = s.obstacles[i];
        obs.z -= s.speed;
        if (obs.z < 0.1 && obs.z > -0.1 && obs.lane === s.playerLane) {
          if (obs.type === "barrier" && s.playerY < 0.2) {
            setGameState("gameover");
            return;
          } else if (obs.type === "tag" && s.playerY < 0.2) {
            setTags((t) => t + 1);
            s.scoreAcc += 250;
            s.obstacles.splice(i, 1);
            continue;
          }
        }
        if (obs.z < -0.5) {
          s.obstacles.splice(i, 1);
        }
      }

      // Draw Scene
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Sky
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, 0, canvas.width, canvas.height * 0.4);

      // Perspective ground lanes
      const horizonY = canvas.height * 0.4;
      const bottomY = canvas.height;

      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.2, horizonY);
      ctx.lineTo(canvas.width * 0.8, horizonY);
      ctx.lineTo(canvas.width, bottomY);
      ctx.lineTo(0, bottomY);
      ctx.fill();

      // Lane Dividers
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      for (let l = 1; l <= 2; l++) {
        const xTop = canvas.width * (0.2 + 0.2 * l);
        const xBot = canvas.width * (l / 3);
        ctx.beginPath();
        ctx.moveTo(xTop, horizonY);
        ctx.lineTo(xBot, bottomY);
        ctx.stroke();
      }

      // Draw Obstacles sorted by z
      const sortedObs = [...s.obstacles].sort((a, b) => b.z - a.z);
      sortedObs.forEach((obs) => {
        const scale = 1 / Math.max(0.2, obs.z);
        const laneCenterTop = canvas.width * (0.2 + 0.2 * obs.lane + 0.1);
        const laneCenterBot = canvas.width * ((obs.lane + 0.5) / 3);
        const x = laneCenterTop + (laneCenterBot - laneCenterTop) * (1 - Math.min(1, Math.max(0, obs.z / 4)));
        const y = horizonY + (bottomY - horizonY) * (1 - Math.min(1, Math.max(0, obs.z / 4)));
        const size = Math.min(80, 60 * scale);

        ctx.fillStyle = obs.type === "barrier" ? "#ef4444" : "#22c55e";
        ctx.fillRect(x - size / 2, y - size, size, size);
        ctx.fillStyle = "#ffffff";
        ctx.font = `${Math.max(10, Math.floor(14 * scale))}px monospace`;
        ctx.fillText(obs.type === "barrier" ? "🚧" : "🎨 TAG", x - size / 3, y - size / 2);
      });

      // Draw Player
      const pLaneX = canvas.width * ((s.playerLane + 0.5) / 3);
      const pY = bottomY - 60 - s.playerY * 150;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(pLaneX, pY, 20, 0, Math.PI * 2);
      ctx.fill();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 font-sans p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col items-center">
        <div className="flex justify-between w-full mb-3 px-2 text-sm font-bold">
          <span className="text-cyan-400">Score: {score}</span>
          <span className="text-emerald-400">Tags: {tags}</span>
        </div>

        <div className="relative w-full aspect-[3/4] bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
          <canvas
            ref={canvasRef}
            width={400}
            height={533}
            className="w-full h-full object-cover"
          />

          {gameState === "start" && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="text-5xl mb-3">🎨</div>
              <h1 className="text-xl font-extrabold text-cyan-400 mb-2">Berlin Wall 1984</h1>
              <p className="text-xs text-slate-400 mb-6">Run, dodge barriers, and spray vintage graffiti across the historical wall!</p>
              <button
                onClick={startGame}
                className="w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition shadow-lg shadow-cyan-500/25"
              >
                Start Run
              </button>
            </div>
          )}

          {gameState === "gameover" && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="text-4xl mb-2">🚨</div>
              <h2 className="text-xl font-bold text-red-400 mb-1">Patrol Spotted!</h2>
              <p className="text-xs text-slate-300 mb-4">Final Score: {score} | Tags: {tags}</p>
              <button
                onClick={startGame}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition shadow-lg shadow-emerald-500/25"
              >
                Run Again
              </button>
            </div>
          )}
        </div>

        {gameState === "playing" && (
          <div className="grid grid-cols-3 gap-2 w-full mt-4">
            <button
              onClick={() => { const s = stateRef.current; s.playerLane = Math.max(0, s.playerLane - 1); }}
              className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl font-bold text-cyan-400 transition"
            >
              ◀
            </button>
            <button
              onClick={() => { const s = stateRef.current; if (!s.isJumping) { s.isJumping = true; s.jumpVelocity = 0.25; } }}
              className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl font-bold text-emerald-400 transition"
            >
              ▲ JUMP
            </button>
            <button
              onClick={() => { const s = stateRef.current; s.playerLane = Math.min(2, s.playerLane + 1); }}
              className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 rounded-xl font-bold text-cyan-400 transition"
            >
              ▶
            </button>
          </div>
        )}
      </div>
    </div>
  );
}