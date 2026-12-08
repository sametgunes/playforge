"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface CritterNode {
  id: number;
  x: number;
  y: number;
  active: boolean;
  type: 'raccoon' | 'fox' | 'squirrel' | null;
  timer: number;
}

export default function DarkFiberCritterCam() {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start');
  const [score, setScore] = useState<number>(0);
  const [bandwidth, setBandwidth] = useState<number>(100);
  const [nodes, setNodes] = useState<CritterNode[]>([]);
  const [combo, setCombo] = useState<number>(1);
  const requestRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  // Initialize nodes
  const initGame = () => {
    const initialNodes: CritterNode[] = Array.from({ length: 9 }, (_, i) => ({
      id: i,
      x: (i % 3) * 33 + 16,
      y: Math.floor(i / 3) * 33 + 16,
      active: false,
      type: null,
      timer: 0,
    }));
    setNodes(initialNodes);
    setScore(0);
    setBandwidth(100);
    setCombo(1);
    setGameState('playing');
  };

  const spawnCritter = useCallback(() => {
    setNodes((prevNodes) => {
      const inactiveIndices = prevNodes
        .map((n, idx) => (!n.active ? idx : -1))
        .filter((idx) => idx !== -1);

      if (inactiveIndices.length === 0) return prevNodes;

      const randomIndex = inactiveIndices[Math.floor(Math.random() * inactiveIndices.length)];
      const types: ('raccoon' | 'fox' | 'squirrel')[] = ['raccoon', 'fox', 'squirrel'];
      const randomType = types[Math.floor(Math.random() * types.length)];

      return prevNodes.map((node, idx) => {
        if (idx === randomIndex) {
          return {
            ...node,
            active: true,
            type: randomType,
            timer: 120, // frames before it disappears
          };
        }
        return node;
      });
    });
  }, []);

  const handleNodeClick = (id: number) => {
    if (gameState !== 'playing') return;

    setNodes((prevNodes) => {
      const target = prevNodes[id];
      if (target.active) {
        setScore((s) => s + 100 * combo);
        setCombo((c) => Math.min(c + 1, 5));
        setBandwidth((b) => Math.min(100, b + 5));
        return prevNodes.map((node, idx) => (idx === id ? { ...node, active: false, type: null } : node));
      } else {
        setCombo(1);
        setBandwidth((b) => Math.max(0, b - 10));
        return prevNodes;
      }
    });
  };

  const updateGame = useCallback((time: number) => {
    if (lastTimeRef.current === 0) lastTimeRef.current = time;
    const delta = time - lastTimeRef.current;

    if (delta > 800) {
      spawnCritter();
      lastTimeRef.current = time;
    }

    setBandwidth((b) => {
      const nextB = b - 0.05;
      if (nextB <= 0) {
        setGameState('gameover');
      }
      return nextB;
    });

    setNodes((prevNodes) =>
      prevNodes.map((node) => {
        if (!node.active) return node;
        const newTimer = node.timer - 1;
        if (newTimer <= 0) {
          setCombo(1);
          return { ...node, active: false, type: null, timer: 0 };
        }
        return { ...node, timer: newTimer };
      })
    );

    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(updateGame);
    }
  }, [gameState, spawnCritter]);

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(updateGame);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, updateGame]);

  return (
    <main className="flex flex-col items-center justify-center min-h-[80vh] p-4 text-slate-100 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
          <div>
            <h1 className="text-xl font-black text-emerald-400 flex items-center gap-2">
              <span>🐿️</span> Dark Fiber Cam
            </h1>
            <p className="text-xs text-slate-400">Urban Wildlife Surveillance</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-mono font-bold text-cyan-400">{score}</div>
            <div className="text-xs text-slate-400">Combo x{combo}</div>
          </div>
        </div>

        {/* Bandwidth Meter */}
        {gameState === 'playing' && (
          <div className="mb-6">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Network Bandwidth</span>
              <span className="font-mono">{Math.round(bandwidth)}%</span>
            </div>
            <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden p-0.5 border border-slate-700">
              <div 
                className={`h-full rounded-full transition-all duration-200 ${
                  bandwidth > 50 ? 'bg-emerald-500' : bandwidth > 20 ? 'bg-amber-500' : 'bg-rose-500 animate-pulse'
                }`}
                style={{ width: `${bandwidth}%` }}
              />
            </div>
          </div>
        )}

        {/* Main Grid Area */}
        {gameState === 'start' && (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">🦊🦝🐿️</div>
            <h2 className="text-lg font-bold text-slate-200 mb-2">Critters in the Conduit!</h2>
            <p className="text-sm text-slate-400 mb-6 px-4">
              Urban animals are causing high-res thermal anomalies in unused dark fiber cables. Tap the glowing nodes to snap photos and keep bandwidth stable!
            </p>
            <button
              onClick={initGame}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-8 py-3 rounded-xl shadow-lg transition transform active:scale-95"
            >
              Initialize Stream
            </button>
          </div>
        )}

        {gameState === 'playing' && (
          <div className="grid grid-cols-3 gap-3 aspect-square mb-4">
            {nodes.map((node) => (
              <button
                key={node.id}
                onClick={() => handleNodeClick(node.id)}
                className={`relative rounded-xl border flex items-center justify-center transition-all duration-150 overflow-hidden ${
                  node.active 
                    ? 'bg-slate-800 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.3)] animate-pulse' 
                    : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="absolute top-2 left-2 text-[10px] font-mono text-slate-600">
                  NODE_0{node.id + 1}
                </span>
                {node.active && (
                  <span className="text-4xl animate-bounce">
                    {node.type === 'raccoon' ? '🦝' : node.type === 'fox' ? '🦊' : '🐿️'}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="text-center py-10">
            <div className="text-5xl mb-4">💥</div>
            <h2 className="text-xl font-bold text-rose-400 mb-1">Bandwidth Overload!</h2>
            <p className="text-sm text-slate-400 mb-6">
              The critters chewed through too many cables. Final Score: <strong className="text-cyan-400 font-mono">{score}</strong>
            </p>
            <button
              onClick={initGame}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-8 py-3 rounded-xl shadow-lg transition transform active:scale-95"
            >
              Reboot Network
            </button>
          </div>
        )}

        {/* Footer info */}
        <div className="mt-4 text-center text-xs text-slate-500">
          Secure fiber surveillance node v2.0.4 • High-speed reactive protocol
        </div>
      </div>
    </main>
  );
}