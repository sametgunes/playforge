"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Packet {
  id: number;
  vmId: number;
  x: number;
  speed: number;
  isMalware: boolean;
  size: number;
}

interface VMSnapshot {
  packets: { x: number; speed: number; isMalware: boolean }[];
  timestamp: number;
}

interface VMState {
  id: number;
  name: string;
  status: "ACTIVE" | "REBOOTING";
  rebootTimer: number;
  snapshot: VMSnapshot | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

export default function HypervisorVMTriage() {
  const [gameState, setGameState] = useState<"IDLE" | "RUNNING" | "GAMEOVER">("IDLE");
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [integrity, setIntegrity] = useState<number>(100);
  const [selectedVm, setSelectedVm] = useState<number>(0);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [alertText, setAlertText] = useState<string>("SYSTEM NOMINAL");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const vmsRef = useRef<VMState[]>([
    { id: 0, name: "VM-01 (ALPINE)", status: "ACTIVE", rebootTimer: 0, snapshot: null },
    { id: 1, name: "VM-02 (DEBIAN)", status: "ACTIVE", rebootTimer: 0, snapshot: null },
    { id: 2, name: "VM-03 (ARCH)", status: "ACTIVE", rebootTimer: 0, snapshot: null },
    { id: 3, name: "VM-04 (DARWIN)", status: "ACTIVE", rebootTimer: 0, snapshot: null },
  ]);

  const packetsRef = useRef<Packet[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const nextPacketId = useRef<number>(1);
  const frameRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const gameTimeRef = useRef<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hv_triage_highscore");
      if (saved) setHighScore(parseInt(saved, 10) || 0);
    } catch {}
  }, []);

  const playBeep = useCallback((freq: number, type: OscillatorType, dur: number) => {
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
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {}
  }, []);

  const triggerSnapshot = useCallback((vmIdx: number) => {
    const target = vmsRef.current[vmIdx];
    if (!target || target.status !== "ACTIVE") return;
    const vmPackets = packetsRef.current
      .filter((p) => p.vmId === vmIdx)
      .map((p) => ({ x: p.x, speed: p.speed, isMalware: p.isMalware }));
    target.snapshot = { packets: vmPackets, timestamp: Date.now() };
    setAlertText(`${target.name}: SNAPSHOT LOCKED`);
    playBeep(880, "triangle", 0.15);
  }, [playBeep]);

  const triggerRollback = useCallback((vmIdx: number) => {
    const target = vmsRef.current[vmIdx];
    if (!target || target.status !== "ACTIVE" || !target.snapshot) return;
    packetsRef.current = packetsRef.current.filter((p) => p.vmId !== vmIdx);
    target.snapshot.packets.forEach((sp) => {
      packetsRef.current.push({
        id: nextPacketId.current++,
        vmId: vmIdx,
        x: sp.x,
        speed: sp.speed,
        isMalware: sp.isMalware,
        size: 14,
      });
    });
    setAlertText(`${target.name}: ROLLED BACK`);
    playBeep(440, "sine", 0.25);
  }, [playBeep]);

  const triggerDispose = useCallback((vmIdx: number) => {
    const target = vmsRef.current[vmIdx];
    if (!target || target.status !== "ACTIVE") return;
    target.status = "REBOOTING";
    target.rebootTimer = 3.2;
    target.snapshot = null;
    packetsRef.current = packetsRef.current.filter((p) => p.vmId !== vmIdx);
    setAlertText(`${target.name}: DISPOSED & REBUILDING`);
    playBeep(220, "sawtooth", 0.35);
  }, [playBeep]);

  const startGame = () => {
    vmsRef.current.forEach((vm) => {
      vm.status = "ACTIVE";
      vm.rebootTimer = 0;
      vm.snapshot = null;
    });
    packetsRef.current = [];
    particlesRef.current = [];
    nextPacketId.current = 1;
    setScore(0);
    setIntegrity(100);
    setMultiplier(1);
    setAlertText("KERNEL DISPATCH ACTIVE");
    lastSpawnRef.current = performance.now();
    lastTickRef.current = performance.now();
    gameTimeRef.current = 0;
    setGameState("RUNNING");
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (gameState !== "RUNNING") return;
      if (e.key >= "1" && e.key <= "4") {
        setSelectedVm(parseInt(e.key, 10) - 1);
      } else if (e.key.toLowerCase() === "q") {
        triggerSnapshot(selectedVm);
      } else if (e.key.toLowerCase() === "w") {
        triggerRollback(selectedVm);
      } else if (e.key.toLowerCase() === "e") {
        triggerDispose(selectedVm);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [gameState, selectedVm, triggerSnapshot, triggerRollback, triggerDispose]);

  useEffect(() => {
    if (gameState !== "RUNNING") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTickRef.current) / 1000, 0.1);
      lastTickRef.current = now;
      gameTimeRef.current += dt;

      const threatScale = 1 + Math.min(gameTimeRef.current / 45, 2.5);

      vmsRef.current.forEach((vm) => {
        if (vm.status === "REBOOTING") {
          vm.rebootTimer -= dt;
          if (vm.rebootTimer <= 0) {
            vm.status = "ACTIVE";
            vm.rebootTimer = 0;
            setAlertText(`${vm.name}: REBOOT COMPLETE`);
            playBeep(660, "sine", 0.12);
          }
        }
      });

      if (now - lastSpawnRef.current > Math.max(450, 1600 / threatScale)) {
        lastSpawnRef.current = now;
        const activeVMs = vmsRef.current.filter((vm) => vm.status === "ACTIVE");
        if (activeVMs.length > 0) {
          const targetVM = activeVMs[Math.floor(Math.random() * activeVMs.length)];
          const isMalware = Math.random() < 0.42;
          packetsRef.current.push({
            id: nextPacketId.current++,
            vmId: targetVM.id,
            x: 60,
            speed: (90 + Math.random() * 60) * threatScale,
            isMalware,
            size: 14,
          });
        }
      }

      const busEndX = canvas.width - 50;
      const remainingPackets: Packet[] = [];

      for (const p of packetsRef.current) {
        p.x += p.speed * dt;
        if (p.x >= busEndX) {
          if (p.isMalware) {
            setIntegrity((prev) => {
              const next = Math.max(0, prev - 18);
              if (next <= 0) {
                setGameState("GAMEOVER");
                playBeep(110, "sawtooth", 0.6);
              }
              return next;
            });
            setMultiplier(1);
            setAlertText("CRITICAL: ZERO-DAY BREACH");
            playBeep(150, "sawtooth", 0.25);
          } else {
            setScore((prev) => {
              const next = prev + 100 * multiplier;
              setHighScore((h) => {
                const mh = Math.max(h, next);
                try { localStorage.setItem("hv_triage_highscore", mh.toString()); } catch {}
                return mh;
              });
              return next;
            });
          }
        } else {
          remainingPackets.push(p);
        }
      }
      packetsRef.current = remainingPackets;

      particlesRef.current.forEach((part) => {
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        part.life -= dt * 2.2;
      });
      particlesRef.current = particlesRef.current.filter((part) => part.life > 0);

      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const rowH = canvas.height / 4;
      vmsRef.current.forEach((vm, idx) => {
        const y = idx * rowH;
        const isSelected = selectedVm === idx;

        ctx.fillStyle = isSelected ? "#121d2f" : idx % 2 === 0 ? "#0d1422" : "#0b101c";
        ctx.fillRect(0, y, canvas.width, rowH);

        ctx.strokeStyle = isSelected ? "#38bdf8" : "#1e293b";
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.strokeRect(2, y + 2, canvas.width - 4, rowH - 4);

        ctx.fillStyle = isSelected ? "#38bdf8" : "#94a3b8";
        ctx.font = "bold 12px monospace";
        ctx.fillText(vm.name, 12, y + 20);

        if (vm.status === "REBOOTING") {
          ctx.fillStyle = "#f59e0b";
          ctx.fillText(`REBOOTING [${vm.rebootTimer.toFixed(1)}s]`, 12, y + 38);
        } else if (vm.snapshot) {
          ctx.fillStyle = "#10b981";
          ctx.fillText("SNAPSHOT READY", 12, y + 38);
        }

        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(60, y + rowH / 2);
        ctx.lineTo(busEndX, y + rowH / 2);
        ctx.stroke();

        ctx.fillStyle = "#ef4444";
        ctx.fillRect(busEndX - 2, y + 10, 4, rowH - 20);
      });

      packetsRef.current.forEach((p) => {
        const cy = p.vmId * rowH + rowH / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, cy, p.size / 2, 0, Math.PI * 2);
        if (p.isMalware) {
          ctx.fillStyle = "#ef4444";
          ctx.shadowColor = "#f87171";
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = "#06b6d4";
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 8;
        }
        ctx.fill();
        ctx.restore();
      });

      particlesRef.current.forEach((part) => {
        ctx.fillStyle = part.color;
        ctx.globalAlpha = Math.max(0, part.life);
        ctx.fillRect(part.x - 2, part.y - 2, 4, 4);
        ctx.globalAlpha = 1;
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, multiplier, selectedVm, playBeep]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (gameState !== "RUNNING") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    const rowH = canvas.height / 4;
    const targetRow = Math.min(3, Math.max(0, Math.floor(clickY / rowH)));
    setSelectedVm(targetRow);

    let hitMalware = false;
    packetsRef.current = packetsRef.current.filter((p) => {
      const cy = p.vmId * rowH + rowH / 2;
      const dist = Math.hypot(p.x - clickX, cy - clickY);
      if (dist < 24) {
        if (p.isMalware) {
          hitMalware = true;
          for (let i = 0; i < 8; i++) {
            particlesRef.current.push({
              x: p.x,
              y: cy,
              vx: (Math.random() - 0.5) * 160,
              vy: (Math.random() - 0.5) * 160,
              color: "#f87171",
              life: 0.8,
            });
          }
          return false;
        } else {
          setScore((s) => Math.max(0, s - 30));
          setAlertText("FALSE ALARM: CLEAN PACKET HIT");
          playBeep(200, "square", 0.1);
          return true;
        }
      }
      return true;
    });

    if (hitMalware) {
      setScore((s) => s + 75 * multiplier);
      setMultiplier((m) => Math.min(8, m + 1));
      setAlertText("ZERO-DAY QUARANTINED");
      playBeep(880, "triangle", 0.08);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-3 sm:p-6 bg-slate-950 text-slate-100 min-h-[580px] font-mono select-none">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-cyan-400 tracking-wider flex items-center gap-2">
              <span>🖥️</span> HYPERVISOR // TRIAGE
            </h1>
            <p className="text-xs text-slate-400">Disposable VM Containment Bus</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-500">CORE HEALTH</div>
            <div className={`text-base sm:text-lg font-bold ${integrity > 50 ? "text-emerald-400" : integrity > 25 ? "text-amber-400" : "text-red-500 animate-pulse"}`}>
              {integrity}%
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center bg-slate-950/80 px-3 py-2 rounded-lg text-xs border border-slate-800">
          <div>SCORE: <span className="text-cyan-300 font-bold">{score}</span></div>
          <div>STREAK: <span className="text-purple-400 font-bold">{multiplier}x</span></div>
          <div>HIGH: <span className="text-emerald-400 font-bold">{highScore}</span></div>
        </div>

        <div className="relative w-full aspect-[5/3] bg-black rounded-xl overflow-hidden border border-slate-800">
          <canvas
            ref={canvasRef}
            width={700}
            height={420}
            onClick={handleCanvasClick}
            className="w-full h-full cursor-crosshair"
          />
          {gameState !== "RUNNING" && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center gap-3">
              <h2 className="text-2xl font-black text-cyan-400">
                {gameState === "IDLE" ? "KERNEL READY" : "HOST COMPROMISED"}
              </h2>
              <p className="text-xs text-slate-300 max-w-md">
                Click infected red nodes directly to zap them. Snapshot healthy instances, rollback infected threads, or dispose broken sandboxes.
              </p>
              <button
                onClick={startGame}
                className="mt-2 px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-lg transition-all shadow-lg shadow-cyan-500/25 active:scale-95"
              >
                {gameState === "IDLE" ? "INITIALIZE HYPERVISOR" : "REBOOT KERNEL"}
              </button>
            </div>
          )}
        </div>

        <div className="text-center text-xs py-1 text-cyan-400 font-semibold tracking-wider">
          STATUS: {alertText}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => triggerSnapshot(selectedVm)}
            disabled={gameState !== "RUNNING"}
            className="py-2 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
          >
            <span>📸</span> [Q] SNAPSHOT
          </button>
          <button
            onClick={() => triggerRollback(selectedVm)}
            disabled={gameState !== "RUNNING"}
            className="py-2 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
          >
            <span>⏪</span> [W] ROLLBACK
          </button>
          <button
            onClick={() => triggerDispose(selectedVm)}
            disabled={gameState !== "RUNNING"}
            className="py-2 px-3 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-red-400 border border-red-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 active:scale-95"
          >
            <span>🔥</span> [E] DISPOSE
          </button>
        </div>
      </div>
    </div>
  );
}