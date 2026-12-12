"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: "hostile" | "handshake" | "golden";
  radius: number;
  hp: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
}

export default function BeaconBreach() {
  const [gameActive, setGameActive] = useState<boolean>(false);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [integrity, setIntegrity] = useState<number>(100);
  const [empCharge, setEmpCharge] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const angleRef = useRef<number>(0);
  const stateRef = useRef({
    score: 0,
    integrity: 100,
    emp: 0,
    gameActive: false,
    gameOver: false,
    lastSpawn: 0,
    sweepAngle: 0
  });

  const packetsRef = useRef<Packet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextIdRef = useRef<number>(1);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("beacon_breach_highscore");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {
      // Local storage unavailable
    }
  }, []);

  const playSound = useCallback((freq: number, type: OscillatorType, dur: number, vol = 0.15) => {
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
    } catch {
      // Audio context failed
    }
  }, [soundEnabled]);

  const triggerEmp = useCallback(() => {
    if (stateRef.current.emp < 100 || !stateRef.current.gameActive) return;
    stateRef.current.emp = 0;
    setEmpCharge(0);
    playSound(180, "sawtooth", 0.6, 0.3);

    const canvas = canvasRef.current;
    const cx = canvas ? canvas.width / 2 : 200;
    const cy = canvas ? canvas.height / 2 : 200;

    packetsRef.current.forEach((p) => {
      for (let i = 0; i < 8; i++) {
        particlesRef.current.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.5) * 6,
          alpha: 1,
          color: "#38bdf8"
        });
      }
    });
    packetsRef.current = [];

    for (let i = 0; i < 30; i++) {
      const ang = (Math.PI * 2 * i) / 30;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * 7,
        vy: Math.sin(ang) * 7,
        alpha: 1,
        color: "#a855f7"
      });
    }
  }, [playSound]);

  const startGame = () => {
    packetsRef.current = [];
    particlesRef.current = [];
    stateRef.current = {
      score: 0,
      integrity: 100,
      emp: 0,
      gameActive: true,
      gameOver: false,
      lastSpawn: Date.now(),
      sweepAngle: 0
    };
    setScore(0);
    setIntegrity(100);
    setEmpCharge(0);
    setGameOver(false);
    setGameActive(true);
    playSound(440, "sine", 0.2);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        triggerEmp();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [triggerEmp]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    angleRef.current = Math.atan2(e.clientY - cy, e.clientX - cx);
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
      const radius = Math.min(cx, cy) - 16;

      ctx.fillStyle = "#050814";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "#0e2a47";
      ctx.lineWidth = 1.5;
      [0.3, 0.6, 0.9, 1.0].forEach((rMult) => {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * rMult, 0, Math.PI * 2);
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();

      stateRef.current.sweepAngle = (stateRef.current.sweepAngle + 0.03) % (Math.PI * 2);
      const sw = stateRef.current.sweepAngle;
      const sweepGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      sweepGrad.addColorStop(0, "rgba(14, 165, 233, 0.15)");
      sweepGrad.addColorStop(1, "rgba(14, 165, 233, 0.0)");
      ctx.fillStyle = sweepGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, sw - 0.35, sw);
      ctx.closePath();
      ctx.fill();

      const aim = angleRef.current;
      const beamLen = radius;
      const bx = cx + Math.cos(aim) * beamLen;
      const by = cy + Math.sin(aim) * beamLen;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, aim - 0.18, aim + 0.18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = stateRef.current.integrity > 35 ? "#0284c7" : "#ef4444";
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();

      if (stateRef.current.gameActive && !stateRef.current.gameOver) {
        const now = Date.now();
        const spawnRate = Math.max(500, 1500 - Math.floor(stateRef.current.score / 20) * 100);
        if (now - stateRef.current.lastSpawn > spawnRate) {
          stateRef.current.lastSpawn = now;
          const spawnAngle = Math.random() * Math.PI * 2;
          const dist = radius + 10;
          const px = cx + Math.cos(spawnAngle) * dist;
          const py = cy + Math.sin(spawnAngle) * dist;
          const speed = 0.8 + Math.random() * 0.9 + Math.min(stateRef.current.score * 0.015, 1.4);
          const toCx = cx - px;
          const toCy = cy - py;
          const norm = Math.hypot(toCx, toCy);

          const randType = Math.random();
          const type: Packet["type"] = randType < 0.65 ? "hostile" : randType < 0.88 ? "handshake" : "golden";

          packetsRef.current.push({
            id: nextIdRef.current++,
            x: px,
            y: py,
            vx: (toCx / norm) * speed,
            vy: (toCy / norm) * speed,
            type,
            radius: type === "golden" ? 9 : 7,
            hp: type === "hostile" ? 2 : 1
          });
        }

        packetsRef.current.forEach((p, idx) => {
          p.x += p.vx;
          p.y += p.vy;

          const pAngle = Math.atan2(p.y - cy, p.x - cx);
          let diff = Math.abs(pAngle - aim);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          const inBeam = diff < 0.22;

          if (inBeam) {
            p.hp -= 0.12;
            if (p.hp <= 0) {
              for (let i = 0; i < 6; i++) {
                particlesRef.current.push({
                  x: p.x,
                  y: p.y,
                  vx: (Math.random() - 0.5) * 4,
                  vy: (Math.random() - 0.5) * 4,
                  alpha: 1,
                  color: p.type === "hostile" ? "#f87171" : p.type === "golden" ? "#facc15" : "#38bdf8"
                });
              }

              if (p.type === "hostile") {
                stateRef.current.score += 10;
                stateRef.current.emp = Math.min(100, stateRef.current.emp + 8);
                playSound(600, "triangle", 0.08, 0.1);
              } else if (p.type === "handshake") {
                stateRef.current.score += 25;
                stateRef.current.emp = Math.min(100, stateRef.current.emp + 20);
                playSound(900, "sine", 0.12, 0.12);
              } else {
                stateRef.current.score += 60;
                stateRef.current.integrity = Math.min(100, stateRef.current.integrity + 15);
                playSound(1200, "sine", 0.2, 0.15);
              }

              setScore(stateRef.current.score);
              setEmpCharge(stateRef.current.emp);
              setIntegrity(stateRef.current.integrity);
              packetsRef.current.splice(idx, 1);
              return;
            }
          }

          if (Math.hypot(p.x - cx, p.y - cy) < 18) {
            packetsRef.current.splice(idx, 1);
            if (p.type === "hostile") {
              stateRef.current.integrity -= 20;
              setIntegrity(Math.max(0, stateRef.current.integrity));
              playSound(120, "sawtooth", 0.25, 0.25);
              if (stateRef.current.integrity <= 0) {
                stateRef.current.gameOver = true;
                stateRef.current.gameActive = false;
                setGameOver(true);
                setGameActive(false);
                playSound(80, "square", 0.5, 0.3);
                setHighScore((prev) => {
                  const next = Math.max(prev, stateRef.current.score);
                  try { localStorage.setItem("beacon_breach_highscore", String(next)); } catch { /* ignore */ }
                  return next;
                });
              }
            }
          }
        });
      }

      packetsRef.current.forEach((p) => {
        ctx.fillStyle = p.type === "hostile" ? "#ef4444" : p.type === "golden" ? "#eab308" : "#06b6d4";
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      particlesRef.current.forEach((part, i) => {
        part.x += part.vx;
        part.y += part.vy;
        part.alpha -= 0.03;
        if (part.alpha <= 0) {
          particlesRef.current.splice(i, 1);
        } else {
          ctx.fillStyle = part.color;
          ctx.globalAlpha = Math.max(0, part.alpha);
          ctx.beginPath();
          ctx.arc(part.x, part.y, 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [playSound]);

  return (
    <div className="flex flex-col items-center justify-center p-3 sm:p-6 bg-slate-950 text-slate-100 min-h-[580px] select-none font-mono">
      <div className="w-full max-w-md bg-slate-900 border border-cyan-800/50 rounded-2xl p-4 shadow-2xl shadow-cyan-950/40">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h1 className="text-lg font-bold tracking-wider text-cyan-400 flex items-center gap-2">
              <span>📡</span> BEACON BREACH
            </h1>
            <span className="text-xs text-slate-400 tracking-tight">Spectrum Deauth Interceptor</span>
          </div>
          <div className="flex gap-2 items-center">
            <button
              onClick={() => setSoundEnabled((prev) => !prev)}
              className="px-2 py-1 text-xs border border-slate-700 rounded hover:bg-slate-800 text-slate-300"
            >
              {soundEnabled ? "🔊 ON" : "🔇 OFF"}
            </button>
            <span className="text-xs text-amber-400 font-semibold">HIGH: {highScore}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3 text-center text-xs">
          <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800">
            <div className="text-slate-400">INTEGRITY</div>
            <div className={`font-bold text-sm ${integrity > 35 ? "text-cyan-400" : "text-red-400 animate-pulse"}`}>
              {integrity}%
            </div>
          </div>
          <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800">
            <div className="text-slate-400">DECRYPTED</div>
            <div className="font-bold text-sm text-green-400">{score}</div>
          </div>
          <div className="bg-slate-950/80 p-2 rounded-lg border border-slate-800">
            <div className="text-slate-400">EMP READY</div>
            <div className={`font-bold text-sm ${empCharge >= 100 ? "text-purple-400 animate-bounce" : "text-slate-400"}`}>
              {empCharge}%
            </div>
          </div>
        </div>

        <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-cyan-900/60 bg-black cursor-crosshair">
          <canvas
            ref={canvasRef}
            width={380}
            height={380}
            onPointerMove={handlePointer}
            onPointerDown={handlePointer}
            className="w-full h-full block touch-none"
          />

          {!gameActive && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <h2 className="text-xl font-bold text-cyan-400 mb-2">
                {gameOver ? "FIREWALL COMPROMISED" : "SPECTRUM DEFENSE READY"}
              </h2>
              <p className="text-xs text-slate-300 mb-4 leading-relaxed max-w-xs">
                Aim your antenna beam to disintegrate red deauth spikes. Capture blue & gold handshake packets to recharge and score.
              </p>
              <button
                onClick={startGame}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-bold rounded-xl transition shadow-lg shadow-cyan-600/30 text-sm tracking-wide"
              >
                {gameOver ? "REBOOT SYSTEM" : "ENGAGE SCANNER"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex gap-2">
          <button
            onClick={triggerEmp}
            disabled={!gameActive || empCharge < 100}
            className={`flex-1 py-2 text-xs font-bold rounded-lg border transition ${empCharge >= 100 && gameActive
              ? "bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-600/40 hover:bg-purple-500 active:scale-95 cursor-pointer"
              : "bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed"}`}
          >
            DEPLOY EMP WAVE [SPACE]
          </button>
        </div>
      </div>
    </div>
  );
}
