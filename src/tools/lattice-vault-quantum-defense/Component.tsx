"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Beam {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  trail: { x: number; y: number }[];
}

export default function LatticeVault() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [shields, setShields] = useState(100);
  const [neutralized, setNeutralized] = useState(0);

  // 5x5 grid mirrors: 0 = empty/special, 1 = '\' (reflects right<->down, left<->up), 2 = '/' (reflects right<->up, left<->down)
  const [grid, setGrid] = useState<number[][]>(() => [
    [0, 1, 2, 1, 0],
    [2, 1, 2, 1, 2],
    [1, 2, 0, 2, 1], // (2,2) is Core
    [2, 1, 2, 1, 2],
    [0, 2, 1, 2, 0],
  ]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const beamsRef = useRef<Beam[]>([]);
  const nextBeamId = useRef(1);
  const spawnTimerRef = useRef(0);
  const difficultyRef = useRef(1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("lattice_vault_hs");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {}
  }, []);

  const playTone = useCallback((freq: number, type: OscillatorType = "sine", dur = 0.1) => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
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

  const toggleCell = (r: number, c: number) => {
    if (!isPlaying || gameOver) return;
    if ((r === 0 || r === 4) && (c === 0 || c === 4)) return; // Absorbers
    if (r === 2 && c === 2) return; // Core

    setGrid((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = next[r][c] === 1 ? 2 : 1;
      return next;
    });
    playTone(520, "triangle", 0.06);
  };

  const startGame = () => {
    setGrid([
      [0, 1, 2, 1, 0],
      [2, 1, 2, 1, 2],
      [1, 2, 0, 2, 1],
      [2, 1, 2, 1, 2],
      [0, 2, 1, 2, 0],
    ]);
    setShields(100);
    setScore(0);
    setNeutralized(0);
    setGameOver(false);
    setIsPlaying(true);
    beamsRef.current = [];
    difficultyRef.current = 1;
    spawnTimerRef.current = 0;
    playTone(440, "sine", 0.2);
  };

  useEffect(() => {
    if (!isPlaying || gameOver) return;
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 400;
    canvas.width = size;
    canvas.height = size;
    const cellSize = size / 5;

    const spawnBeam = () => {
      const sides = ["top", "bottom", "left", "right"];
      const side = sides[Math.floor(Math.random() * sides.length)];
      const entryColRow = 1 + Math.floor(Math.random() * 3); // 1, 2, 3
      let x = 0,
        y = 0,
        vx = 0,
        vy = 0;
      const speed = 2.2 + difficultyRef.current * 0.4;

      if (side === "top") {
        x = entryColRow * cellSize + cellSize / 2;
        y = 0;
        vy = speed;
      } else if (side === "bottom") {
        x = entryColRow * cellSize + cellSize / 2;
        y = size;
        vy = -speed;
      } else if (side === "left") {
        x = 0;
        y = entryColRow * cellSize + cellSize / 2;
        vx = speed;
      } else {
        x = size;
        y = entryColRow * cellSize + cellSize / 2;
        vx = -speed;
      }

      beamsRef.current.push({
        id: nextBeamId.current++,
        x,
        y,
        vx,
        vy,
        color: Math.random() > 0.5 ? "#f43f5e" : "#ec4899",
        trail: [],
      });
      playTone(330, "sawtooth", 0.08);
    };

    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      difficultyRef.current += dt * 0.03;
      spawnTimerRef.current += dt;
      const spawnInterval = Math.max(0.7, 2.2 - difficultyRef.current * 0.22);
      if (spawnTimerRef.current > spawnInterval) {
        spawnBeam();
        spawnTimerRef.current = 0;
      }

      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, size, size);

      // Grid Lines
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.5;
      for (let i = 0; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(size, i * cellSize);
        ctx.stroke();
      }

      // Special Cells
      const absorbers = [
        [0, 0],
        [0, 4],
        [4, 0],
        [4, 4],
      ];
      absorbers.forEach(([r, c]) => {
        ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
        ctx.fillRect(c * cellSize + 2, r * cellSize + 2, cellSize - 4, cellSize - 4);
        ctx.strokeStyle = "#10b981";
        ctx.strokeRect(c * cellSize + 8, r * cellSize + 8, cellSize - 16, cellSize - 16);
      });

      // Core
      ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
      ctx.fillRect(2 * cellSize + 2, 2 * cellSize + 2, cellSize - 4, cellSize - 4);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(2 * cellSize + 6, 2 * cellSize + 6, cellSize - 12, cellSize - 12);

      // Draw Reflectors
      ctx.lineWidth = 3;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const type = grid[r][c];
          const cx = c * cellSize;
          const cy = r * cellSize;
          const pad = 18;

          if (type === 1) {
            // Backslash \
            ctx.strokeStyle = "#a855f7";
            ctx.beginPath();
            ctx.moveTo(cx + pad, cy + pad);
            ctx.lineTo(cx + cellSize - pad, cy + cellSize - pad);
            ctx.stroke();
          } else if (type === 2) {
            // Slash /
            ctx.strokeStyle = "#06b6d4";
            ctx.beginPath();
            ctx.moveTo(cx + pad, cy + cellSize - pad);
            ctx.lineTo(cx + cellSize - pad, cy + pad);
            ctx.stroke();
          }
        }
      }

      // Update & Draw Beams
      const currentBeams = [...beamsRef.current];
      const remainingBeams: Beam[] = [];

      currentBeams.forEach((beam) => {
        const prevX = beam.x;
        const prevY = beam.y;
        beam.x += beam.vx;
        beam.y += beam.vy;

        beam.trail.push({ x: beam.x, y: beam.y });
        if (beam.trail.length > 8) beam.trail.shift();

        // Trail
        ctx.strokeStyle = beam.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < beam.trail.length; i++) {
          const p = beam.trail[i];
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();

        // Head Glow
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(beam.x, beam.y, 4, 0, Math.PI * 2);
        ctx.fill();

        const cellC = Math.floor(beam.x / cellSize);
        const cellR = Math.floor(beam.y / cellSize);
        const prevC = Math.floor(prevX / cellSize);
        const prevR = Math.floor(prevY / cellSize);

        // Crossing into a new cell
        if (cellC >= 0 && cellC < 5 && cellR >= 0 && cellR < 5) {
          // Check Core hit
          if (cellC === 2 && cellR === 2) {
            setShields((s) => {
              const ns = s - 25;
              if (ns <= 0) {
                setGameOver(true);
                setIsPlaying(false);
              }
              return Math.max(0, ns);
            });
            playTone(180, "sawtooth", 0.25);
            return; // Destroy beam
          }

          // Check Dampener hit
          if ((cellC === 0 || cellC === 4) && (cellR === 0 || cellR === 4)) {
            setScore((s) => {
              const ns = s + 150;
              setHighScore((h) => {
                const nh = Math.max(h, ns);
                try { localStorage.setItem("lattice_vault_hs", nh.toString()); } catch {}
                return nh;
              });
              return ns;
            });
            setNeutralized((n) => n + 1);
            playTone(880, "sine", 0.12);
            return; // Destroy beam
          }

          // Crossed cell boundaries: bounce if cell has prism
          if (cellC !== prevC || cellR !== prevR) {
            const prism = grid[cellR][cellC];
            if (prism === 1) {
              // Reflect \
              const oldVx = beam.vx;
              beam.vx = beam.vy;
              beam.vy = oldVx;
              playTone(600, "sine", 0.04);
            } else if (prism === 2) {
              // Reflect /
              const oldVx = beam.vx;
              beam.vx = -beam.vy;
              beam.vy = -oldVx;
              playTone(680, "sine", 0.04);
            }
          }
        }

        // Retain if still roughly on screen
        if (beam.x >= -20 && beam.x <= size + 20 && beam.y >= -20 && beam.y <= size + 20) {
          remainingBeams.push(beam);
        }
      });

      beamsRef.current = remainingBeams;
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, gameOver, grid, playTone]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] p-4 bg-slate-950 text-slate-100 font-sans select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col items-center">
        {/* Header */}
        <div className="flex justify-between items-center w-full mb-3 text-xs uppercase tracking-wider font-semibold text-slate-400">
          <span>Shields: <strong className={shields <= 25 ? "text-red-400" : "text-emerald-400"}>{shields}%</strong></span>
          <span>Score: <strong className="text-cyan-400">{score}</strong></span>
          <span>High: <strong className="text-amber-400">{highScore}</strong></span>
        </div>

        {/* Canvas & Click Area */}
        <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 shadow-inner aspect-square w-full max-w-[360px]">
          <canvas
            ref={canvasRef}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const scale = 5 / rect.width;
              const c = Math.floor((e.clientX - rect.left) * scale);
              const r = Math.floor((e.clientY - rect.top) * scale);
              if (r >= 0 && r < 5 && c >= 0 && c < 5) toggleCell(r, c);
            }}
            className="w-full h-full cursor-pointer block"
          />

          {!isPlaying && !gameOver && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="text-4xl mb-2">🛡️</div>
              <h2 className="text-2xl font-black text-cyan-300 tracking-wide mb-2">LATTICE VAULT</h2>
              <p className="text-xs text-slate-300 leading-relaxed mb-5 max-w-[260px]">
                Incoming quantum attacks target the central vault. Tap mirrors to deflect beams into the four corner absorbers!
              </p>
              <button
                onClick={startGame}
                className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-lg shadow-lg active:scale-95 transition-all text-sm"
              >
                Activate Defense
              </button>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <span className="text-red-400 font-mono tracking-widest text-xs uppercase mb-1">Vault Compromised</span>
              <h3 className="text-2xl font-black text-white mb-2">DECOHERENCE ERROR</h3>
              <div className="text-sm text-slate-300 mb-1">Neutralized: <strong className="text-emerald-400">{neutralized}</strong> beams</div>
              <div className="text-sm text-slate-300 mb-5">Final Score: <strong className="text-cyan-400">{score}</strong></div>
              <button
                onClick={startGame}
                className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg shadow-md active:scale-95 transition-all text-sm"
              >
                Re-encrypt & Restart
              </button>
            </div>
          )}
        </div>

        {/* Status / Instructions */}
        <div className="w-full mt-4 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/50 border border-emerald-400 inline-block" /> Dampeners (Corners)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500/50 border border-cyan-400 inline-block" /> Vault Core (Center)
          </span>
        </div>
      </div>
    </div>
  );
}