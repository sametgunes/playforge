"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type CellType = 'empty' | 'anchor' | 'reactor' | 'catalyst';

interface GridCell {
  type: CellType;
  energy: number;
}

export default function CellClusterLab() {
  const [gridSize] = useState<number>(6);
  const [grid, setGrid] = useState<GridCell[][]>([]);
  const [selectedType, setSelectedType] = useState<CellType>('anchor');
  const [score, setScore] = useState<number>(0);
  const [stability, setStability] = useState<number>(100);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [gameStarted, setGameStarted] = useState<boolean>(false);

  const initGrid = useCallback(() => {
    const newGrid: GridCell[][] = [];
    for (let r = 0; r < gridSize; r++) {
      const row: GridCell[] = [];
      for (let c = 0; c < gridSize; c++) {
        row.push({ type: 'empty', energy: 0 });
      }
      newGrid.push(row);
    }
    setGrid(newGrid);
    setStability(100);
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
  }, [gridSize]);

  useEffect(() => {
    if (!gameStarted || gameOver) return;
    const timer = setInterval(() => {
      setStability((prev) => {
        const next = prev - 2;
        if (next <= 0) {
          setGameOver(true);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gameStarted, gameOver]);

  const handleCellClick = (r: number, c: number) => {
    if (gameOver || !gameStarted) return;
    if (grid[r][c].type !== 'empty') return;

    const newGrid = grid.map((row, ri) =>
      row.map((cell, ci) => {
        if (ri === r && ci === c) {
          let val = 10;
          if (selectedType === 'reactor') val = 25;
          if (selectedType === 'catalyst') val = 15;
          return { type: selectedType, energy: val };
        }
        return cell;
      })
    );

    setGrid(newGrid);
    setScore((prev) => prev + (selectedType === 'reactor' ? 30 : 15));
    setStability((prev) => Math.min(100, prev + 12));
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] bg-slate-900 text-cyan-200 p-6 rounded-2xl shadow-2xl font-sans select-none">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-extrabold text-cyan-400 tracking-wider mb-2">
          🧬 Cell Cluster Lab
        </h1>
        <p className="text-sm text-slate-400 max-w-md">
          Maintain systemic stability by placing responsive cellular nodes in platonic space.
        </p>
      </div>

      {gameStarted && (
        <div className="flex gap-6 mb-6 text-sm font-semibold">
          <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
            Score: <span className="text-cyan-400 font-bold">{score}</span>
          </div>
          <div className="bg-slate-800 px-4 py-2 rounded-xl border border-slate-700">
            Stability: <span className={`font-bold ${stability < 30 ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`}>{stability}%</span>
          </div>
        </div>
      )}

      {!gameStarted ? (
        <button
          onClick={initGrid}
          className="px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg transition-transform transform active:scale-95"
        >
          Initialize Experiment
        </button>
      ) : gameOver ? (
        <div className="text-center">
          <div className="text-xl font-bold text-red-400 mb-4">Cluster Collapse! Final Score: {score}</div>
          <button
            onClick={initGrid}
            className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-lg transition-transform transform active:scale-95"
          >
            Restart Experiment
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-3 mb-6">
            {(['anchor', 'reactor', 'catalyst'] as CellType[]).map((type) => (
              <button
                key={type}
                onClick={() => setSelectedType(type)}
                className={`px-4 py-2 rounded-lg font-medium text-sm capitalize transition-all ${
                  selectedType === type
                    ? 'bg-cyan-500 text-slate-950 shadow-md ring-2 ring-cyan-300'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-6 gap-2 bg-slate-950 p-4 rounded-2xl border border-slate-800 shadow-inner">
            {grid.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  onClick={() => handleCellClick(r, c)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg transition-all transform active:scale-90 ${
                    cell.type === 'empty'
                      ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700' 
                      : cell.type === 'anchor'
                      ? 'bg-blue-600 text-white shadow-md'
                      : cell.type === 'reactor'
                      ? 'bg-purple-600 text-white shadow-md animate-pulse'
                      : 'bg-emerald-600 text-white shadow-md'
                  }`}
                >
                  {cell.type === 'anchor' && '⚓'}
                  {cell.type === 'reactor' && '⚡'}
                  {cell.type === 'catalyst' && '✨'}
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}