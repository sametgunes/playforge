"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Missile {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  speed: number;
  targetBaseIndex: number;
}

interface Interceptor {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  speed: number;
}

interface Explosion {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  growthRate: number;
  shrinking: boolean;
  isChain: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
}

export default function SkyShieldGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [gameState, setGameState] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [wave, setWave] = useState<number>(1);
  const [ammo, setAmmo] = useState<number>(8);
  const [basesAlive, setBasesAlive] = useState<boolean[]>([true, true, true]);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gameRef = useRef({
    missiles: [] as Missile[],
    interceptors: [] as Interceptor[],
    explosions: [] as Explosion[],
    particles: [] as Particle[],
    nextMissileId: 1,
    spawnTimer: 0,
    waveMissilesSpawned: 0,
    waveMissilesTotal: 10,
    lastTime: 0,
    ammoCount: 8,
    ammoRechargeTimer: 0,
    bases: [true, true, true],
    scoreVal: 0,
    waveVal: 1,
    state: "idle" as "idle" | "playing" | "gameover",
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("skyshield_highscore");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {}
  }, []);

  const playTone = useCallback((freq: number, type: OscillatorType, dur: number, vol = 0.15) => {
    if (!soundEnabled) return;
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
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }, [soundEnabled]);

  const startGame = () => {
    gameRef.current = {
      missiles: [],
      interceptors: [],
      explosions: [],
      particles: [],
      nextMissileId: 1,
      spawnTimer: 0,
      waveMissilesSpawned: 0,
      waveMissilesTotal: 10,
      lastTime: performance.now(),
      ammoCount: 8,
      ammoRechargeTimer: 0,
      bases: [true, true, true],
      scoreVal: 0,
      waveVal: 1,
      state: "playing",
    };
    setScore(0);
    setWave(1);
    setAmmo(8);
    setBasesAlive([true, true, true]);
    setGameState("playing");
    playTone(440, "sine", 0.2, 0.2);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (gameRef.current.state !== "playing") return;
    if (gameRef.current.ammoCount <= 0) {
      playTone(150, "sawtooth", 0.1, 0.1);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;
    if ("touches" in e) {
      if (e.touches.length === 0) return;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    if (y > canvas.height - 40) return;

    gameRef.current.ammoCount -= 1;
    setAmmo(gameRef.current.ammoCount);

    const startX = canvas.width / 2;
    const startY = canvas.height - 20;
    gameRef.current.interceptors.push({
      x: startX,
      y: startY,
      startX,
      startY,
      targetX: x,
      targetY: y,
      progress: 0,
      speed: 1.8,
    });
    playTone(600, "triangle", 0.12, 0.15);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const loop = (timestamp: number) => {
      const g = gameRef.current;
      const dt = Math.min((timestamp - (g.lastTime || timestamp)) / 1000, 0.1);
      g.lastTime = timestamp;

      const w = canvas.width;
      const h = canvas.height;
      const basePositions = [
        { x: w * 0.2, y: h - 25 },
        { x: w * 0.5, y: h - 25 },
        { x: w * 0.8, y: h - 25 },
      ];

      if (g.state === "playing") {
        // Ammo recharge
        if (g.ammoCount < 8) {
          g.ammoRechargeTimer += dt;
          if (g.ammoRechargeTimer >= 1.2) {
            g.ammoCount = Math.min(8, g.ammoCount + 1);
            g.ammoRechargeTimer = 0;
            setAmmo(g.ammoCount);
          }
        }

        // Spawn wave missiles
        if (g.waveMissilesSpawned < g.waveMissilesTotal) {
          g.spawnTimer += dt;
          const spawnThreshold = Math.max(0.6, 2.2 - g.waveVal * 0.15);
          if (g.spawnTimer >= spawnThreshold) {
            g.spawnTimer = 0;
            g.waveMissilesSpawned += 1;
            const validBases = g.bases.map((alive, idx) => (alive ? idx : -1)).filter((idx) => idx !== -1);
            const targetBaseIdx = validBases.length > 0 ? validBases[Math.floor(Math.random() * validBases.length)] : Math.floor(Math.random() * 3);
            const targetPos = basePositions[targetBaseIdx];
            const startX = Math.random() * (w - 80) + 40;
            const speed = 45 + g.waveVal * 9 + Math.random() * 20;
            const angle = Math.atan2(targetPos.y, targetPos.x - startX);
            g.missiles.push({
              id: g.nextMissileId++,
              x: startX,
              y: 0,
              targetX: targetPos.x,
              targetY: targetPos.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              speed,
              targetBaseIndex: targetBaseIdx,
            });
          }
        } else if (g.missiles.length === 0 && g.interceptors.length === 0 && g.explosions.length === 0) {
          g.waveVal += 1;
          g.waveMissilesSpawned = 0;
          g.waveMissilesTotal = 10 + g.waveVal * 3;
          g.ammoCount = 8;
          setWave(g.waveVal);
          setAmmo(8);
          playTone(880, "sine", 0.3, 0.2);
        }

        // Update interceptors
        for (let i = g.interceptors.length - 1; i >= 0; i--) {
          const it = g.interceptors[i];
          it.progress += it.speed * dt;
          it.x = it.startX + (it.targetX - it.startX) * Math.min(1, it.progress);
          it.y = it.startY + (it.targetY - it.startY) * Math.min(1, it.progress);
          if (it.progress >= 1) {
            g.explosions.push({
              x: it.targetX,
              y: it.targetY,
              radius: 4,
              maxRadius: 38,
              growthRate: 45,
              shrinking: false,
              isChain: false,
            });
            g.interceptors.splice(i, 1);
            playTone(200, "sawtooth", 0.2, 0.15);
          }
        }

        // Update explosions
        for (let i = g.explosions.length - 1; i >= 0; i--) {
          const exp = g.explosions[i];
          if (!exp.shrinking) {
            exp.radius += exp.growthRate * dt;
            if (exp.radius >= exp.maxRadius) exp.shrinking = true;
          } else {
            exp.radius -= exp.growthRate * 0.7 * dt;
            if (exp.radius <= 0) {
              g.explosions.splice(i, 1);
              continue;
            }
          }
        }

        // Update missiles & check collision
        for (let i = g.missiles.length - 1; i >= 0; i--) {
          const m = g.missiles[i];
          m.x += m.vx * dt;
          m.y += m.vy * dt;

          let hitExplosion = false;
          for (const exp of g.explosions) {
            const dist = Math.hypot(m.x - exp.x, m.y - exp.y);
            if (dist <= exp.radius) {
              hitExplosion = true;
              break;
            }
          }

          if (hitExplosion) {
            g.missiles.splice(i, 1);
            g.scoreVal += 100 * g.waveVal;
            setScore(g.scoreVal);
            if (g.scoreVal > highScore) {
              setHighScore(g.scoreVal);
              try { localStorage.setItem("skyshield_highscore", g.scoreVal.toString()); } catch {}
            }
            g.explosions.push({
              x: m.x,
              y: m.y,
              radius: 4,
              maxRadius: 32,
              growthRate: 50,
              shrinking: false,
              isChain: true,
            });
            for (let p = 0; p < 8; p++) {
              const angle = Math.random() * Math.PI * 2;
              const spd = Math.random() * 80 + 30;
              g.particles.push({
                x: m.x,
                y: m.y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                alpha: 1,
                color: "#38bdf8",
              });
            }
            playTone(320, "square", 0.15, 0.18);
            continue;
          }

          if (m.y >= h - 30) {
            if (g.bases[m.targetBaseIndex]) {
              g.bases[m.targetBaseIndex] = false;
              setBasesAlive([...g.bases]);
              playTone(100, "sawtooth", 0.5, 0.3);
            }
            g.missiles.splice(i, 1);
            g.explosions.push({
              x: m.x,
              y: h - 25,
              radius: 5,
              maxRadius: 45,
              growthRate: 60,
              shrinking: false,
              isChain: true,
            });

            if (g.bases.every((alive) => !alive)) {
              g.state = "gameover";
              setGameState("gameover");
              playTone(80, "sawtooth", 0.8, 0.4);
            }
          }
        }

        // Update particles
        for (let p = g.particles.length - 1; p >= 0; p--) {
          const pt = g.particles[p];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.alpha -= dt * 1.5;
          if (pt.alpha <= 0) g.particles.splice(p, 1);
        }
      }

      // Render
      ctx.fillStyle = "#020617";
      ctx.fillRect(0, 0, w, h);

      // Vector radar grid
      ctx.strokeStyle = "rgba(14, 165, 233, 0.08)";
      ctx.lineWidth = 1;
      for (let r = 50; r < w; r += 70) {
        ctx.beginPath();
        ctx.arc(w / 2, h - 20, r, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }

      // Draw Domes / Bases
      basePositions.forEach((b, idx) => {
        const isAlive = g.bases[idx];
        ctx.save();
        if (isAlive) {
          ctx.fillStyle = "#0284c7";
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(b.x, b.y + 10, 20, Math.PI, 2 * Math.PI);
          ctx.fill();
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(b.x - 3, b.y - 12, 6, 8);
        } else {
          ctx.fillStyle = "#334155";
          ctx.beginPath();
          ctx.arc(b.x, b.y + 10, 16, Math.PI, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();
      });

      // Ground line
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, h - 15);
      ctx.lineTo(w, h - 15);
      ctx.stroke();

      // Battery launcher at center
      ctx.fillStyle = "#06b6d4";
      ctx.fillRect(w / 2 - 8, h - 25, 16, 12);

      // Interceptor trails and markers
      ctx.lineWidth = 2;
      for (const it of g.interceptors) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
        ctx.beginPath();
        ctx.moveTo(it.startX, it.startY);
        ctx.lineTo(it.x, it.y);
        ctx.stroke();

        // Target crosshair
        ctx.strokeStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(it.targetX, it.targetY, 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Missile tracks
      ctx.lineWidth = 2;
      for (const m of g.missiles) {
        ctx.strokeStyle = "#ef4444";
        ctx.shadowColor = "#f87171";
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 0.15, m.y - m.vy * 0.15);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = "#fecaca";
        ctx.beginPath();
        ctx.arc(m.x, m.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Explosions
      for (const exp of g.explosions) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, Math.max(0, exp.radius), 0, Math.PI * 2);
        ctx.fillStyle = exp.isChain ? "rgba(249, 115, 22, 0.35)" : "rgba(56, 189, 248, 0.35)";
        ctx.strokeStyle = exp.isChain ? "#fb923c" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of g.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [highScore, playTone]);

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-950 text-slate-100 min-h-[640px] select-none">
      {/* HUD Bar */}
      <div className="w-full max-w-2xl flex items-center justify-between bg-slate-900/90 border border-slate-800 px-4 py-2 rounded-t-xl text-sm font-mono">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-slate-400">WAVE </span>
            <span className="text-cyan-400 font-bold">{wave}</span>
          </div>
          <div>
            <span className="text-slate-400">SCORE </span>
            <span className="text-emerald-400 font-bold">{score}</span>
          </div>
          <div className="hidden sm:block">
            <span className="text-slate-500">HI </span>
            <span className="text-slate-300 font-bold">{highScore}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Ammo Pips */}
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-400 mr-1">AMMO:</span>
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className={`w-2 h-3.5 rounded-sm ${
                  i < ammo ? "bg-cyan-400 shadow-[0_0_6px_#22d3ee]" : "bg-slate-800 border border-slate-700"
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            aria-label="Toggle sound"
            className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            {soundEnabled ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      {/* Interactive Radar Screen */}
      <div className="relative w-full max-w-2xl bg-black border-x border-b border-slate-800 shadow-2xl rounded-b-xl overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          onClick={handleCanvasClick}
          onTouchStart={handleCanvasClick}
          className="w-full h-auto block touch-none"
        />

        {/* Overlay screens */}
        {gameState === "idle" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-3xl mb-3 shadow-[0_0_20px_#06b6d4]">
              📡
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-cyan-400 font-mono tracking-wider mb-2">
              SKYSHIELD INTERCEPT
            </h2>
            <p className="max-w-md text-xs sm:text-sm text-slate-300 mb-6 font-mono leading-relaxed">
              Hypersonic cruise threats are closing in on sector command domes. Tap or click airspace to fire
              expanding flak pulses and trigger chain detonations.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono rounded-lg transition-all shadow-[0_0_15px_#06b6d4] active:scale-95"
            >
              ENGAGE AIR DEFENSE
            </button>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="absolute inset-0 bg-red-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <h2 className="text-3xl font-black text-rose-500 font-mono tracking-widest mb-1">
              PERIMETER BREACHED
            </h2>
            <p className="text-sm text-rose-200 font-mono mb-4">All sector defense domes eliminated.</p>
            <div className="bg-slate-900/80 border border-slate-700 rounded-lg p-3 w-48 mb-6 font-mono">
              <div className="text-xs text-slate-400">FINAL SCORE</div>
              <div className="text-2xl font-bold text-amber-400">{score}</div>
              <div className="text-xs text-slate-400 mt-1">SURVIVED WAVES: {wave}</div>
            </div>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold font-mono rounded-lg transition-all shadow-[0_0_15px_#f43f5e] active:scale-95"
            >
              RE-DEPLOY BATTERY
            </button>
          </div>
        )}
      </div>

      {/* Sector Status Footer */}
      <div className="w-full max-w-2xl mt-3 flex items-center justify-between text-xs font-mono text-slate-400 px-2">
        <div className="flex items-center gap-2">
          <span>DOMES:</span>
          {basesAlive.map((alive, i) => (
            <span key={i} className={alive ? "text-cyan-400 font-bold" : "text-slate-600 line-through"}>
              ALPHA-{i + 1}
            </span>
          ))}
        </div>
        <div className="text-slate-500 text-[11px]">TIP: Lead missiles ahead of their trajectory</div>
      </div>
    </div>
  );
}