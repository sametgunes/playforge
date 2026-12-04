"use client";

import { useState, useEffect, useCallback } from "react";

export default function TensorShiftPuzzle() {
  const [gridSize, setGridSize] = useState<number>(3);
  const [board, setBoard] = useState<boolean[][]>([]);
  const [moves, setMoves] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [gameState, setGameState] = useState<"start" | "playing" | "won" | "lost">("start");
  const [highScore, setHighScore] = useState<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tensor_high_score");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {
      // ignore storage errors
    }
  }, []);

  const initGame = useCallback((size: number) => {
    const newBoard: boolean[][] = Array(size).fill(false).map(() => Array(size).fill(false));
    // Randomly click a few cells to create a solvable puzzle
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (Math.random() > 0.6) {
          newBoard[r][c] = !newBoard[r][c];
          if (r > 0) newBoard[r - 1][c] = !newBoard[r - 1][c];
          if (r < size - 1) newBoard[r + 1][c] = !newBoard[r + 1][c];
          if (c > 0) newBoard[r][c - 1] = !newBoard[r][c - 1];
          if (c < size - 1) newBoard[r][c + 1] = !newBoard[r][c + 1];
        }
      }
    }
    // Ensure not already won
    const allOff = newBoard.every(row => row.every(cell => !cell));
    if (allOff) {
      newBoard[0][0] = true;
      newBoard[0][1] = true;
    }
    setBoard(newBoard);
    setMoves(0);
    setTimeLeft(60 + size * 15);
    setGameState("playing");
  }, []);

  useEffect(() => {
    if (gameState !== "playing") return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          setGameState("lost");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState]);

  const handleCellClick = (r: number, c: number) => {
    if (gameState !== "playing") return;
    const newBoard = board.map(row => [...row]);
    const toggle = (row: number, col: number) => {
      if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
        newBoard[row][col] = !newBoard[row][col];
      }
    };
    toggle(r, c);
    toggle(r - 1, c);
    toggle(r + 1, c);
    toggle(r, c - 1);
    toggle(r, c + 1);

    setBoard(newBoard);
    setMoves(m => m + 1);

    const won = newBoard.every(row => row.every(cell => !cell));
    if (won) {
      setGameState("won");
      const score = timeLeft * 10 + Math.max(0, 200 - moves * 5);
      if (score > highScore) {
        setHighScore(score);
        try {
          localStorage.setItem("tensor_high_score", score.toString());
        } catch {
          // ignore
        }
      }
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100 p-4 select-none">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col items-center">
        <div className="flex items-center justify-between w-full mb-4">
          <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-indigo-500 bg-clip-text text-transparent">
            🧠 Tensor Shift Puzzle
          </h1>
          <div className="text-xs bg-slate-800 px-3 py-1 rounded-full text-slate-300">
            High Score: <span className="text-cyan-400 font-bold">{highScore}</span>
          </div>
        </div>

        {gameState === "start" && (
          <div className="flex flex-col items-center py-8 text-center">
            <p className="text-slate-400 text-sm mb-6">
              Synchronize all memory nodes by clearing the matrix. Toggling a node flips its orthogonal neighbors!
            </p>
            <div className="flex gap-3 mb-6">
              {[3, 4, 5].map(size => (
                <button
                  key={size}
                  onClick={() => {
                    setGridSize(size);
                    initGame(size);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-400 font-semibold rounded-xl border border-slate-700 transition"
                >
                  {size}x{size} Grid
                </button>
              ))}
            </div>
          </div>
        )}

        {gameState === "playing" && (
          <div className="w-full flex flex-col items-center">
            <div className="flex justify-between w-full mb-4 text-sm text-slate-400">
              <div>Moves: <span className="text-slate-100 font-mono font-bold">{moves}</span></div>
              <div>Time: <span className={`font-mono font-bold ${timeLeft < 10 ? "text-red-400 animate-pulse" : "text-cyan-400"}`}>{timeLeft}s</span></div>
            </div>

            <div
              className="grid gap-2 mb-6 p-2 bg-slate-950 rounded-xl border border-slate-800"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
              }}
            >
              {board.map((row, r) =>
                row.map((active, c) => (
                  <button
                    key={`${r}-${c}`}
                    onClick={() => handleCellClick(r, c)}
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg transition-all duration-150 flex items-center justify-center font-mono text-sm font-bold shadow-md ${
                      active
                        ? "bg-cyan-500 text-slate-950 shadow-cyan-500/30 scale-95"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200"
                    }`}
                  >
                    {active ? "ON" : "OFF"}
                  </button>
                ))
              )}
            </div>

            <button
              onClick={() => setGameState("start")}
              className="text-xs text-slate-500 hover:text-slate-300 underline"
            >
              Abandon Mission
            </button>
          </div>
        )}

        {(gameState === "won" || gameState === "lost") && (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="text-4xl mb-2">{gameState === "won" ? "🎉" : "💥"}</div>
            <h2 className="text-lg font-bold text-slate-100 mb-1">
              {gameState === "won" ? "Nodes Synchronized!" : "Quantum Collapse!"}
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              {gameState === "won"
                ? `Completed in ${moves} moves with ${timeLeft}s remaining.`
                : "Time ran out before stable alignment was reached."}
            </p>
            <button
              onClick={() => initGame(gridSize)}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-indigo-500 text-slate-950 font-bold rounded-xl shadow-lg hover:opacity-90 transition"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
