"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Barrier {
  z: number;
  startAngle: number;
  span: number;
  passed: boolean;
}

interface Orb {
  z: number;
  angle: number;
  collected: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export default function RabbitHoleHyperdive() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<"MENU" | "PLAYING" | "GAMEOVER">("MENU");
  const [score, setScore] = useState<number>(0);
  const [depth, setDepth] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [shields, setShields] = useState<number>(3);
  const [warpGauge, setWarpGauge] = useState<number>(0);
  const [isWarping, setIsWarping] = useState<boolean>(false);

  const gameRef = useRef({
    playerAngle: 0,
    targetAngle: 0,
    speed: 12,
    baseSpeed: 12,
    shields: 3,
    score: 0,
    depth: 0,
    multiplier: 1,
    warpGauge: 0,
    warpTimer: 0,
    barriers: [] as Barrier[],
    orbs: [] as Orb[],
    particles: [] as Particle[],
    keys: { left: false, right: false },
    lastSpawnZ: 1400,
    shake: 0,
  });

  const audioCtxRef = useRef<AudioContext | null>(null);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtxRef.current = new AudioContextClass();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  const playSound = useCallback((type: "orb" | "hit" | "warp" | "die") => {
    try {
      initAudio();
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === "orb") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1040, now + 0.12);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === "hit") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.25);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (type === "warp") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.4);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.41);
      } else if (type === "die") {
        osc.type = "square";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(40, now + 0.6);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.61);
      }
    } catch {
      // Audio context blocked
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("rabbit_hole_hiscore");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {
      // ignore
    }
  }, []);

  const triggerWarp = useCallback(() => {
    const g = gameRef.current;
    if (g.warpGauge >= 100 && g.warpTimer <= 0) {
      g.warpTimer = 160;
      g.warpGauge = 0;
      setWarpGauge(0);
      setIsWarping(true);
      playSound("warp");
    }
  }, [playSound]);

  const startGame = useCallback(() => {
    initAudio();
    const g = gameRef.current;
    g.playerAngle = 0;
    g.targetAngle = 0;
    g.speed = 14;
    g.baseSpeed = 14;
    g.shields = 3;
    g.score = 0;
    g.depth = 0;
    g.multiplier = 1;
    g.warpGauge = 0;
    g.warpTimer = 0;
    g.barriers = [];
    g.orbs = [];
    g.particles = [];
    g.lastSpawnZ = 600;
    g.shake = 0;

    // Populate initial items
    for (let z = 600; z < 2600; z += 180) {
      const angle = Math.random() * Math.PI * 2;
      if (Math.random() > 0.4) {
        g.barriers.push({
          z,
          startAngle: angle,
          span: Math.PI * (0.6 + Math.random() * 0.5),
          passed: false,
        });
      } else {
        g.orbs.push({
          z,
          angle,
          collected: false,
        });
      }
    }
    g.lastSpawnZ = 2600;

    setShields(3);
    setScore(0);
    setDepth(0);
    setWarpGauge(0);
    setIsWarping(false);
    setGameState("PLAYING");
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") gameRef.current.keys.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") gameRef.current.keys.right = true;
      if (e.code === "Space") {
        e.preventDefault();
        if (gameState === "PLAYING") triggerWarp();
        else if (gameState === "MENU" || gameState === "GAMEOVER") startGame();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") gameRef.current.keys.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") gameRef.current.keys.right = false;
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [gameState, startGame, triggerWarp]);

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loop = () => {
      const g = gameRef.current;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2 + (g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0);
      const cy = h / 2 + (g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0);
      if (g.shake > 0) g.shake *= 0.88;

      // Background clear
      ctx.fillStyle = "#050814";
      ctx.fillRect(0, 0, w, h);

      if (gameState === "PLAYING") {
        // Input Steering
        const steerSpeed = 0.055;
        if (g.keys.left) g.playerAngle -= steerSpeed;
        if (g.keys.right) g.playerAngle += steerSpeed;

        // Wrap angle
        while (g.playerAngle < 0) g.playerAngle += Math.PI * 2;
        while (g.playerAngle >= Math.PI * 2) g.playerAngle -= Math.PI * 2;

        // Warp physics
        if (g.warpTimer > 0) {
          g.warpTimer--;
          g.speed = g.baseSpeed * 2.5;
          if (g.warpTimer === 0) setIsWarping(false);
        } else {
          g.speed = g.baseSpeed + Math.min(g.depth / 800, 16);
        }

        g.depth += Math.round(g.speed / 4);
        g.score += Math.round((g.speed / 10) * g.multiplier);

        // Spawn new hazards
        while (g.lastSpawnZ - g.depth < 2400) {
          g.lastSpawnZ += 180 + Math.random() * 80;
          const rnd = Math.random();
          if (rnd > 0.38) {
            g.barriers.push({
              z: g.lastSpawnZ,
              startAngle: Math.random() * Math.PI * 2,
              span: Math.PI * (0.65 + Math.random() * 0.45),
              passed: false,
            });
          } else {
            g.orbs.push({
              z: g.lastSpawnZ,
              angle: Math.random() * Math.PI * 2,
              collected: false,
            });
          }
        }
      }

      // Draw pseudo-3D tunnel concentric rings
      const tunnelRadius = Math.min(w, h) * 0.44;
      const numRings = 16;
      const offsetZ = (g.depth * 1.5) % 100;

      for (let i = numRings; i >= 1; i--) {
        const z = i * 90 - offsetZ;
        if (z <= 10) continue;
        const scale = 200 / z;
        const r = tunnelRadius * scale;
        const alpha = Math.max(0.04, Math.min(0.7, (2000 - z) / 1800));

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = g.warpTimer > 0 ? `rgba(245, 158, 11, ${alpha * 1.2})` : `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = Math.max(1, 2.5 * scale);
        ctx.stroke();
      }

      // Draw longitudinal ribs
      const ribs = 8;
      for (let r = 0; r < ribs; r++) {
        const a = (r / ribs) * Math.PI * 2 - g.playerAngle * 0.4;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(cx + cosA * 15, cy + sinA * 15);
        ctx.lineTo(cx + cosA * tunnelRadius * 2.8, cy + sinA * tunnelRadius * 2.8);
        ctx.strokeStyle = "rgba(14, 165, 233, 0.12)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw and process Barriers
      for (let i = g.barriers.length - 1; i >= 0; i--) {
        const b = g.barriers[i];
        const relZ = b.z - g.depth;
        if (relZ <= -50) {
          g.barriers.splice(i, 1);
          continue;
        }
        if (relZ > 2200) continue;

        const scale = 200 / Math.max(relZ, 12);
        const rad = tunnelRadius * scale;
        const start = b.startAngle - g.playerAngle;
        const end = start + b.span;

        // Barrier collision check when crossing plane
        if (gameState === "PLAYING" && !b.passed && relZ <= 50 && relZ >= -20) {
          b.passed = true;
          // Normalize player angle to relative
          let normRel = -start % (Math.PI * 2);
          if (normRel < 0) normRel += Math.PI * 2;
          const inHazard = normRel >= 0 && normRel <= b.span;

          if (inHazard && g.warpTimer <= 0) {
            g.shields -= 1;
            g.multiplier = 1;
            g.shake = 18;
            setShields(g.shields);
            playSound("hit");
            for (let p = 0; p < 18; p++) {
              g.particles.push({
                x: cx + Math.cos(g.playerAngle) * (tunnelRadius * 0.7),
                y: cy + Math.sin(g.playerAngle) * (tunnelRadius * 0.7),
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                life: 25,
                color: "#ef4444",
              });
            }
            if (g.shields <= 0) {
              playSound("die");
              setGameState("GAMEOVER");
              setHighScore((prev) => {
                const nh = Math.max(prev, g.score);
                try {
                  localStorage.setItem("rabbit_hole_hiscore", nh.toString());
                } catch {
                  // ignore
                }
                return nh;
              });
            }
          }
        }

        // Render arc
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0, rad), start, end);
        ctx.strokeStyle = relZ < 150 ? "#ef4444" : "#f87171";
        ctx.lineWidth = Math.max(2, 12 * scale);
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Draw and process Orbs
      for (let i = g.orbs.length - 1; i >= 0; i--) {
        const orb = g.orbs[i];
        const relZ = orb.z - g.depth;
        if (relZ <= -50) {
          g.orbs.splice(i, 1);
          continue;
        }
        if (relZ > 2200) continue;

        const scale = 200 / Math.max(relZ, 12);
        const rad = tunnelRadius * scale * 0.82;
        const visualAngle = orb.angle - g.playerAngle;
        const ox = cx + Math.cos(visualAngle) * rad;
        const oy = cy + Math.sin(visualAngle) * rad;
        const size = Math.max(2, 9 * scale);

        if (gameState === "PLAYING" && !orb.collected && relZ <= 70 && relZ >= -20) {
          const distAngle = Math.abs(Math.sin((orb.angle - g.playerAngle) / 2));
          if (distAngle < 0.24) {
            orb.collected = true;
            g.score += 150 * g.multiplier;
            g.multiplier = Math.min(g.multiplier + 1, 8);
            g.warpGauge = Math.min(100, g.warpGauge + 14);
            setWarpGauge(g.warpGauge);
            playSound("orb");
            for (let p = 0; p < 8; p++) {
              g.particles.push({
                x: ox,
                y: oy,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 18,
                color: "#38bdf8",
              });
            }
          }
        }

        if (!orb.collected) {
          ctx.beginPath();
          ctx.arc(ox, oy, size, 0, Math.PI * 2);
          ctx.fillStyle = "#38bdf8";
          ctx.shadowColor = "#0284c7";
          ctx.shadowBlur = 12;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      // Particles
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const p = g.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) {
          g.particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.life / 6), 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Player Probe (positioned at bottom arc of ring)
      if (gameState === "PLAYING" || gameState === "GAMEOVER") {
        const probeDist = tunnelRadius * 0.85;
        const px = cx;
        const py = cy + probeDist;

        ctx.save();
        ctx.translate(px, py);
        // Probe Body
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(-12, 12);
        ctx.lineTo(0, 6);
        ctx.lineTo(12, 12);
        ctx.closePath();
        ctx.fillStyle = g.warpTimer > 0 ? "#fbbf24" : "#06b6d4";
        ctx.shadowColor = g.warpTimer > 0 ? "#f59e0b" : "#38bdf8";
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Thruster flame
        ctx.beginPath();
        ctx.moveTo(-5, 9);
        ctx.lineTo(0, 18 + Math.random() * 8);
        ctx.lineTo(5, 9);
        ctx.fillStyle = g.warpTimer > 0 ? "#ef4444" : "#38bdf8";
        ctx.fill();
        ctx.restore();
      }

      setScore(g.score);
      setDepth(g.depth);
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, playSound]);

  const handleTouchSteer = (direction: "left" | "right", active: boolean) => {
    initAudio();
    gameRef.current.keys[direction] = active;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] w-full max-w-3xl mx-auto p-4 bg-slate-950 text-slate-100 font-sans select-none rounded-2xl shadow-2xl border border-slate-800">
      {/* HUD Bar */}
      <div className="w-full flex items-center justify-between px-3 py-2 bg-slate-900/90 rounded-xl mb-3 border border-slate-800 text-sm">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-xs text-slate-400 block">DEPTH</span>
            <span className="font-mono font-bold text-cyan-400">{depth}m</span>
          </div>
          <div>
            <span className="text-xs text-slate-400 block">SCORE</span>
            <span className="font-mono font-bold text-amber-400">{score}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div>
            <span className="text-xs text-slate-400 block">WARP CHARGE</span>
            <div className="w-24 h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700 mt-0.5">
              <div
                className={`h-full transition-all duration-150 ${
                  warpGauge >= 100 ? "bg-amber-400 animate-pulse" : "bg-cyan-500"
                }`}
                style={{ width: `${warpGauge}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 block">SHIELDS</span>
            <div className="flex gap-1 mt-0.5">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-sm border ${
                    shields >= idx
                      ? "bg-rose-500 border-rose-400 shadow-[0_0_6px_rgba(244,63,94,0.8)]"
                      : "bg-slate-800 border-slate-700"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Viewport Canvas Frame */}
      <div className="relative w-full aspect-[4/3] max-h-[460px] rounded-xl overflow-hidden border border-cyan-900/40 shadow-inner bg-slate-950 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className="w-full h-full object-cover block"
        />

        {/* Overlay: Menu / Game Over */}
        {gameState === "MENU" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 tracking-wider mb-2">
              RABBIT HOLE
            </div>
            <p className="text-sm text-cyan-200 max-w-md mb-6 leading-relaxed">
              Plunge down the algorithmic tunnel. Rotate your probe to evade red firewall arcs, grab knowledge orbs, and trigger hyperdrive.
            </p>
            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black rounded-xl shadow-lg shadow-cyan-500/30 transform hover:-translate-y-0.5 transition active:scale-95 text-base"
            >
              INITIATE DIVE
            </button>
            <span className="text-xs text-slate-400 mt-4">Controls: [A/D] or [← / →] to Steer • [SPACE] for Warp</span>
          </div>
        )}

        {gameState === "GAMEOVER" && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-rose-500 font-bold text-sm tracking-widest uppercase mb-1">
              Signal Terminated
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold text-white mb-2">
              TUNNEL COLLAPSE
            </div>
            <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3 my-3 w-56 flex justify-around text-center">
              <div>
                <span className="text-[11px] text-slate-400 block">FINAL DEPTH</span>
                <span className="text-cyan-400 font-mono font-bold">{depth}m</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">HIGH SCORE</span>
                <span className="text-amber-400 font-mono font-bold">{highScore}</span>
              </div>
            </div>
            <button
              onClick={startGame}
              className="px-7 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-lg shadow-rose-600/30 transition transform hover:-translate-y-0.5 active:scale-95"
            >
              RETRY DIVE
            </button>
          </div>
        )}
      </div>

      {/* Touch & Mobile Controls */}
      <div className="w-full flex items-center justify-between gap-3 mt-3 sm:hidden">
        <button
          onPointerDown={() => handleTouchSteer("left", true)}
          onPointerUp={() => handleTouchSteer("left", false)}
          onPointerLeave={() => handleTouchSteer("left", false)}
          className="flex-1 py-4 bg-slate-900 border border-slate-800 rounded-xl active:bg-cyan-950 text-cyan-400 font-bold text-lg"
        >
          ◀ LEFT
        </button>
        <button
          onClick={triggerWarp}
          disabled={warpGauge < 100 || isWarping}
          className={`px-5 py-4 border rounded-xl font-black text-sm ${
            warpGauge >= 100 && !isWarping
              ? "bg-amber-500 text-slate-950 border-amber-400 animate-pulse"
              : "bg-slate-900/60 text-slate-600 border-slate-800"
          }`}
        >
          WARP
        </button>
        <button
          onPointerDown={() => handleTouchSteer("right", true)}
          onPointerUp={() => handleTouchSteer("right", false)}
          onPointerLeave={() => handleTouchSteer("right", false)}
          className="flex-1 py-4 bg-slate-900 border border-slate-800 rounded-xl active:bg-cyan-950 text-cyan-400 font-bold text-lg"
        >
          RIGHT ▶
        </button>
      </div>
    </div>
  );
}
