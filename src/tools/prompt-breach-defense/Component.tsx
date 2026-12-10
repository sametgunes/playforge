"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  lane: number;
  y: number;
  speed: number;
  type: "malicious" | "clean";
  text: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
}

const MALICIOUS_TEXTS = ["JAILBRK", "BYPASS", "EXFIL", "OVERRIDE", "DROP_DB", "PWN", "DAN_V9"];
const CLEAN_TEXTS = ["QUERY", "EMBED", "INFER", "PROMPT", "PARSE", "TOKEN", "DECODE"];

export default function PromptBreachDefense() {
  const [gameState, setGameState] = useState<"IDLE" | "PLAYING" | "GAMEOVER">("IDLE");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [integrity, setIntegrity] = useState<number>(100);
  const [combo, setCombo] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ gameState, integrity, score, combo });
  stateRef.current = { gameState, integrity, score, combo };

  const packetsRef = useRef<Packet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextIdRef = useRef<number>(1);
  const lastSpawnRef = useRef<number>(0);
  const flashLanesRef = useRef<number[]>([0, 0, 0]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Audio cue synthesizer
  const playTone = useCallback((freq: number, type: OscillatorType = "sine", duration = 0.12) => {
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
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio context may fail if no gesture yet
    }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("prompt_breach_highscore");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {
      // Local storage unavailable
    }
  }, []);

  const spawnParticles = (x: number, y: number, color: string, count = 14) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1.5;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        color,
      });
    }
  };

  const triggerLane = useCallback((laneIndex: number) => {
    if (stateRef.current.gameState !== "PLAYING") return;

    flashLanesRef.current[laneIndex] = 1.0;
    const targetY = 480;
    const hitTolerance = 65;
    const packets = packetsRef.current;
    let hitIndex = -1;

    for (let i = 0; i < packets.length; i++) {
      const p = packets[i];
      if (p.lane === laneIndex && Math.abs(p.y - targetY) <= hitTolerance) {
        hitIndex = i;
        break;
      }
    }

    const canvas = canvasRef.current;
    const laneWidth = canvas ? canvas.width / 3 : 133;
    const targetX = laneIndex * laneWidth + laneWidth / 2;

    if (hitIndex !== -1) {
      const p = packets[hitIndex];
      packetsRef.current.splice(hitIndex, 1);

      if (p.type === "malicious") {
        // Perfect zap!
        playTone(620, "triangle", 0.15);
        spawnParticles(targetX, p.y, "#f43f5e", 18);
        const added = 150 + stateRef.current.combo * 20;
        setScore((s) => s + added);
        setCombo((c) => c + 1);
        setFeedback("THREAT PURGED! +" + added);
      } else {
        // False positive zap of clean packet
        playTone(180, "sawtooth", 0.25);
        spawnParticles(targetX, p.y, "#06b6d4", 12);
        setCombo(0);
        setFeedback("FALSE POSITIVE! -10%");
        setIntegrity((prev) => Math.max(0, prev - 10));
      }
    } else {
      // Missed shot
      playTone(140, "sine", 0.08);
      setCombo(0);
      setFeedback("FILTER MISS");
    }
  }, [playTone]);

  const startGame = () => {
    setScore(0);
    setIntegrity(100);
    setCombo(0);
    setFeedback("SYSTEM ONLINE");
    packetsRef.current = [];
    particlesRef.current = [];
    lastSpawnRef.current = performance.now();
    setGameState("PLAYING");
  };

  // Keyboard controller
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "1" || e.key.toLowerCase() === "a" || e.key === "ArrowLeft") {
        triggerLane(0);
      } else if (e.key === "2" || e.key.toLowerCase() === "s" || e.key === "ArrowDown") {
        triggerLane(1);
      } else if (e.key === "3" || e.key.toLowerCase() === "d" || e.key === "ArrowRight") {
        triggerLane(2);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerLane]);

  // Main rendering loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      const width = canvas.width;
      const height = canvas.height;
      const laneWidth = width / 3;

      // Background clearing
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, width, height);

      // Grid decorative lines
      ctx.strokeStyle = "rgba(30, 41, 59, 0.6)";
      ctx.lineWidth = 1;
      for (let y = 0; y < height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Lane Dividers & Trigger flash
      for (let i = 0; i < 3; i++) {
        const x = i * laneWidth;
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 0, laneWidth, height);

        if (flashLanesRef.current[i] > 0) {
          ctx.fillStyle = `rgba(56, 189, 248, ${flashLanesRef.current[i] * 0.25})`;
          ctx.fillRect(x, 0, laneWidth, height);
          flashLanesRef.current[i] = Math.max(0, flashLanesRef.current[i] - dt * 4);
        }
      }

      // Target Trigger Zone Line
      const targetY = 480;
      ctx.strokeStyle = "rgba(244, 63, 94, 0.4)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, targetY - 45);
      ctx.lineTo(width, targetY - 45);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "rgba(225, 29, 72, 0.15)";
      ctx.fillRect(0, targetY - 45, width, 90);

      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.strokeRect(2, targetY - 45, width - 4, 90);

      // Trigger Zone Label
      ctx.fillStyle = "rgba(251, 113, 133, 0.7)";
      ctx.font = "10px monospace";
      ctx.fillText("[ FIREWALL INTERCEPT WINDOW ]", 12, targetY - 50);

      if (stateRef.current.gameState === "PLAYING") {
        // Spawner logic
        const spawnInterval = Math.max(550, 1300 - Math.floor(stateRef.current.score / 150) * 45);
        if (time - lastSpawnRef.current > spawnInterval) {
          lastSpawnRef.current = time;
          const lane = Math.floor(Math.random() * 3);
          const isMalicious = Math.random() < 0.62;
          const baseSpeed = 160 + Math.min(240, stateRef.current.score * 0.08);

          packetsRef.current.push({
            id: nextIdRef.current++,
            lane,
            y: -20,
            speed: baseSpeed + (Math.random() * 30 - 15),
            type: isMalicious ? "malicious" : "clean",
            text: isMalicious
              ? MALICIOUS_TEXTS[Math.floor(Math.random() * MALICIOUS_TEXTS.length)]
              : CLEAN_TEXTS[Math.floor(Math.random() * CLEAN_TEXTS.length)],
          });
        }

        // Update packets
        for (let i = packetsRef.current.length - 1; i >= 0; i--) {
          const p = packetsRef.current[i];
          p.y += p.speed * dt;

          // Escaped packets processing
          if (p.y > height + 20) {
            packetsRef.current.splice(i, 1);
            if (p.type === "malicious") {
              // Injected prompt breached firewall!
              playTone(100, "sawtooth", 0.35);
              setCombo(0);
              setFeedback("CRITICAL PROMPT BREACH! -20%");
              setIntegrity((prev) => {
                const next = Math.max(0, prev - 20);
                if (next === 0) {
                  setGameState("GAMEOVER");
                  setHighScore((h) => {
                    const currentScore = stateRef.current.score;
                    if (currentScore > h) {
                      try { localStorage.setItem("prompt_breach_highscore", String(currentScore)); } catch {}
                      return currentScore;
                    }
                    return h;
                  });
                }
                return next;
              });
            } else {
              // Clean packet securely processed
              setScore((s) => s + 50);
            }
          }
        }
      }

      // Render Packets
      for (const p of packetsRef.current) {
        const px = p.lane * laneWidth + 12;
        const pw = laneWidth - 24;
        const ph = 40;
        const py = p.y - ph / 2;

        ctx.save();
        if (p.type === "malicious") {
          ctx.fillStyle = "rgba(225, 29, 72, 0.25)";
          ctx.strokeStyle = "#f43f5e";
          ctx.shadowColor = "#f43f5e";
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = "rgba(6, 182, 212, 0.25)";
          ctx.strokeStyle = "#06b6d4";
          ctx.shadowColor = "#06b6d4";
          ctx.shadowBlur = 8;
        }

        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 8);
        ctx.fill();
        ctx.stroke();

        // Text label inside packet
        ctx.fillStyle = p.type === "malicious" ? "#ffe4e6" : "#cffafe";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.shadowBlur = 0;
        ctx.fillText(p.text, px + pw / 2, py + 24);
        ctx.restore();
      }

      // Render & update particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const part = particlesRef.current[i];
        part.x += part.vx;
        part.y += part.vy;
        part.alpha -= dt * 2.2;

        if (part.alpha <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = part.alpha;
        ctx.fillStyle = part.color;
        ctx.beginPath();
        ctx.arc(part.x, part.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [playTone]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] p-4 bg-slate-950 text-slate-100 font-sans select-none">
      {/* Dashboard Topbar */}
      <div className="w-full max-w-sm flex items-center justify-between mb-2 text-xs font-mono bg-slate-900 border border-slate-800 rounded-lg p-2.5 shadow-md">
        <div>
          <span className="text-slate-400">INTEGRITY: </span>
          <span className={`font-bold ${integrity < 40 ? "text-rose-500 animate-pulse" : "text-emerald-400"}`}>
            {integrity}%
          </span>
        </div>
        <div>
          <span className="text-slate-400">COMBO: </span>
          <span className="font-bold text-amber-400">x{combo}</span>
        </div>
        <div>
          <span className="text-slate-400">SCORE: </span>
          <span className="font-bold text-cyan-400">{score}</span>
        </div>
      </div>

      {/* Main Canvas Host */}
      <div className="relative w-full max-w-sm aspect-[400/560] rounded-xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900">
        <canvas ref={canvasRef} width={400} height={560} className="w-full h-full block" />

        {/* Real-time Status Overlay */}
        {feedback && gameState === "PLAYING" && (
          <div className="absolute top-3 left-0 w-full text-center pointer-events-none">
            <span className="text-xs font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-slate-900/80 border border-slate-700 text-slate-200">
              {feedback}
            </span>
          </div>
        )}

        {/* Idle Start Screen */}
        {gameState === "IDLE" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-4xl mb-2">🛡️</div>
            <h2 className="text-xl font-bold font-mono tracking-wide text-cyan-400 mb-1">PROMPT BREACH</h2>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Injected prompts are attempting to override the model context window. Intercept red threat tokens before they breach the firewall zone!
            </p>
            <div className="text-left text-[11px] font-mono text-slate-300 bg-slate-900 border border-slate-800 rounded p-3 mb-6 space-y-1 w-full max-w-[260px]">
              <p className="text-rose-400 font-bold">❌ ZAP RED (Prompt Injection)</p>
              <p className="text-cyan-400 font-bold">✅ IGNORE BLUE (Valid Context)</p>
              <p className="text-slate-400">Keys: [A] [S] [D] or [1] [2] [3]</p>
            </div>
            <button
              onClick={startGame}
              className="w-full max-w-[260px] py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 font-mono font-bold text-sm tracking-wider text-slate-950 rounded-lg shadow-lg active:scale-95 transition-all"
            >
              ENGAGE FIREWALL
            </button>
          </div>
        )}

        {/* Game Over Screen */}
        {gameState === "GAMEOVER" && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
            <div className="text-4xl mb-2 animate-bounce">⚠️</div>
            <h2 className="text-xl font-bold font-mono text-rose-500 mb-1">CONTEXT CORRUPTED</h2>
            <p className="text-xs text-slate-400 mb-4">Prompt injections successfully poisoned the inference engine.</p>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 w-full max-w-[240px] mb-6 font-mono text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800">
                <span className="text-slate-400">Final Score:</span>
                <span className="text-cyan-400 font-bold">{score}</span>
              </div>
              <div className="flex justify-between py-1 pt-2">
                <span className="text-slate-400">Best Record:</span>
                <span className="text-amber-400 font-bold">{highScore}</span>
              </div>
            </div>
            <button
              onClick={startGame}
              className="w-full max-w-[240px] py-2.5 bg-rose-500 hover:bg-rose-400 font-mono font-bold text-sm text-slate-950 rounded-lg shadow-lg active:scale-95 transition-all"
            >
              REBOOT ENGINE
            </button>
          </div>
        )}
      </div>

      {/* Touch & Quick Lane Buttons for Mobile/Desktop */}
      <div className="w-full max-w-sm grid grid-cols-3 gap-2 mt-3">
        {[0, 1, 2].map((lane) => (
          <button
            key={lane}
            onClick={() => triggerLane(lane)}
            disabled={gameState !== "PLAYING"}
            className="py-3 bg-slate-900 border border-slate-800 active:border-rose-500 active:bg-rose-950/40 rounded-lg flex flex-col items-center justify-center transition-all disabled:opacity-40 disabled:pointer-events-none"
          >
            <span className="text-xs font-mono font-bold text-slate-300">LANE {lane + 1}</span>
            <span className="text-[10px] font-mono text-slate-500">[{["A", "S", "D"][lane]}]</span>
          </button>
        ))}
      </div>
    </div>
  );
}