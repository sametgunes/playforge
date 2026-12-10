"use client";

import { useState, useEffect, useRef, useCallback } from "react";

type BlockType = 0 | 1 | 2 | 3; // 0: Heap(amber), 1: Stack(cyan), 2: Cache(emerald), 3: Leak(rose)
interface Block {
  type: BlockType;
  val: string;
  alpha: number;
}

const COLS = 6;
const ROWS = 9;
const TYPE_NAMES = ["HEAP", "STACK", "CACHE", "LEAK"];
const TYPE_COLORS = ["#f59e0b", "#06b6d4", "#10b981", "#f43f5e"];
const HEX_PREF = ["0xA", "0xB", "0xC", "0xDEAD"];

export default function RAMpocalypse() {
  const [grid, setGrid] = useState<Block[][]>([]);
  const [pressure, setPressure] = useState<number>(20);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [started, setStarted] = useState<boolean>(false);
  const [gcCooldown, setGcCooldown] = useState<number>(0);
  const [zramCooldown, setZramCooldown] = useState<number>(0);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playBeep = useCallback((freq: number, type: OscillatorType = "sine", dur = 0.1) => {
    if (!soundOn) return;
    try {
      const ctx = audioCtxRef.current || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioCtxRef.current = ctx;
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
    } catch {
      // Audio context might fail before user interaction
    }
  }, [soundOn]);

  const generateRow = useCallback((): Block[] => {
    return Array.from({ length: COLS }, () => {
      const isLeak = Math.random() < 0.12;
      const t: BlockType = isLeak ? 3 : (Math.floor(Math.random() * 3) as BlockType);
      const hex = isLeak ? "0xDEAD" : `${HEX_PREF[t]}${Math.floor(Math.random() * 90 + 10)}`;
      return { type: t, val: hex, alpha: 1 };
    });
  }, []);

  const initGame = useCallback(() => {
    const initialRows: Block[][] = [];
    for (let r = 0; r < 4; r++) {
      initialRows.push(generateRow());
    }
    setGrid(initialRows);
    setPressure(25);
    setScore(0);
    setLevel(1);
    setGameOver(false);
    setStarted(true);
    setGcCooldown(0);
    setZramCooldown(0);
    playBeep(440, "triangle", 0.15);
  }, [generateRow, playBeep]);

  useEffect(() => {
    try {
      const s = localStorage.getItem("rampocalypse_hiscore");
      if (s) setHighScore(parseInt(s, 10) || 0);
    } catch {}
  }, []);

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      try {
        localStorage.setItem("rampocalypse_hiscore", score.toString());
      } catch {}
    }
  }, [score, highScore]);

  // Memory pressure & row push tick
  useEffect(() => {
    if (!started || gameOver) return;
    const intervalMs = Math.max(800, 2600 - level * 200);
    const timer = setInterval(() => {
      setPressure((p) => {
        const nextP = p + 2.5 + level * 0.4;
        if (nextP >= 100) {
          setGameOver(true);
          playBeep(120, "sawtooth", 0.6);
          return 100;
        }
        return nextP;
      });

      setGrid((prev) => {
        if (prev.length >= ROWS) {
          setGameOver(true);
          playBeep(120, "sawtooth", 0.6);
          return prev;
        }
        return [...prev, generateRow()];
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [started, gameOver, level, generateRow, playBeep]);

  // Cooldown timers
  useEffect(() => {
    if (!started || gameOver) return;
    const cdTimer = setInterval(() => {
      setGcCooldown((c) => Math.max(0, c - 1));
      setZramCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(cdTimer);
  }, [started, gameOver]);

  // Click/Purge logic
  const handleBlockClick = (r: number, c: number) => {
    if (gameOver || !started) return;
    const target = grid[r]?.[c];
    if (!target) return;
    if (target.type === 3) {
      playBeep(160, "square", 0.1);
      return; // Cannot click leaks directly
    }

    // Flood fill to find matching connected group
    const visited: boolean[][] = Array.from({ length: grid.length }, () => Array(COLS).fill(false));
    const cluster: [number, number][] = [];
    const targetType = target.type;

    const dfs = (cr: number, cc: number) => {
      if (cr < 0 || cr >= grid.length || cc < 0 || cc >= COLS) return;
      if (visited[cr][cc]) return;
      visited[cr][cc] = true;
      if (grid[cr][cc].type !== targetType) return;
      cluster.push([cr, cc]);
      dfs(cr + 1, cc);
      dfs(cr - 1, cc);
      dfs(cr, cc + 1);
      dfs(cr, cc - 1);
    };

    dfs(r, c);

    if (cluster.length < 2) {
      playBeep(220, "square", 0.08);
      return;
    }

    // Find any adjacent leak blocks (type 3) to destroy as well!
    const leaksToPurge: [number, number][] = [];
    cluster.forEach(([cr, cc]) => {
      const neighbors = [
        [cr + 1, cc],
        [cr - 1, cc],
        [cr, cc + 1],
        [cr, cc - 1],
      ];
      neighbors.forEach(([nr, nc]) => {
        if (nr >= 0 && nr < grid.length && nc >= 0 && nc < COLS) {
          if (grid[nr][nc].type === 3 && !leaksToPurge.some(([x, y]) => x === nr && y === nc)) {
            leaksToPurge.push([nr, nc]);
          }
        }
      });
    });

    const totalDestroyed = cluster.length + leaksToPurge.length;
    playBeep(440 + cluster.length * 50, "triangle", 0.18);

    // Remove destroyed from grid and apply gravity
    const newGrid = grid.map((row) => [...row]);
    const toClear = new Set([...cluster, ...leaksToPurge].map(([pr, pc]) => `${pr},${pc}`));

    const colsFiltered: (Block | null)[][] = Array.from({ length: COLS }, () => []);
    for (let colIdx = 0; colIdx < COLS; colIdx++) {
      for (let rowIdx = 0; rowIdx < newGrid.length; rowIdx++) {
        if (!toClear.has(`${rowIdx},${colIdx}`)) {
          colsFiltered[colIdx].push(newGrid[rowIdx][colIdx]);
        }
      }
    }

    // Determine maximum height of remaining columns
    const maxRemaining = Math.max(0, ...colsFiltered.map((col) => col.length));
    const compactedGrid: Block[][] = [];
    for (let rowIdx = 0; rowIdx < maxRemaining; rowIdx++) {
      const newRow: Block[] = [];
      for (let colIdx = 0; colIdx < COLS; colIdx++) {
        if (rowIdx < colsFiltered[colIdx].length) {
          newRow.push(colsFiltered[colIdx][rowIdx]!);
        } else {
          const fillerType = (Math.floor(Math.random() * 3)) as BlockType;
          newRow.push({ type: fillerType, val: `${HEX_PREF[fillerType]}${Math.floor(Math.random() * 90 + 10)}`, alpha: 1 });
        }
      }
      compactedGrid.push(newRow);
    }

    const freedBytes = totalDestroyed * 64 * level;
    const pressureRelief = cluster.length * 3.5 + leaksToPurge.length * 5;

    setGrid(compactedGrid);
    setPressure((p) => Math.max(5, p - pressureRelief));
    setScore((s) => s + freedBytes);
    setLevel((l) => Math.floor((score + freedBytes) / 1000) + 1);
  };

  // Emergency Skill 1: ZRAM Squeeze (Deletes top row)
  const triggerZram = () => {
    if (zramCooldown > 0 || grid.length <= 1 || gameOver) return;
    playBeep(880, "sine", 0.25);
    setGrid((prev) => prev.slice(0, prev.length - 1));
    setPressure((p) => Math.max(5, p - 18));
    setZramCooldown(12);
  };

  // Emergency Skill 2: Garbage Collector (Removes all Leaks)
  const triggerGC = () => {
    if (gcCooldown > 0 || gameOver) return;
    playBeep(620, "sine", 0.3);
    let cleanedCount = 0;
    const cleanGrid = grid.map((row) =>
      row.map((b) => {
        if (b.type === 3) {
          cleanedCount++;
          const newType = (Math.floor(Math.random() * 3)) as BlockType;
          return { type: newType, val: `${HEX_PREF[newType]}00`, alpha: 1 };
        }
        return b;
      })
    );
    setGrid(cleanGrid);
    setScore((s) => s + cleanedCount * 128);
    setPressure((p) => Math.max(5, p - cleanedCount * 3));
    setGcCooldown(16);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[640px] p-4 bg-slate-950 text-slate-100 font-mono select-none">
      {/* Top OS Header Bar */}
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-t-xl px-4 py-2.5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-rose-500 animate-pulse" />
          <h1 className="font-bold text-sm tracking-wider text-cyan-400">RAMPOCALYPSE // OS_MEM</h1>
        </div>
        <button
          onClick={() => setSoundOn(!soundOn)}
          className="text-xs px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-400"
        >
          {soundOn ? "🔊 AUDIO" : "🔇 MUTE"}
        </button>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-md bg-slate-900/90 border-x border-b border-slate-800 p-4 rounded-b-xl shadow-2xl flex flex-col gap-3">
        {/* Score & Telemetry stats */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-slate-950 p-2 rounded border border-slate-800">
            <div className="text-slate-400">SWAP FREED</div>
            <div className="text-emerald-400 font-bold text-sm">{score} KB</div>
          </div>
          <div className="bg-slate-950 p-2 rounded border border-slate-800">
            <div className="text-slate-400">CORE LVL</div>
            <div className="text-cyan-400 font-bold text-sm">L{level}</div>
          </div>
          <div className="bg-slate-950 p-2 rounded border border-slate-800">
            <div className="text-slate-400">PEAK RECORD</div>
            <div className="text-amber-400 font-bold text-sm">{highScore} KB</div>
          </div>
        </div>

        {/* RAM Pressure Gauge */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400">RAM PRESSURE (OOM RISK)</span>
            <span className={`font-bold ${pressure > 75 ? "text-rose-400 animate-ping" : pressure > 50 ? "text-amber-400" : "text-emerald-400"}`}>
              {pressure.toFixed(1)}%
            </span>
          </div>
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 flex">
            <div
              className={`h-full transition-all duration-300 ${
                pressure > 80 ? "bg-rose-500" : pressure > 55 ? "bg-amber-500" : "bg-cyan-500"
              }`}
              style={{ width: `${Math.min(100, pressure)}%` }}
            />
          </div>
        </div>

        {/* Game Canvas / Matrix Area */}
        <div className="relative w-full aspect-[6/7] bg-slate-950 rounded-lg border border-slate-800 flex flex-col justify-end p-2 overflow-hidden shadow-inner">
          {!started ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90 z-20 gap-4">
              <div className="text-4xl">⚡💾</div>
              <h2 className="text-base font-bold text-cyan-400 uppercase tracking-widest">Prevent Out-Of-Memory Panic</h2>
              <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
                Tap matching connected memory pages (Heap, Stack, Cache) to compress them into ZRAM. Dissolve red Leaks by clearing adjacent blocks!
              </p>
              <button
                onClick={initGame}
                className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-lg text-sm uppercase tracking-wider transition-all transform active:scale-95 shadow-lg shadow-cyan-500/20"
              >
                Initialize Kernel
              </button>
            </div>
          ) : gameOver ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-rose-950/90 z-20 gap-3 border-2 border-rose-500/50 backdrop-blur-sm">
              <div className="text-3xl">⚠️ SYSTEM OOM KILLED</div>
              <p className="text-xs text-rose-200">The Linux Kernel killed processes to survive total RAM saturation.</p>
              <div className="text-lg font-bold text-white">Total Compressed: {score} KB</div>
              <button
                onClick={initGame}
                className="mt-2 px-5 py-2.5 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-lg text-sm uppercase tracking-wider transition-all transform active:scale-95"
              >
                Reboot Memory Daemon
              </button>
            </div>
          ) : null}

          {/* Grid Blocks */}
          <div className="flex flex-col-reverse gap-1.5 w-full">
            {grid.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-6 gap-1.5 w-full">
                {row.map((blk, cIdx) => (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    onClick={() => handleBlockClick(rIdx, cIdx)}
                    disabled={gameOver}
                    style={{ borderColor: TYPE_COLORS[blk.type] }}
                    className={`h-9 sm:h-10 rounded border flex flex-col items-center justify-center text-[10px] sm:text-xs font-bold transition-transform active:scale-90 ${
                      blk.type === 3
                        ? "bg-rose-950/80 text-rose-300 animate-pulse cursor-not-allowed border-rose-600"
                        : blk.type === 0
                        ? "bg-amber-950/40 text-amber-300 hover:bg-amber-900/60 border-amber-600/70"
                        : blk.type === 1
                        ? "bg-cyan-950/40 text-cyan-300 hover:bg-cyan-900/60 border-cyan-500/70"
                        : "bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/60 border-emerald-500/70"
                    }`}
                  >
                    <span className="scale-75 text-[8px] opacity-70">{TYPE_NAMES[blk.type]}</span>
                    <span className="leading-none">{blk.val}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Kernel Tools */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            onClick={triggerZram}
            disabled={!started || gameOver || zramCooldown > 0 || grid.length <= 1}
            className={`py-2 px-3 rounded text-xs font-bold flex flex-col items-center justify-center border ${
              zramCooldown === 0 && started && !gameOver
                ? "bg-cyan-950/80 border-cyan-500 text-cyan-300 hover:bg-cyan-900 cursor-pointer shadow-cyan-500/10 shadow"
                : "bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed"
            }`}
          >
            <span>🗜️ Z-COMPRESS</span>
            <span className="text-[9px] font-normal">{zramCooldown > 0 ? `COOLING: ${zramCooldown}s` : "Squeeze Top Row (-18%)"}</span>
          </button>

          <button
            onClick={triggerGC}
            disabled={!started || gameOver || gcCooldown > 0}
            className={`py-2 px-3 rounded text-xs font-bold flex flex-col items-center justify-center border ${
              gcCooldown === 0 && started && !gameOver
                ? "bg-emerald-950/80 border-emerald-500 text-emerald-300 hover:bg-emerald-900 cursor-pointer shadow-emerald-500/10 shadow"
                : "bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed"
            }`}
          >
            <span>🧹 GC SWEEPER</span>
            <span className="text-[9px] font-normal">{gcCooldown > 0 ? `COOLING: ${gcCooldown}s` : "Flush All Leaks"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}