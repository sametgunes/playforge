"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Target {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  dist: number;
  angle: number;
  stealthAlpha: number;
  revealedTimer: number;
  type: "drone" | "stealth" | "boss";
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export default function RadarPulseIntercept() {
  const [gameState, setGameState] = useState<"idle" | "running" | "gameover">("idle");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [heat, setHeat] = useState<number>(0);
  const [overheated, setOverheated] = useState<boolean>(false);
  const [baseHealth, setBaseHealth] = useState<number>(100);
  const [combo, setCombo] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef<number>(0);
  const targetsRef = useRef<Target[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextTargetId = useRef<number>(1);
  const lastSpawnRef = useRef<number>(0);
  const pulseAnimRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("radar_highscore");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {}
  }, []);

  const playSound = useCallback((type: "ping" | "hit" | "alert" | "overheat") => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === "ping") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.12);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === "hit") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.18);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === "alert") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(180, now + 0.08);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === "overheat") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(140, now);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch {}
  }, []);

  const triggerPulse = useCallback(() => {
    if (gameState !== "running" || overheated) return;
    pulseAnimRef.current = 1.0;
    playSound("ping");

    setHeat((prev) => {
      const next = prev + 24;
      if (next >= 100) {
        setOverheated(true);
        playSound("overheat");
        setTimeout(() => setOverheated(false), 2400);
        return 100;
      }
      return next;
    });

    const beamAngle = angleRef.current;
    const spread = 0.38;
    let hits = 0;

    targetsRef.current = targetsRef.current.filter((t) => {
      let angleDiff = Math.abs(t.angle - beamAngle);
      if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;

      if (angleDiff < spread && t.dist > 30) {
        hits++;
        for (let i = 0; i < 12; i++) {
          particlesRef.current.push({
            x: t.x,
            y: t.y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 1,
            maxLife: 20 + Math.random() * 15,
            color: t.type === "stealth" ? "#a855f7" : "#06b6d4",
          });
        }
        return false;
      }
      return true;
    });

    if (hits > 0) {
      playSound("hit");
      setCombo((c) => c + hits);
      setScore((s) => s + hits * 100 * (1 + (hits - 1) * 0.5));
      setHeat((h) => Math.max(0, h - 8 * hits));
    } else {
      setCombo(0);
    }
  }, [gameState, overheated, playSound]);

  const startGame = () => {
    setGameState("running");
    setScore(0);
    setHeat(0);
    setBaseHealth(100);
    setOverheated(false);
    setCombo(0);
    targetsRef.current = [];
    particlesRef.current = [];
    lastSpawnRef.current = Date.now();
  };

  useEffect(() => {
    if (gameState !== "running") return;
    const interval = setInterval(() => {
      setHeat((h) => Math.max(0, h - 3.5));
    }, 100);
    return () => clearInterval(interval);
  }, [gameState]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        if (gameState === "idle" || gameState === "gameover") startGame();
        else triggerPulse();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [gameState, triggerPulse]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    let rad = Math.atan2(py - cy, px - cx);
    if (rad < 0) rad += 2 * Math.PI;
    angleRef.current = rad;
  };

  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const loop = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(cx, cy) - 18;

      ctx.fillStyle = "rgba(4, 13, 20, 0.4)";
      ctx.fillRect(0, 0, w, h);

      // Concentric range rings
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75, 1.0].forEach((ratio) => {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * ratio, 0, 2 * Math.PI);
        ctx.strokeStyle = "rgba(16, 185, 129, 0.2)";
        ctx.stroke();
      });

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - maxR, cy);
      ctx.lineTo(cx + maxR, cy);
      ctx.moveTo(cx, cy - maxR);
      ctx.lineTo(cx, cy + maxR);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.15)";
      ctx.stroke();

      if (gameState === "running") {
        const now = Date.now();
        const spawnRate = Math.max(650, 1800 - Math.floor(score / 400) * 120);
        if (now - lastSpawnRef.current > spawnRate) {
          lastSpawnRef.current = now;
          const spawnAngle = Math.random() * Math.PI * 2;
          const isStealth = Math.random() > 0.65;
          const spd = (1.1 + Math.random() * 1.4) * (1 + score / 8000);
          const targetX = cx + Math.cos(spawnAngle) * maxR;
          const targetY = cy + Math.sin(spawnAngle) * maxR;
          const moveAngle = Math.atan2(cy - targetY, cx - targetX) + (Math.random() - 0.5) * 0.4;

          targetsRef.current.push({
            id: nextTargetId.current++,
            x: targetX,
            y: targetY,
            vx: Math.cos(moveAngle) * spd,
            vy: Math.sin(moveAngle) * spd,
            radius: isStealth ? 6 : 8,
            dist: maxR,
            angle: spawnAngle,
            stealthAlpha: isStealth ? 0.25 : 0.85,
            revealedTimer: 0,
            type: isStealth ? "stealth" : "drone",
          });
        }

        // Beam emitter cone
        const bAngle = angleRef.current;
        const coneSpan = 0.38;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, bAngle - coneSpan, bAngle + coneSpan);
        ctx.closePath();
        const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, maxR);
        grad.addColorStop(0, overheated ? "rgba(239, 68, 68, 0.5)" : "rgba(6, 182, 212, 0.45)");
        grad.addColorStop(1, overheated ? "rgba(239, 68, 68, 0.02)" : "rgba(16, 185, 129, 0.03)");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();

        // Pulse burst visual
        if (pulseAnimRef.current > 0.05) {
          ctx.beginPath();
          ctx.arc(cx, cy, maxR * (1 - pulseAnimRef.current + 0.1), bAngle - coneSpan, bAngle + coneSpan);
          ctx.lineWidth = 4 * pulseAnimRef.current;
          ctx.strokeStyle = `rgba(34, 211, 238, ${pulseAnimRef.current})`;
          ctx.stroke();
          pulseAnimRef.current -= 0.07;
        }

        // Update & Render Targets
        let breachDmg = 0;
        targetsRef.current.forEach((t) => {
          t.x += t.vx;
          t.y += t.vy;
          const dx = t.x - cx;
          const dy = t.y - cy;
          t.dist = Math.sqrt(dx * dx + dy * dy);
          let a = Math.atan2(dy, dx);
          if (a < 0) a += 2 * Math.PI;
          t.angle = a;

          let angleDiff = Math.abs(t.angle - bAngle);
          if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;

          if (angleDiff < coneSpan) {
            t.revealedTimer = 20;
          } else if (t.revealedTimer > 0) {
            t.revealedTimer -= 1;
          }

          const isVis = t.revealedTimer > 0 || t.type !== "stealth";
          const alpha = t.revealedTimer > 0 ? 0.95 : t.stealthAlpha;

          if (isVis) {
            ctx.beginPath();
            ctx.arc(t.x, t.y, t.radius, 0, 2 * Math.PI);
            ctx.fillStyle = t.type === "stealth" ? `rgba(168, 85, 247, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = "#ffffff";
            ctx.stroke();
          }
        });

        // Filter out breached targets
        targetsRef.current = targetsRef.current.filter((t) => {
          if (t.dist <= 26) {
            breachDmg += t.type === "stealth" ? 16 : 10;
            return false;
          }
          return true;
        });

        if (breachDmg > 0) {
          playSound("alert");
          setBaseHealth((h) => {
            const next = Math.max(0, h - breachDmg);
            if (next <= 0) {
              setGameState("gameover");
              setHighScore((prev) => {
                const high = Math.max(prev, score);
                try { localStorage.setItem("radar_highscore", high.toString()); } catch {}
                return high;
              });
            }
            return next;
          });
        }

        // Particles
        particlesRef.current.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.life += 1;
          const fade = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, fade);
          ctx.fillRect(p.x, p.y, 2.5, 2.5);
          ctx.globalAlpha = 1.0;
        });
        particlesRef.current = particlesRef.current.filter((p) => p.life < p.maxLife);
      }

      // Central Transceiver Array
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
      ctx.fillStyle = overheated ? "#ef4444" : "#0f766e";
      ctx.fill();
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.stroke();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, overheated, score, playSound]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] w-full max-w-xl mx-auto p-4 bg-slate-950 text-slate-100 select-none font-mono rounded-2xl shadow-2xl border border-slate-800">
      <div className="w-full flex justify-between items-center mb-2 px-2">
        <div>
          <div className="text-xs text-slate-400 tracking-wider">ARRAY POWER: 250 kW</div>
          <div className="text-2xl font-black text-cyan-400 tracking-tight">{score} <span className="text-xs font-normal text-slate-500">PTS</span></div>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400 tracking-wider">HIGH SCORE</div>
          <div className="text-lg font-bold text-emerald-400">{highScore}</div>
        </div>
      </div>

      <div className="relative w-full aspect-square max-w-[420px] rounded-xl overflow-hidden border border-emerald-900/50 bg-[#03090e] shadow-inner">
        <canvas
          ref={canvasRef}
          width={420}
          height={420}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onClick={triggerPulse}
          className="w-full h-full cursor-crosshair touch-none"
        />

        {gameState === "idle" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-4xl mb-2">📡</div>
            <h2 className="text-xl font-black text-emerald-400 tracking-widest mb-2">RADAR INTERCEPT</h2>
            <p className="text-xs text-slate-300 mb-6 max-w-xs leading-relaxed">
              Sweep cursor to aim microwave transceiver. Press SPACE or Tap to pulse ping hostile drones before they reach the core.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg shadow-lg shadow-cyan-500/30 transition-all text-sm tracking-wider uppercase"
            >
              Engage Array
            </button>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-3xl font-extrabold text-red-500 mb-1 tracking-wider">CORE OVERRUN</div>
            <div className="text-sm text-slate-300 mb-2">Signal Intercept Complete</div>
            <div className="text-xl font-bold text-cyan-300 mb-6">Score: {score}</div>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg shadow-lg shadow-emerald-500/30 transition-all text-sm tracking-wider uppercase"
            >
              Reboot Array
            </button>
          </div>
        )}
      </div>

      <div className="w-full max-w-[420px] mt-4 space-y-3">
        <div>
          <div className="flex justify-between text-xs font-semibold mb-1">
            <span className="text-slate-400">CORE INTEGRITY</span>
            <span className={baseHealth < 30 ? "text-red-400" : "text-emerald-400"}>{baseHealth}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                baseHealth < 30 ? "bg-red-500" : "bg-emerald-400"
              }`}
              style={{ width: `${baseHealth}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold mb-1">
            <span className="text-slate-400">MAGNETRON HEAT {overheated && "[COOLING LOCKOUT]"}</span>
            <span className={heat > 80 ? "text-red-400" : "text-cyan-400"}>{Math.round(heat)}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                overheated ? "bg-red-500 animate-pulse" : heat > 70 ? "bg-amber-400" : "bg-cyan-400"
              }`}
              style={{ width: `${heat}%` }}
            />
          </div>
        </div>

        <div className="flex gap-2 pt-1">
          <button
            disabled={gameState !== "running" || overheated}
            onClick={triggerPulse}
            className={`flex-1 py-3 rounded-lg font-bold text-sm tracking-wider uppercase transition-all ${
              overheated
                ? "bg-red-950 text-red-400 border border-red-800 cursor-not-allowed"
                : "bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white shadow-md active:scale-95"
            }`}
          >
            {overheated ? "Overheated" : "Pulse Ping [Space]"}
          </button>
          {combo > 1 && (
            <div className="px-3 py-3 bg-purple-950/60 border border-purple-500/40 rounded-lg text-purple-300 text-xs font-bold flex items-center justify-center animate-bounce">
              {combo}x MULTI
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
