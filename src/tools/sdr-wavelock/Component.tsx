"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  x: number;
  freq: number;
  amp: number;
  speed: number;
  width: number;
  type: "normal" | "priority" | "jammer";
  decoded: boolean;
  progress: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  char?: string;
}

export default function SDRWaveLock() {
  const [gameState, setGameState] = useState<"idle" | "running" | "gameover">("idle");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [snr, setSnr] = useState<number>(100);
  const [combo, setCombo] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [fidelity, setFidelity] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playerFreqRef = useRef<number>(3.0);
  const playerAmpRef = useRef<number>(45.0);
  const packetsRef = useRef<Packet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextPacketTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sdr_wavelock_hi");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {
      // LocalStorage unavailable
    }
  }, []);

  const playTone = useCallback((freq: number, type: "sine" | "square" | "sawtooth", duration: number) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);
      gain.gain.setValueAtTime(0.12, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtxRef.current.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + duration);
    } catch {
      // Audio context suppressed
    }
  }, [soundEnabled]);

  const spawnPacket = (canvasWidth: number) => {
    const types: ("normal" | "priority" | "jammer")[] = ["normal", "normal", "normal", "priority", "jammer"];
    const type = types[Math.floor(Math.random() * types.length)];
    packetsRef.current.push({
      id: Date.now() + Math.random(),
      x: canvasWidth + 80,
      freq: Number((1.5 + Math.random() * 4.5).toFixed(1)),
      amp: Math.floor(25 + Math.random() * 50),
      speed: 1.4 + Math.random() * 1.2,
      width: 140,
      type,
      decoded: false,
      progress: 0,
    });
  };

  const startGame = () => {
    setGameState("running");
    setScore(0);
    setSnr(100);
    setCombo(0);
    setFidelity(0);
    packetsRef.current = [];
    particlesRef.current = [];
    nextPacketTimeRef.current = Date.now() + 600;
    playerFreqRef.current = 3.0;
    playerAmpRef.current = 45.0;
  };

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    playerFreqRef.current = Number((1.2 + x * 5.0).toFixed(2));
    playerAmpRef.current = Math.round(15 + (1 - y) * 65);
  };

  useEffect(() => {
    if (gameState !== "running") return;

    let lastTime = performance.now();

    const updateGame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      if (now > nextPacketTimeRef.current) {
        spawnPacket(width);
        nextPacketTimeRef.current = now + Math.max(1400, 2800 - Math.min(score * 20, 1200));
      }

      ctx.fillStyle = "#050c14";
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "#0e2a38";
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const gateX = width * 0.45;
      const gateW = width * 0.22;
      ctx.fillStyle = "rgba(6, 182, 212, 0.07)";
      ctx.fillRect(gateX, 0, gateW, height);
      ctx.strokeStyle = "rgba(6, 182, 212, 0.4)";
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(gateX, 0, gateW, height);
      ctx.setLineDash([]);

      let maxFidelityInGate = 0;

      packetsRef.current.forEach((pkt) => {
        pkt.x -= pkt.speed * 60 * dt;

        const isInsideGate = pkt.x > gateX - pkt.width * 0.5 && pkt.x < gateX + gateW;

        if (isInsideGate && !pkt.decoded) {
          const freqDiff = Math.abs(playerFreqRef.current - pkt.freq);
          const ampDiff = Math.abs(playerAmpRef.current - pkt.amp);
          const match = Math.max(0, 100 - (freqDiff * 32 + ampDiff * 1.1));

          if (match > maxFidelityInGate) maxFidelityInGate = match;

          if (match >= 78) {
            pkt.progress += dt * 3.5;
            if (pkt.progress >= 1.0) {
              pkt.decoded = true;
              if (pkt.type === "jammer") {
                playTone(180, "sawtooth", 0.35);
                setSnr((prev) => Math.max(0, prev - 30));
                setCombo(0);
              } else {
                const pts = (pkt.type === "priority" ? 250 : 100) * (1 + combo * 0.2);
                setScore((s) => {
                  const newScore = Math.floor(s + pts);
                  setHighScore((h) => {
                    const high = Math.max(h, newScore);
                    try { localStorage.setItem("sdr_wavelock_hi", high.toString()); } catch {}
                    return high;
                  });
                  return newScore;
                });
                setCombo((c) => c + 1);
                if (pkt.type === "priority") setSnr((prev) => Math.min(100, prev + 15));
                playTone(440 + Math.min(combo * 40, 400), "sine", 0.15);
              }

              for (let i = 0; i < 16; i++) {
                particlesRef.current.push({
                  x: pkt.x,
                  y: centerY,
                  vx: (Math.random() - 0.5) * 160,
                  vy: (Math.random() - 0.5) * 120,
                  alpha: 1,
                  color: pkt.type === "jammer" ? "#ef4444" : pkt.type === "priority" ? "#22c55e" : "#38bdf8",
                  char: ["0", "1", "A", "F", "$"][Math.floor(Math.random() * 5)],
                });
              }
            }
          } else {
            pkt.progress = Math.max(0, pkt.progress - dt * 2);
          }
        }

        if (!pkt.decoded) {
          ctx.beginPath();
          ctx.lineWidth = pkt.type === "jammer" ? 2.5 : 2;
          ctx.strokeStyle = pkt.type === "jammer" ? "#ef4444" : pkt.type === "priority" ? "#4ade80" : "#38bdf8";
          for (let px = -pkt.width / 2; px <= pkt.width / 2; px += 2) {
            const waveY = centerY + Math.sin((px / pkt.width) * Math.PI * pkt.freq * 2) * pkt.amp;
            if (px === -pkt.width / 2) ctx.moveTo(pkt.x + px, waveY);
            else ctx.lineTo(pkt.x + px, waveY);
          }
          ctx.stroke();

          if (pkt.progress > 0) {
            ctx.fillStyle = pkt.type === "jammer" ? "#ef4444" : "#22d3ee";
            ctx.fillRect(pkt.x - 20, centerY - pkt.amp - 16, 40 * pkt.progress, 5);
          }
        }
      });

      setFidelity(Math.round(maxFidelityInGate));

      const escaped = packetsRef.current.filter((p) => p.x + p.width / 2 < 0);
      if (escaped.length > 0) {
        escaped.forEach((p) => {
          if (!p.decoded && p.type !== "jammer") {
            setSnr((prev) => Math.max(0, prev - 18));
            setCombo(0);
            playTone(150, "square", 0.2);
          }
        });
      }
      packetsRef.current = packetsRef.current.filter((p) => p.x + p.width / 2 >= 0 && (!p.decoded || p.progress > 0));

      ctx.beginPath();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fb923c";
      ctx.shadowColor = "#fb923c";
      ctx.shadowBlur = 8;
      for (let x = 0; x < width; x += 3) {
        const y = centerY + Math.sin((x / width) * Math.PI * playerFreqRef.current * 4) * playerAmpRef.current;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      particlesRef.current.forEach((part) => {
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        part.alpha -= dt * 1.4;
        if (part.alpha > 0) {
          ctx.fillStyle = part.color;
          ctx.globalAlpha = Math.max(0, part.alpha);
          ctx.font = "12px monospace";
          ctx.fillText(part.char || "*", part.x, part.y);
          ctx.globalAlpha = 1.0;
        }
      });
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0);

      setSnr((currSnr) => {
        if (currSnr <= 0) {
          setGameState("gameover");
          playTone(110, "sawtooth", 0.6);
          return 0;
        }
        return currSnr;
      });

      animFrameRef.current = requestAnimationFrame(updateGame);
    };

    animFrameRef.current = requestAnimationFrame(updateGame);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [gameState, score, combo, playTone]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[560px] w-full max-w-3xl mx-auto p-4 bg-slate-950 text-slate-100 font-mono select-none">
      <div className="w-full flex items-center justify-between border-b border-cyan-900/60 pb-3 mb-3 text-xs md:text-sm">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
          <h1 className="font-bold tracking-wider text-cyan-400 text-base md:text-lg">SDR // WAVELOCK</h1>
        </div>
        <div className="flex gap-4">
          <span className="text-slate-400">SNR BUFFER: <b className={`${snr < 30 ? "text-red-400" : "text-emerald-400"}`}>{snr}%</b></span>
          <span className="text-slate-400">SCORE: <b className="text-amber-400">{score}</b></span>
          <span className="text-slate-400">HI: <b className="text-cyan-300">{highScore}</b></span>
        </div>
      </div>

      <div className="relative w-full aspect-[16/9] max-h-[380px] bg-slate-900 rounded-lg overflow-hidden border border-cyan-800/80 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
        <canvas
          ref={canvasRef}
          width={640}
          height={360}
          className="w-full h-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            isDraggingRef.current = true;
            handlePointer(e);
          }}
          onPointerMove={(e) => {
            if (isDraggingRef.current) handlePointer(e);
          }}
          onPointerUp={() => { isDraggingRef.current = false; }}
          onPointerCancel={() => { isDraggingRef.current = false; }}
        />

        {gameState === "running" && (
          <div className="absolute top-2 left-3 pointer-events-none flex flex-col gap-1 text-[11px] bg-slate-950/80 p-2 rounded border border-cyan-950">
            <div className="text-amber-300">TUNER FREQ: {playerFreqRef.current.toFixed(1)} GHz</div>
            <div className="text-amber-300">TUNER AMP: {playerAmpRef.current} mV</div>
            <div className="text-cyan-300">CARRIER LOCK: {fidelity}%</div>
            {combo > 1 && <div className="text-emerald-400 font-bold">COMBO: x{combo}</div>}
          </div>
        )}

        {gameState === "idle" && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-3xl mb-2">📻</div>
            <h2 className="text-xl font-bold text-cyan-400 mb-2">ANTENNA ARRAY ONLINE</h2>
            <p className="text-xs text-slate-300 max-w-md mb-6 leading-relaxed">
              Incoming radio bursts drift leftward. Drag mouse or touch on the screen to match carrier frequency (X-axis) and amplitude (Y-axis) in the capture zone.
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold tracking-wider text-sm transition-transform active:scale-95 shadow-lg shadow-cyan-500/25"
            >
              INITIALIZE INTERCEPT
            </button>
          </div>
        )}

        {gameState === "gameover" && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
            <div className="text-red-400 text-sm font-semibold tracking-widest mb-1">SIGNAL CORRUPTED</div>
            <h2 className="text-2xl font-bold text-slate-100 mb-2">CARRIER DESYNC</h2>
            <div className="text-xs text-slate-400 mb-5">
              FINAL DECODED SCORE: <span className="text-cyan-400 font-bold text-sm">{score}</span>
            </div>
            <button
              onClick={startGame}
              className="px-6 py-2.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold tracking-wider text-sm transition-transform active:scale-95 shadow-lg shadow-amber-500/20"
            >
              RE-ESTABLISH LINK
            </button>
          </div>
        )}
      </div>

      <div className="w-full mt-3 flex items-center justify-between text-xs text-slate-400 px-1">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Normal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> SNR Boost
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Jammer (Avoid!)
          </span>
        </div>
        <button
          onClick={() => setSoundEnabled((prev) => !prev)}
          className="text-cyan-400 hover:text-cyan-300 underline underline-offset-4"
        >
          AUDIO: {soundEnabled ? "ON" : "MUTED"}
        </button>
      </div>
    </div>
  );
}