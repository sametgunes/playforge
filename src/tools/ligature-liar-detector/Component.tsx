"use client";
import { useState, useEffect, useRef, useCallback } from "react";

interface TargetWord {
  id: number;
  text: string;
  isLigature: boolean;
  x: number;
  y: number;
  speed: number;
}

export default function LigatureLiarDetector() {
  const [gameState, setGameState] = useState<"start" | "playing" | "gameover">("start");
  const [score, setScore] = useState<number>(0);
  const [stability, setStability] = useState<number>(100);
  const [words, setWords] = useState<TargetWord[]>([]);
  
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const requestRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const stabilityRef = useRef<number>(100);
  const wordsRef = useRef<TargetWord[]>([]);

  scoreRef.current = score;
  stabilityRef.current = stability;
  wordsRef.current = words;

  const normalWords = ["const", "let", "async", "await", "return", "import", "export", "function", "interface", "type"];
  const ligatureWords = ["fl̈ow", "fiₒn", "stℯp", "ch⍺in", "pa℈s", "bu❡g", "ruℜt", "pr⌕nt"];

  const startGame = () => {
    setScore(0);
    setStability(100);
    setWords([]);
    setGameState("playing");
  };

  const spawnWord = useCallback((width: number, height: number) => {
    const isLig = Math.random() < 0.4;
    const list = isLig ? ligatureWords : normalWords;
    const text = list[Math.floor(Math.random() * list.length)];
    
    const newWord: TargetWord = {
      id: Math.random(),
      text,
      isLigature: isLig,
      x: Math.random() * (width - 120) + 60,
      y: -30,
      speed: 1.5 + Math.random() * 2,
    };
    
    setWords(prev => [...prev, newWord]);
  }, []);

  const updateGame = useCallback((width: number, height: number, time: number) => {
    if (time - lastSpawnRef.current > 1200) {
      spawnWord(width, height);
      lastSpawnRef.current = time;
    }

    setWords(prev => {
      const nextWords: TargetWord[] = [];
      for (const w of prev) {
        const nextY = w.y + w.speed;
        if (nextY > height - 40) {
          if (w.isLigature) {
            setStability(s => {
              const ns = s - 15;
              if (ns <= 0) setGameState("gameover");
              return Math.max(0, ns);
            });
          }
        } else {
          nextWords.push({ ...w, y: nextY });
        }
      }
      return nextWords;
    });
  }, [spawnWord]);

  useEffect(() => {
    if (gameState !== "playing") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;

    const loop = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      updateGame(canvas.width, canvas.height, time);

      ctx.font = "16px monospace";
      for (const w of wordsRef.current) {
        ctx.fillStyle = w.isLigature ? "#38bdf8" : "#94a3b8";
        ctx.fillText(w.text, w.x, w.y);
        if (w.isLigature) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
          ctx.strokeRect(w.x - 6, w.y - 16, ctx.measureText(w.text).width + 12, 22);
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, updateGame]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== "playing") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let hit = false;

    setWords(prev => {
      const remaining: TargetWord[] = [];
      for (const w of prev) {
        if (!hit && clickX >= w.x - 10 && clickX <= w.x + 80 && clickY >= w.y - 20 && clickY <= w.y + 10) {
          hit = true;
          if (w.isLigature) {
            setScore(s => s + 100);
          } else {
            setStability(s => {
              const ns = s - 10;
              if (ns <= 0) setGameState("gameover");
              return Math.max(0, ns);
            });
          }
        } else {
          remaining.push(w);
        }
      }
      return remaining;
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] bg-slate-900 text-slate-100 p-4 rounded-xl select-none">
      <div className="w-full max-w-md flex justify-between items-center mb-4 bg-slate-800 p-3 rounded-lg border border-slate-700">
        <div>
          <span className="text-xs text-slate-400 block">SCORE</span>
          <span className="text-xl font-bold text-cyan-400 font-mono">{score}</span>
        </div>
        <div>
          <span className="text-xs text-slate-400 block">STABILITY</span>
          <div className="w-32 bg-slate-700 h-3 rounded-full overflow-hidden mt-1">
            <div 
              className="bg-cyan-500 h-full transition-all duration-200"
              style={{ width: `${stability}%` }}
            />
          </div>
        </div>
      </div>

      <div className="relative border-2 border-slate-700 rounded-lg overflow-hidden bg-slate-950 shadow-inner">
        <canvas
          ref={canvasRef}
          width={400} 
          height={400}
          onClick={handleCanvasClick}
          className="cursor-crosshair block"
        />

        {gameState === "start" && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center">
            <span className="text-4xl mb-2">🔤</span>
            <h2 className="text-xl font-bold text-cyan-400 mb-2">Ligature Liar Detector</h2>
            <p className="text-sm text-slate-300 mb-6">Click incoming items with fake or suspicious ligatures. Avoid normal text!</p>
            <button
              onClick={startGame}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 py-2.5 rounded-lg transition-colors shadow-lg shadow-cyan-500/20"
            >
              Initialize Scanner
            </button>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center">
            <span className="text-4xl mb-2">⚠️</span>
            <h2 className="text-xl font-bold text-red-400 mb-1">Buffer Overflow</h2>
            <p className="text-sm text-slate-300 mb-4">Final Score: <span className="font-mono text-cyan-400 font-bold">{score}</span></p>
            <button
              onClick={startGame}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 py-2.5 rounded-lg transition-colors shadow-lg shadow-cyan-500/20"
            >
              Reboot Terminal
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
