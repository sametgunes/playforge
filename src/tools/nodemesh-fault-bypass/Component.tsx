"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Node {
  id: number;
  row: number;
  col: number;
  dir: 0 | 1 | 2; // 0: Straight, 1: Up-Diag, 2: Down-Diag
  isFaulty: boolean;
  faultTimer: number;
}

interface Packet {
  id: number;
  fromNode: number;
  toNode: number;
  t: number;
  speed: number;
  color: string;
}

const ROWS = 4;
const COLS = 5;

export default function NodeMeshGame() {
  const [gameState, setGameState] = useState<"idle" | "running" | "over">("idle");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [instability, setInstability] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nodesRef = useRef<Node[]>([]);
  const packetsRef = useRef<Packet[]>([]);
  const packetIdGen = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const faultTimerRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Audio cue synthesizer
  const playTone = useCallback((freq: number, type: OscillatorType, dur: number) => {
    if (!soundEnabled) return;
    try {
      const ctx = audioCtxRef.current || new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      // Web Audio disabled
    }
  }, [soundEnabled]);

  // Initialize Grid
  const initGrid = useCallback(() => {
    const newNodes: Node[] = [];
    let id = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        newNodes.push({
          id: id++,
          row: r,
          col: c,
          dir: 0,
          isFaulty: false,
          faultTimer: 0,
        });
      }
    }
    nodesRef.current = newNodes;
    packetsRef.current = [];
    packetIdGen.current = 0;
    spawnTimerRef.current = 0;
    faultTimerRef.current = 0;
  }, []);

  // Load High Score
  useEffect(() => {
    try {
      const saved = localStorage.getItem("nodemesh_high_score");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {
      // LocalStorage unavailable
    }
  }, []);

  // Start Game
  const startGame = () => {
    initGrid();
    setScore(0);
    setInstability(0);
    setGameState("running");
    playTone(440, "triangle", 0.15);
  };

  // Node helper to find index
  const getNode = (r: number, c: number): Node | undefined => {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return undefined;
    return nodesRef.current[r * COLS + c];
  };

  // Get next target node index
  const getNextNodeIndex = (node: Node): number | null => {
    if (node.col >= COLS - 1) return null; // Terminal
    let targetRow = node.row;
    if (node.dir === 1) targetRow = Math.max(0, node.row - 1);
    if (node.dir === 2) targetRow = Math.min(ROWS - 1, node.row + 1);
    const target = getNode(targetRow, node.col + 1);
    return target ? target.id : null;
  };

  // Handle pointer interactions
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (gameState !== "running") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    const colWidth = canvas.width / (COLS + 1);
    const rowHeight = canvas.height / (ROWS + 1);

    nodesRef.current.forEach((n) => {
      const nx = (n.col + 1) * colWidth;
      const ny = (n.row + 1) * rowHeight;
      const dist = Math.hypot(x - nx, y - ny);

      if (dist < 28) {
        if (n.isFaulty) {
          n.isFaulty = false;
          n.faultTimer = 0;
          playTone(660, "sine", 0.1);
        } else {
          n.dir = ((n.dir + 1) % 3) as 0 | 1 | 2;
          playTone(330 + n.dir * 110, "triangle", 0.08);
        }
      }
    });
  };

  // Game Loop
  useEffect(() => {
    if (gameState !== "running") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = Math.min(0.1, (currentTime - lastTime) / 1000);
      lastTime = currentTime;

      const width = canvas.width;
      const height = canvas.height;
      const colWidth = width / (COLS + 1);
      const rowHeight = height / (ROWS + 1);

      // Spawn random faults
      faultTimerRef.current += dt;
      if (faultTimerRef.current > Math.max(1.5, 4.0 - score * 0.001)) {
        faultTimerRef.current = 0;
        const available = nodesRef.current.filter((n) => !n.isFaulty && n.col > 0 && n.col < COLS - 1);
        if (available.length > 0) {
          const target = available[Math.floor(Math.random() * available.length)];
          target.isFaulty = true;
          playTone(180, "sawtooth", 0.25);
        }
      }

      // Spawn data packets
      spawnTimerRef.current += dt;
      if (spawnTimerRef.current > Math.max(0.6, 1.8 - score * 0.0008)) {
        spawnTimerRef.current = 0;
        const startRow = Math.floor(Math.random() * ROWS);
        const startNode = getNode(startRow, 0);
        if (startNode) {
          const nxt = getNextNodeIndex(startNode);
          if (nxt !== null) {
            packetsRef.current.push({
              id: packetIdGen.current++,
              fromNode: startNode.id,
              toNode: nxt,
              t: 0,
              speed: 0.85 + Math.random() * 0.35,
              color: Math.random() > 0.5 ? "#38bdf8" : "#34d399",
            });
          }
        }
      }

      // Clear canvas
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, width, height);

      // Draw grid tracks
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      nodesRef.current.forEach((n) => {
        const x = (n.col + 1) * colWidth;
        const y = (n.row + 1) * rowHeight;
        // Potential lines
        if (n.col < COLS - 1) {
          [0, 1, 2].forEach((dir) => {
            let tRow = n.row;
            if (dir === 1 && n.row > 0) tRow = n.row - 1;
            if (dir === 2 && n.row < ROWS - 1) tRow = n.row + 1;
            const target = getNode(tRow, n.col + 1);
            if (target) {
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo((target.col + 1) * colWidth, (target.row + 1) * rowHeight);
              ctx.stroke();
            }
          });
        }
      });

      // Draw active node switch connections
      nodesRef.current.forEach((n) => {
        const nx = (n.col + 1) * colWidth;
        const ny = (n.row + 1) * rowHeight;
        const nxtIdx = getNextNodeIndex(n);
        if (nxtIdx !== null) {
          const target = nodesRef.current[nxtIdx];
          ctx.strokeStyle = n.isFaulty ? "#ef4444" : "#38bdf8";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo((target.col + 1) * colWidth, (target.row + 1) * rowHeight);
          ctx.stroke();
        }
      });

      // Update and Draw Packets
      for (let i = packetsRef.current.length - 1; i >= 0; i--) {
        const p = packetsRef.current[i];
        p.t += dt * p.speed;

        const fromNode = nodesRef.current[p.fromNode];
        const toNode = nodesRef.current[p.toNode];
        const fx = (fromNode.col + 1) * colWidth;
        const fy = (fromNode.row + 1) * rowHeight;
        const tx = (toNode.col + 1) * colWidth;
        const ty = (toNode.row + 1) * rowHeight;

        const px = fx + (tx - fx) * p.t;
        const py = fy + (ty - fy) * p.t;

        // Render packet glow
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Packet reached target node
        if (p.t >= 1) {
          if (toNode.isFaulty) {
            // Packet corrupted
            packetsRef.current.splice(i, 1);
            playTone(140, "sawtooth", 0.2);
            setInstability((prev) => {
              const next = Math.min(100, prev + 18);
              if (next >= 100) {
                setGameState("over");
              }
              return next;
            });
          } else if (toNode.col === COLS - 1) {
            // Delivered safely to controller!
            packetsRef.current.splice(i, 1);
            playTone(880, "sine", 0.08);
            setScore((s) => {
              const next = s + 100;
              setHighScore((h) => {
                const newH = Math.max(h, next);
                try { localStorage.setItem("nodemesh_high_score", newH.toString()); } catch {}
                return newH;
              });
              return next;
            });
            setInstability((prev) => Math.max(0, prev - 3));
          } else {
            // Hop to next connection
            const nextTarget = getNextNodeIndex(toNode);
            if (nextTarget !== null) {
              p.fromNode = toNode.id;
              p.toNode = nextTarget;
              p.t = 0;
            } else {
              packetsRef.current.splice(i, 1);
            }
          }
        }
      }

      // Draw Switch Nodes
      nodesRef.current.forEach((n) => {
        const x = (n.col + 1) * colWidth;
        const y = (n.row + 1) * rowHeight;

        // Node background & status
        ctx.fillStyle = n.isFaulty ? "#7f1d1d" : "#0f172a";
        ctx.strokeStyle = n.isFaulty ? "#f87171" : "#38bdf8";
        ctx.lineWidth = 2.5;

        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw Directional indicator inside node
        ctx.strokeStyle = n.isFaulty ? "#fca5a5" : "#e0f2fe";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 6, y);
        if (n.dir === 0) {
          ctx.lineTo(x + 7, y);
          ctx.lineTo(x + 3, y - 4);
          ctx.moveTo(x + 7, y);
          ctx.lineTo(x + 3, y + 4);
        } else if (n.dir === 1) {
          ctx.lineTo(x + 6, y - 6);
          ctx.lineTo(x + 1, y - 6);
          ctx.moveTo(x + 6, y - 6);
          ctx.lineTo(x + 6, y - 1);
        } else {
          ctx.lineTo(x + 6, y + 6);
          ctx.lineTo(x + 1, y + 6);
          ctx.moveTo(x + 6, y + 6);
          ctx.lineTo(x + 6, y + 1);
        }
        ctx.stroke();

        // Fault badge
        if (n.isFaulty) {
          ctx.fillStyle = "#ef4444";
          ctx.font = "10px monospace";
          ctx.textAlign = "center";
          ctx.fillText("ERR", x, y + 28);
        }
      });

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [gameState, score, playTone]);

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-950 text-slate-100 min-h-screen select-none font-sans">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl relative">
        {/* Header telemetry */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-cyan-400 animate-pulse" />
              <h1 className="text-xl font-bold tracking-tight text-white">NODEMESH: BYPASS</h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">SCADA Industrial Link Redundancy</p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <div>
              <div className="text-xs font-mono text-slate-400">THROUGHPUT</div>
              <div className="text-lg font-bold font-mono text-cyan-400">{score} <span className="text-xs text-slate-400">Gb/s</span></div>
            </div>
            <div>
              <div className="text-xs font-mono text-slate-400">RECORD</div>
              <div className="text-lg font-bold font-mono text-emerald-400">{highScore}</div>
            </div>
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="p-2 text-xs bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition"
            >
              {soundEnabled ? "🔊" : "🔇"}
            </button>
          </div>
        </div>

        {/* Instability bar */}
        <div className="mb-3">
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-slate-400">GRID CORRUPTION / INSTABILITY</span>
            <span className={instability > 70 ? "text-rose-400 font-bold" : "text-slate-300"}>
              {instability}%
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                instability > 75 ? "bg-rose-500 animate-pulse" : instability > 40 ? "bg-amber-400" : "bg-cyan-500"
              }`}
              style={{ width: `${instability}%` }}
            />
          </div>
        </div>

        {/* Canvas container */}
        <div className="relative w-full aspect-[4/3] bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-inner">
          <canvas
            ref={canvasRef}
            width={640}
            height={480}
            onClick={handleCanvasClick}
            onTouchStart={handleCanvasClick}
            className="w-full h-full cursor-pointer block"
          />

          {/* Overlays */}
          {gameState === "idle" && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-2xl mb-3 border border-cyan-500/30">
                ⚡
              </div>
              <h2 className="text-lg font-bold text-white mb-1">Industrial Fault Tolerant Network</h2>
              <p className="text-xs text-slate-300 max-w-sm mb-5 leading-relaxed">
                Packets flow from Sensors (Left) to Controllers (Right). Tap blue nodes to toggle outbound routes. Tap red <span className="text-rose-400 font-semibold">ERR</span> nodes to clear faults before packets crash.
              </p>
              <button
                onClick={startGame}
                className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm rounded-xl transition-transform active:scale-95 shadow-lg shadow-cyan-500/20"
              >
                Initialize Network Link
              </button>
            </div>
          )}

          {gameState === "over" && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center text-2xl mb-2 border border-rose-500/30">
                ⚠️
              </div>
              <h2 className="text-xl font-bold text-rose-400 mb-1">SYSTEMIC GRID BLACKOUT</h2>
              <p className="text-xs text-slate-300 max-w-sm mb-4">
                Packet corruption overwhelmed emergency tolerances. Network pipeline collapsed.
              </p>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 w-48 mb-5 text-center">
                <div className="text-xs text-slate-400 font-mono">FINAL ROUTE</div>
                <div className="text-2xl font-black font-mono text-cyan-400">{score} <span className="text-xs font-normal text-slate-400">Gb/s</span></div>
              </div>
              <button
                onClick={startGame}
                className="px-6 py-2.5 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-sm rounded-xl transition-transform active:scale-95 shadow-lg shadow-rose-500/20"
              >
                Reboot Node Cluster
              </button>
            </div>
          )}
        </div>

        {/* Footer controls instructions */}
        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 font-mono">
          <span>[TAP NODE]: Toggle Switch Track</span>
          <span>[TAP RED NODE]: Emergency Repair</span>
          <span>[TARGET]: 0% Packet Loss</span>
        </div>
      </div>
    </div>
  );
}
