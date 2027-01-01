"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  lane: number;
  y: number;
  isRogue: boolean;
  size: number;
  speed: number;
  intercepted: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export default function ToywireTrojanIntercept() {
  const [gameState, setGameState] = useState<"idle" | "running" | "over">("idle");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [compromise, setCompromise] = useState<number>(0);
  const [combo, setCombo] = useState<number>(1);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stateRef = useRef({ gameState, score, combo, compromise });
  const packetsRef = useRef<Packet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const triggerFlashRef = useRef<number[]>([0, 0, 0, 0]);
  const nextSpawnRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = { gameState, score, combo, compromise };
  }, [gameState, score, combo, compromise]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("toywire_hi_score");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {}
  }, []);

  const playBeep = useCallback((freq: number, type: OscillatorType, dur: number) => {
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
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }, [soundEnabled]);

  const triggerLane = useCallback((laneIndex: number) => {
    if (stateRef.current.gameState !== "running") return;
    triggerFlashRef.current[laneIndex] = 12;
    const targetY = 380;
    const hitWindow = 55;
    let matchedIndex = -1;

    for (let i = 0; i < packetsRef.current.length; i++) {
      const p = packetsRef.current[i];
      if (p.lane === laneIndex && !p.intercepted && Math.abs(p.y - targetY) < hitWindow) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex >= 0) {
      const p = packetsRef.current[matchedIndex];
      p.intercepted = true;
      if (p.isRogue) {
        playBeep(520, "triangle", 0.12);
        setScore((s) => s + 25 * stateRef.current.combo);
        setCombo((c) => Math.min(c + 1, 8));
        for (let k = 0; k < 12; k++) {
          particlesRef.current.push({
            x: laneIndex * 75 + 37.5,
            y: p.y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 20,
            color: "#f43f5e"
          });
        }
      } else {
        playBeep(160, "sawtooth", 0.25);
        setCombo(1);
        setCompromise((comp) => Math.min(100, comp + 12));
        for (let k = 0; k < 8; k++) {
          particlesRef.current.push({
            x: laneIndex * 75 + 37.5,
            y: p.y,
            vx: (Math.random() - 0.5) * 3,
            vy: (Math.random() - 0.5) * 3,
            life: 15,
            color: "#38bdf8"
          });
        }
      }
    } else {
      playBeep(120, "sine", 0.08);
      setCombo(1);
    }
  }, [playBeep]);

  const startGame = () => {
    packetsRef.current = [];
    particlesRef.current = [];
    setScore(0);
    setCompromise(0);
    setCombo(1);
    setGameState("running");
    nextSpawnRef.current = 30;
    playBeep(440, "sine", 0.2);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === "a" || key === "1") triggerLane(0);
      else if (key === "s" || key === "2") triggerLane(1);
      else if (key === "d" || key === "3") triggerLane(2);
      else if (key === "f" || key === "4") triggerLane(3);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [triggerLane]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let packetCounter = 0;

    const render = () => {
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, 300, 460);

      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(i * 75, 0);
        ctx.lineTo(i * 75, 460);
        ctx.stroke();

        if (triggerFlashRef.current[i] > 0) {
          ctx.fillStyle = `rgba(56, 189, 248, ${triggerFlashRef.current[i] / 24})`;
          ctx.fillRect(i * 75, 0, 75, 460);
          triggerFlashRef.current[i]--;
        }
      }

      const targetY = 380;
      ctx.fillStyle = "rgba(244, 63, 94, 0.12)";
      ctx.fillRect(0, targetY - 25, 300, 50);
      ctx.strokeStyle = "#f43f5e";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, targetY);
      ctx.lineTo(300, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (stateRef.current.gameState === "running") {
        nextSpawnRef.current--;
        if (nextSpawnRef.current <= 0) {
          const lane = Math.floor(Math.random() * 4);
          const isRogue = Math.random() < 0.62;
          const spd = 2.4 + Math.min(stateRef.current.score / 250, 3.2);
          packetsRef.current.push({
            id: packetCounter++,
            lane,
            y: -20,
            isRogue,
            size: 26,
            speed: spd,
            intercepted: false
          });
          nextSpawnRef.current = Math.max(18, 48 - Math.floor(stateRef.current.score / 60));
        }

        for (let i = packetsRef.current.length - 1; i >= 0; i--) {
          const p = packetsRef.current[i];
          p.y += p.speed;

          if (!p.intercepted) {
            ctx.fillStyle = p.isRogue ? "#f43f5e" : "#38bdf8";
            ctx.shadowColor = p.isRogue ? "#f43f5e" : "#38bdf8";
            ctx.shadowBlur = 8;
            const px = p.lane * 75 + 37.5;
            ctx.beginPath();
            ctx.arc(px, p.y, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.fillStyle = "#ffffff";
            ctx.font = "9px monospace";
            ctx.textAlign = "center";
            ctx.fillText(p.isRogue ? "SMS" : "SYNC", px, p.y + 3);
          }

          if (p.y > 450) {
            if (p.isRogue && !p.intercepted) {
              playBeep(90, "sawtooth", 0.15);
              setCompromise((comp) => {
                const next = comp + 18;
                if (next >= 100) {
                  setGameState("over");
                  setHighScore((h) => {
                    const sc = stateRef.current.score;
                    const nh = Math.max(h, sc);
                    try { localStorage.setItem("toywire_hi_score", nh.toString()); } catch {}
                    return nh;
                  });
                }
                return Math.min(100, next);
              });
            }
            packetsRef.current.splice(i, 1);
          }
        }
      }

      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const pt = particlesRef.current[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life--;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 3, 3);
        if (pt.life <= 0) particlesRef.current.splice(i, 1);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [playBeep]);

  const lanes = ["433M [A]", "868M [S]", "915M [D]", "2.4G [F]"];

  return (
    <div className="flex flex-col items-center justify-center min-h-[580px] p-4 bg-slate-950 text-slate-100 font-sans">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col items-center">
        <div className="w-full flex justify-between items-center mb-3 text-xs tracking-wider">
          <span className="font-bold text-rose-400 uppercase flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            Toywire Firewall
          </span>
          <button
            onClick={() => setSoundEnabled((v) => !v)}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px]"
          >
            Audio: {soundEnabled ? "ON" : "OFF"}
          </button>
        </div>

        <div className="w-full grid grid-cols-3 gap-2 mb-2 text-center text-xs">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
            <div className="text-slate-500 text-[10px]">SCORE</div>
            <div className="font-bold text-cyan-400 text-base">{score}</div>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
            <div className="text-slate-500 text-[10px]">COMBO</div>
            <div className="font-bold text-amber-400 text-base">{combo}x</div>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
            <div className="text-slate-500 text-[10px]">HIGH SCORE</div>
            <div className="font-bold text-emerald-400 text-base">{highScore}</div>
          </div>
        </div>

        <div className="w-full mb-3">
          <div className="flex justify-between text-[11px] mb-1 font-semibold">
            <span className="text-slate-400">EXFIL BREACH</span>
            <span className={compromise > 70 ? "text-rose-400 font-bold animate-pulse" : "text-slate-300"}>
              {compromise}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full transition-all duration-150 rounded-full"
              style={{
                width: `${compromise}%`,
                backgroundColor: compromise > 75 ? "#f43f5e" : compromise > 40 ? "#fbbf24" : "#10b981"
              }}
            />
          </div>
        </div>

        <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner">
          <canvas ref={canvasRef} width={300} height={460} className="block" />

          {gameState !== "running" && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <h2 className="text-xl font-black text-rose-400 tracking-wide mb-1">
                {gameState === "over" ? "DATA BREACH DETECTED" : "ROBOT TOY SNIFFER"}
              </h2>
              <p className="text-xs text-slate-300 mb-4 max-w-[220px]">
                {gameState === "over"
                  ? `Covert SMS leak exceeded limits! Final Score: ${score}`
                  : "Zap red SMS Trojan packets before the bottom line. Let cyan SYNC telemetry pass!"}
              </p>
              <button
                onClick={startGame}
                className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-rose-600/30 transition-all active:scale-95"
              >
                {gameState === "over" ? "Retry Inspection" : "Engage Sniffer"}
              </button>
            </div>
          )}
        </div>

        <div className="w-full grid grid-cols-4 gap-1.5 mt-3">
          {lanes.map((label, idx) => (
            <button
              key={label}
              onClick={() => triggerLane(idx)}
              className="py-3 bg-slate-800 hover:bg-slate-700 active:bg-rose-600/40 text-slate-300 text-[10px] font-mono rounded-lg border border-slate-700 transition active:scale-95 select-none touch-manipulation"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}