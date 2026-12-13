"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Hotspot {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  temp: number; // 15 to 100
  maxRadius: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export default function CryoPulseGame() {
  const [gameState, setGameState] = useState<"IDLE" | "PLAYING" | "GAMEOVER">("IDLE");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [coreTemp, setCoreTemp] = useState<number>(45.0);
  const [novaCharge, setNovaCharge] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const probePos = useRef<{ x: number; y: number }>({ x: 300, y: 250 });
  const isInteracting = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stateRef = useRef({
    gameState: "IDLE",
    score: 0,
    coreTemp: 45.0,
    novaCharge: 0,
    lastSpawn: 0,
    spawnInterval: 1200,
    frozenCount: 0
  });

  const hotspotsRef = useRef<Hotspot[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number>(0);

  // Load high score
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cryo_pulse_high");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {} // ignore localstorage errors
  }, []);

  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) audioCtxRef.current = new AudioContextClass();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  }, []);

  const playTone = useCallback((freq: number, type: OscillatorType, dur: number, vol = 0.15) => {
    if (!soundEnabled || !audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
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

  const triggerNova = useCallback(() => {
    if (stateRef.current.novaCharge < 100 || stateRef.current.gameState !== "PLAYING") return;
    stateRef.current.novaCharge = 0;
    setNovaCharge(0);
    playTone(320, "sine", 0.6, 0.3);

    // Cool down everything drastically
    stateRef.current.coreTemp = Math.max(25, stateRef.current.coreTemp - 20);
    setCoreTemp(stateRef.current.coreTemp);

    const canvas = canvasRef.current;
    const width = canvas ? canvas.width : 600;
    const height = canvas ? canvas.height : 500;

    hotspotsRef.current.forEach((h) => {
      h.temp = 10;
      for (let i = 0; i < 8; i++) {
        particlesRef.current.push({
          x: h.x,
          y: h.y,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.5) * 6,
          life: 1,
          maxLife: 35,
          color: "#38bdf8",
          size: Math.random() * 4 + 2
        });
      }
    });

    // Screen burst particles
    for (let i = 0; i < 40; i++) {
      particlesRef.current.push({
        x: width / 2,
        y: height / 2,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        life: 1,
        maxLife: 45,
        color: "#67e8f9",
        size: Math.random() * 5 + 2
      });
    }
  }, [playTone]);

  const startGame = () => {
    initAudio();
    stateRef.current = {
      gameState: "PLAYING",
      score: 0,
      coreTemp: 40.0,
      novaCharge: 20,
      lastSpawn: performance.now(),
      spawnInterval: 1300,
      frozenCount: 0
    };
    hotspotsRef.current = [];
    particlesRef.current = [];
    setScore(0);
    setCoreTemp(40.0);
    setNovaCharge(20);
    setGameState("PLAYING");
    playTone(440, "triangle", 0.2, 0.2);
  };

  // Input event handlers
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    probePos.current = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
    isInteracting.current = true;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        triggerNova();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerNova]);

  // Game Loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");

      if (canvas && ctx) {
        // Resize handling check
        if (canvas.width !== 600 || canvas.height !== 500) {
          canvas.width = 600;
          canvas.height = 500;
        }

        // Render background
        ctx.fillStyle = "#090d16";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Substrate Grid pattern
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1;
        const gridSize = 30;
        for (let x = 0; x < canvas.width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, canvas.height);
          ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }

        if (stateRef.current.gameState === "PLAYING") {
          // Spawning logic
          if (time - stateRef.current.lastSpawn > stateRef.current.spawnInterval) {
            stateRef.current.lastSpawn = time;
            stateRef.current.spawnInterval = Math.max(450, 1300 - stateRef.current.score * 0.4);

            const pad = 40;
            hotspotsRef.current.push({
              id: Math.random(),
              x: pad + Math.random() * (canvas.width - pad * 2),
              y: pad + Math.random() * (canvas.height - pad * 2),
              vx: (Math.random() - 0.5) * 35,
              vy: (Math.random() - 0.5) * 35,
              radius: 12,
              maxRadius: 26 + Math.random() * 12,
              temp: 60 + Math.random() * 20
            });
          }

          // Passive base chip heating
          stateRef.current.coreTemp += dt * 1.5;

          const probeAuraRadius = 48;
          const probe = probePos.current;

          // Update hotspots
          for (let i = hotspotsRef.current.length - 1; i >= 0; i--) {
            const h = hotspotsRef.current[i];
            h.x += h.vx * dt;
            h.y += h.vy * dt;

            // Bounce off boundaries
            if (h.x < h.radius) { h.x = h.radius; h.vx *= -1; }
            if (h.x > canvas.width - h.radius) { h.x = canvas.width - h.radius; h.vx *= -1; }
            if (h.y < h.radius) { h.y = h.radius; h.vy *= -1; }
            if (h.y > canvas.height - h.radius) { h.y = canvas.height - h.radius; h.vy *= -1; }

            // Distance to cryo-probe
            const dx = h.x - probe.x;
            const dy = h.y - probe.y;
            const dist = Math.hypot(dx, dy);

            if (dist < probeAuraRadius + h.radius) {
              // Cooling active
              const coolRate = 60 * dt;
              h.temp -= coolRate;

              // Add vapor steam particles
              if (Math.random() < 0.6) {
                particlesRef.current.push({
                  x: h.x + (Math.random() - 0.5) * h.radius,
                  y: h.y + (Math.random() - 0.5) * h.radius,
                  vx: (Math.random() - 0.5) * 20,
                  vy: -Math.random() * 30 - 15,
                  life: 1,
                  maxLife: 20,
                  color: "#e0f2fe",
                  size: Math.random() * 3 + 1
                });
              }

              // Gain charge & decrease core temp slightly
              stateRef.current.novaCharge = Math.min(100, stateRef.current.novaCharge + dt * 14);
              stateRef.current.coreTemp = Math.max(20, stateRef.current.coreTemp - dt * 2.2);
            } else {
              // Natural overheating expansion
              h.temp += dt * 6.5;
            }

            // Check frozen condition
            if (h.temp <= 15) {
              stateRef.current.score += 25;
              stateRef.current.frozenCount++;
              playTone(660 + (stateRef.current.frozenCount % 5) * 90, "sine", 0.1, 0.15);

              // Frozen burst particles
              for (let p = 0; p < 12; p++) {
                particlesRef.current.push({
                  x: h.x,
                  y: h.y,
                  vx: (Math.random() - 0.5) * 90,
                  vy: (Math.random() - 0.5) * 90,
                  life: 1,
                  maxLife: 25,
                  color: "#38bdf8",
                  size: Math.random() * 3 + 1.5
                });
              }
              hotspotsRef.current.splice(i, 1);
              continue;
            }

            // Check explosion condition
            if (h.temp >= 100) {
              stateRef.current.coreTemp += 9.5;
              playTone(130, "sawtooth", 0.35, 0.3);

              // Fire burst
              for (let p = 0; p < 18; p++) {
                particlesRef.current.push({
                  x: h.x,
                  y: h.y,
                  vx: (Math.random() - 0.5) * 110,
                  vy: (Math.random() - 0.5) * 110,
                  life: 1,
                  maxLife: 30,
                  color: "#f97316",
                  size: Math.random() * 4 + 2
                });
              }
              hotspotsRef.current.splice(i, 1);
              continue;
            }

            // Render Hotspot
            const heatRatio = (h.temp - 15) / 85;
            const glowColor = heatRatio > 0.65 ? "#ef4444" : heatRatio > 0.35 ? "#f97316" : "#38bdf8";
            const fillAlpha = Math.max(0.2, heatRatio);

            ctx.save();
            ctx.shadowBlur = 12;
            ctx.shadowColor = glowColor;
            ctx.fillStyle = glowColor;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius * (0.8 + heatRatio * 0.4), 0, Math.PI * 2);
            ctx.fill();

            // Core interior indicator
            ctx.fillStyle = `rgba(255, 255, 255, ${fillAlpha})`;
            ctx.beginPath();
            ctx.arc(h.x, h.y, h.radius * 0.45, 0, Math.PI * 2);
            ctx.fill();

            // Temp label
            ctx.fillStyle = "#f8fafc";
            ctx.font = "10px monospace";
            ctx.textAlign = "center";
            ctx.fillText(`${Math.round(h.temp)}°C`, h.x, h.y - h.radius - 5);
            ctx.restore();
          }

          // Check game over
          if (stateRef.current.coreTemp >= 100.0) {
            stateRef.current.coreTemp = 100.0;
            stateRef.current.gameState = "GAMEOVER";
            setGameState("GAMEOVER");
            playTone(80, "square", 0.7, 0.35);
            try {
              if (stateRef.current.score > highScore) {
                localStorage.setItem("cryo_pulse_high", stateRef.current.score.toString());
                setHighScore(stateRef.current.score);
              }
            } catch {}
          }

          // Sync React displays periodically
          setScore(stateRef.current.score);
          setCoreTemp(parseFloat(stateRef.current.coreTemp.toFixed(1)));
          setNovaCharge(Math.round(stateRef.current.novaCharge));
        }

        // Render Particles
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life++;
          const alpha = 1 - p.life / p.maxLife;

          if (p.life >= p.maxLife) {
            particlesRef.current.splice(i, 1);
            continue;
          }

          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }

        // Render Probe Cursor
        if (stateRef.current.gameState === "PLAYING") {
          const p = probePos.current;
          ctx.save();
          // Radiative frost circle
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 48, 0, Math.PI * 2);
          ctx.stroke();

          // Cyan core pin
          ctx.setLineDash([]);
          ctx.fillStyle = "#0284c7";
          ctx.shadowBlur = 15;
          ctx.shadowColor = "#38bdf8";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [highScore, playTone]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[600px] w-full max-w-2xl mx-auto p-4 select-none font-sans text-slate-100">
      {/* Top Status Bar */}
      <div className="w-full flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-t-xl px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-xs uppercase tracking-wider text-slate-400 block">Core Temp</span>
            <span className={`text-lg font-mono font-bold ${coreTemp > 80 ? "text-red-400 animate-pulse" : coreTemp > 60 ? "text-amber-400" : "text-cyan-400"}`}>
              {coreTemp.toFixed(1)}°C
            </span>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div>
            <span className="text-xs uppercase tracking-wider text-slate-400 block">Score</span>
            <span className="text-lg font-mono font-bold text-white">{score}</span>
          </div>
          <div className="hidden sm:block">
            <span className="text-xs uppercase tracking-wider text-slate-400 block">Record</span>
            <span className="text-xs font-mono text-slate-300">{highScore}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              initAudio();
              setSoundEnabled(!soundEnabled);
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors"
            title="Toggle Sound"
          >
            {soundEnabled ? "🔊 Audio" : "🔇 Muted"}
          </button>
          <button
            onClick={triggerNova}
            disabled={novaCharge < 100 || gameState !== "PLAYING"}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all uppercase tracking-wide ${
              novaCharge >= 100 && gameState === "PLAYING"
                ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/50 cursor-pointer animate-bounce"
                : "bg-slate-800 text-slate-500 cursor-not-allowed"
            }`}
          >
            ❄️ Nova {novaCharge}%
          </button>
        </div>
      </div>

      {/* Game Canvas Container */}
      <div className="relative w-full aspect-[6/5] bg-slate-950 border-x border-b border-slate-800 rounded-b-xl overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={600}
          height={500}
          onPointerMove={handlePointerMove}
          className="w-full h-full cursor-crosshair touch-none"
        />

        {/* Thermal Bar Warning Strip */}
        <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-950">
          <div
            className={`h-full transition-all duration-150 ${
              coreTemp > 80 ? "bg-red-500" : coreTemp > 60 ? "bg-amber-500" : "bg-cyan-500"
            }`}
            style={{ width: `${Math.min(100, (coreTemp / 100) * 100)}%` }}
          />
        </div>

        {/* Overlay States */}
        {gameState === "IDLE" && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 mb-3 rounded-2xl bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-3xl shadow-inner shadow-cyan-500/20">
              ❄️
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
              CRYO-PULSE
            </h1>
            <p className="text-sm text-slate-300 max-w-sm mb-6">
              Extreme AI processing is melting the substrate. Hover your radiative cooling probe over hotspots to quench heat before core temp hits 100°C.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm tracking-wide shadow-lg shadow-cyan-500/30 active:scale-95 transition-all"
            >
              INITIATE COOLANT LOOP
            </button>
          </div>
        )}

        {gameState === "GAMEOVER" && (
          <div className="absolute inset-0 bg-red-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
            <span className="text-red-400 text-xs font-mono font-bold tracking-widest uppercase mb-1">
              CRITICAL THERMAL RUNAWAY
            </span>
            <h2 className="text-3xl font-black text-white mb-2">CORE MELTDOWN</h2>
            <p className="text-slate-300 text-sm mb-4">
              Final Score: <span className="text-cyan-400 font-mono font-bold">{score}</span> | Record: <span className="font-mono font-bold text-white">{highScore}</span>
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-bold text-sm tracking-wide shadow-lg shadow-cyan-500/30 active:scale-95 transition-all"
            >
              REBOOT COOLING SYSTEM
            </button>
          </div>
        )}
      </div>

      {/* Controls Footnote */}
      <div className="w-full flex items-center justify-between text-xs text-slate-400 px-2 pt-3">
        <span>🖱️ Hover probe over red/orange hot zones</span>
        <span className="hidden sm:inline">⌨️ [Spacebar] = Flash Freeze Nova</span>
      </div>
    </div>
  );
}