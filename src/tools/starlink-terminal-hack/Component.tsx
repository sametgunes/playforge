"use client";
import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  x: number;
  y: number;
  type: 'data' | 'corrupt';
  speed: number;
  radius: number;
}

export default function StarlinkHackGame() {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start');
  const [score, setScore] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [highScore, setHighScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const packetsRef = useRef<Packet[]>([]);
  const requestRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('starlink_highscore');
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {
      // ignore storage errors
    }
  }, []);

  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setLives(3);
    setCombo(0);
    packetsRef.current = [];
    lastSpawnRef.current = performance.now();
  };

  const gameOver = useCallback(() => {
    setGameState('gameover');
    setHighScore(prev => {
      const newHigh = Math.max(prev, score);
      try {
        localStorage.setItem('starlink_highscore', newHigh.toString());
      } catch {
        // ignore storage errors
      }
      return newHigh;
    });
  }, [score]);

  const updateGame = useCallback((time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Spawn packets
    if (time - lastSpawnRef.current > Math.max(400, 1000 - score * 10)) {
      lastSpawnRef.current = time;
      const isCorrupt = Math.random() < 0.25;
      packetsRef.current.push({
        id: Math.random(),
        x: Math.random() * (canvas.width - 60) + 30,
        y: -30,
        type: isCorrupt ? 'corrupt' : 'data',
        speed: 1.5 + Math.min(3, score / 200),
        radius: 22,
      });
    }

    // Clear canvas
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Update and draw packets
    const nextPackets: Packet[] = [];
    for (const p of packetsRef.current) {
      p.y += p.speed;
      if (p.y > canvas.height + 30) {
        if (p.type === 'data') {
          setLives(l => {
            const nextL = l - 1;
            if (nextL <= 0) gameOver();
            return nextL;
          });
          setCombo(0);
        }
      } else {
        nextPackets.push(p);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.type === 'data' ? '#38bdf8' : '#f43f5e';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = p.type === 'data' ? '#bae6fd' : '#fda4af';
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.type === 'data' ? 'PKT' : 'ERR', p.x, p.y + 4);
      }
    }
    packetsRef.current = nextPackets;

    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(updateGame);
    }
  }, [gameState, score, gameOver]);

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(updateGame);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, updateGame]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let hit = false;
    const remaining: Packet[] = [];

    for (const p of packetsRef.current) {
      const dist = Math.hypot(p.x - clickX, p.y - clickY);
      if (!hit && dist <= p.radius + 8) {
        hit = true;
        if (p.type === 'data') {
          setScore(s => s + 10 + combo * 2);
          setCombo(c => c + 1);
        } else {
          setLives(l => {
            const nextL = l - 1;
            if (nextL <= 0) gameOver();
            return nextL;
          });
          setCombo(0);
        }
      } else {
        remaining.push(p);
      }
    }
    packetsRef.current = remaining;
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-950 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 max-w-md mx-auto select-none">
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🛰️</span>
          <div>
            <h1 className="font-bold text-cyan-400 text-lg leading-none">Starlink Terminal</h1>
            <p className="text-xs text-slate-400">Orbital Relay Hack</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">BEST: <span className="text-cyan-300 font-mono">{highScore}</span></div>
        </div>
      </div>

      <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-inner">
        <canvas
          ref={canvasRef}
          width={360}
          height={480}
          onClick={handleCanvasClick}
          className="cursor-crosshair block"
        />

        {gameState === 'start' && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-4xl mb-3 animate-bounce">📡</div>
            <h2 className="text-xl font-bold text-cyan-400 mb-2">Align Relays</h2>
            <p className="text-xs text-slate-300 mb-6 max-w-xs">
              Intercept blue data packets. Avoid red error packets. Don't let packets slip past your terminal!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg transition transform active:scale-95"
            >
              Initialize Link
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-4xl mb-3">💥</div>
            <h2 className="text-xl font-bold text-rose-400 mb-1">Link Severed</h2>
            <p className="text-xs text-slate-400 mb-4">Terminal overload reached.</p>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 w-48 mb-6">
              <div className="text-xs text-slate-400">FINAL SCORE</div>
              <div className="text-2xl font-mono font-bold text-cyan-400">{score}</div>
            </div>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg transition transform active:scale-95"
            >
              Reboot Terminal
            </button>
          </div>
        )}
      </div>

      {gameState === 'playing' && (
        <div className="flex items-center justify-between w-full mt-3 px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-sm font-mono">
          <div>SCORE: <span className="text-cyan-400 font-bold">{score}</span></div>
          <div>COMBO: <span className="text-amber-400 font-bold">x{combo}</span></div>
          <div>LIVES: <span className="text-rose-400 font-bold">{'❤️'.repeat(lives)}</span></div>
        </div>
      )}
    </div>
  );
}
