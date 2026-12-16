"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Obstacle {
  x: number;
  topH: number;
  bottomH: number;
  passed: boolean;
  hasLightning: boolean;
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

interface Orb {
  x: number;
  y: number;
  collected: boolean;
}

export default function CloudStrataGlider() {
  const [gameState, setGameState] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [shieldCharge, setShieldCharge] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isAscendingRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const gliderYRef = useRef(200);
  const gliderVyRef = useRef(0);
  const distanceRef = useRef(0);
  const orbsCollectedRef = useRef(0);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const orbsRef = useRef<Orb[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const shieldTimerRef = useRef(0);
  const animFrameIdRef = useRef<number>(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cloud_strata_highscore");
      if (saved) setHighScore(parseInt(saved, 10));
    } catch {
      // LocalStorage access restricted
    }
  }, []);

  const playTone = useCallback((freq: number, dur: number, type: OscillatorType = "sine") => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtxRef.current.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);
      osc.start();
      osc.stop(audioCtxRef.current.currentTime + dur);
    } catch {
      // Audio unavailable
    }
  }, []);

  const startGame = useCallback(() => {
    gliderYRef.current = 200;
    gliderVyRef.current = 0;
    distanceRef.current = 0;
    orbsCollectedRef.current = 0;
    obstaclesRef.current = [];
    orbsRef.current = [];
    particlesRef.current = [];
    shieldTimerRef.current = 0;
    setShieldCharge(0);
    setShieldActive(false);
    setScore(0);
    setGameState("playing");
    playTone(440, 0.2);
  }, [playTone]);

  const handleGameOver = useCallback(() => {
    setGameState("gameover");
    playTone(150, 0.4, "sawtooth");
    setScore((prev) => {
      const finalDist = Math.floor(distanceRef.current);
      if (finalDist > highScore) {
        setHighScore(finalDist);
        try {
          localStorage.setItem("cloud_strata_highscore", finalDist.toString());
        } catch {
          // Storage failed
        }
      }
      return finalDist;
    });
  }, [highScore, playTone]);

  // Key listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (gameState !== "playing") {
          startGame();
        } else {
          isAscendingRef.current = true;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === " ") {
        isAscendingRef.current = false;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [gameState, startGame]);

  // Main Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const width = canvas.width;
      const height = canvas.height;

      if (gameState === "playing") {
        distanceRef.current += dt * 70;
        setScore(Math.floor(distanceRef.current));

        // Glider physics
        const lift = isAscendingRef.current ? -340 : 220;
        gliderVyRef.current += lift * dt;
        gliderVyRef.current = Math.max(-280, Math.min(260, gliderVyRef.current));
        gliderYRef.current += gliderVyRef.current * dt;

        // Trail particles
        if (Math.random() < 0.6) {
          particlesRef.current.push({
            x: 80,
            y: gliderYRef.current,
            vx: -120 - Math.random() * 40,
            vy: (Math.random() - 0.5) * 20,
            life: 0.5,
            maxLife: 0.5,
            color: shieldTimerRef.current > 0 ? "#38bdf8" : "#fde047",
            size: Math.random() * 3 + 2,
          });
        }

        // Shield timer
        if (shieldTimerRef.current > 0) {
          shieldTimerRef.current -= dt;
          if (shieldTimerRef.current <= 0) {
            setShieldActive(false);
          }
        }

        // Boundaries
        if (gliderYRef.current < 20 || gliderYRef.current > height - 20) {
          handleGameOver();
        }

        // Obstacle spawning
        const lastObs = obstaclesRef.current[obstaclesRef.current.length - 1];
        if (!lastObs || lastObs.x < width - 220) {
          const gap = Math.max(120, 190 - Math.min(distanceRef.current * 0.05, 70));
          const topH = Math.random() * (height - gap - 80) + 30;
          const bottomH = height - gap - topH;
          obstaclesRef.current.push({
            x: width,
            topH,
            bottomH,
            passed: false,
            hasLightning: Math.random() < 0.45,
          });

          // Spawn energy core
          if (Math.random() < 0.6) {
            orbsRef.current.push({
              x: width + 110,
              y: topH + gap / 2 + (Math.random() - 0.5) * 40,
              collected: false,
            });
          }
        }

        // Update obstacles
        for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
          const obs = obstaclesRef.current[i];
          obs.x -= 160 * dt;

          // Collision check with glider (radius ~10 around [80, gliderY])
          const gx = 80;
          const gy = gliderYRef.current;
          if (gx + 12 > obs.x && gx - 12 < obs.x + 45) {
            if (gy - 10 < obs.topH || gy + 10 > height - obs.bottomH) {
              if (shieldTimerRef.current > 0) {
                // Absorb obstacle
                obstaclesRef.current.splice(i, 1);
                playTone(550, 0.1);
                continue;
              } else {
                handleGameOver();
              }
            }
          }

          if (obs.x < -60) {
            obstaclesRef.current.splice(i, 1);
          }
        }

        // Update orbs
        for (let j = orbsRef.current.length - 1; j >= 0; j--) {
          const orb = orbsRef.current[j];
          orb.x -= 160 * dt;
          const dist = Math.hypot(80 - orb.x, gliderYRef.current - orb.y);
          if (dist < 26 && !orb.collected) {
            orb.collected = true;
            orbsCollectedRef.current += 1;
            playTone(880, 0.15);
            const charge = (orbsCollectedRef.current % 4) / 4;
            setShieldCharge(charge === 0 ? 1 : charge);
            if (orbsCollectedRef.current % 4 === 0) {
              shieldTimerRef.current = 4.0;
              setShieldActive(true);
              playTone(1200, 0.3);
            }
            orbsRef.current.splice(j, 1);
          } else if (orb.x < -20) {
            orbsRef.current.splice(j, 1);
          }
        }
      }

      // Particle updates
      for (let p = particlesRef.current.length - 1; p >= 0; p--) {
        const pt = particlesRef.current[p];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          particlesRef.current.splice(p, 1);
        }
      }

      // Render Background Sky
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, "#090d16");
      grad.addColorStop(0.5, "#111c33");
      grad.addColorStop(1, "#070a12");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Distant clouds layer
      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      const offset = (distanceRef.current * 0.4) % 100;
      for (let c = -100; c < width + 100; c += 90) {
        ctx.beginPath();
        ctx.arc(c - offset, 110, 50, 0, Math.PI * 2);
        ctx.arc(c - offset + 35, 90, 60, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render Obstacle Pillars
      obstaclesRef.current.forEach((obs) => {
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = obs.hasLightning ? "#818cf8" : "#38bdf8";
        ctx.lineWidth = 2;

        // Top pillar
        ctx.fillRect(obs.x, 0, 45, obs.topH);
        ctx.strokeRect(obs.x, 0, 45, obs.topH);

        // Bottom pillar
        ctx.fillRect(obs.x, height - obs.bottomH, 45, obs.bottomH);
        ctx.strokeRect(obs.x, height - obs.bottomH, 45, obs.bottomH);

        // Electric discharge if storm column
        if (obs.hasLightning && Math.random() < 0.6) {
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(obs.x + 22, obs.topH);
          ctx.lineTo(obs.x + 22 + (Math.random() - 0.5) * 16, (obs.topH + (height - obs.bottomH)) / 2);
          ctx.lineTo(obs.x + 22, height - obs.bottomH);
          ctx.stroke();
        }
      });

      // Render Orbs
      orbsRef.current.forEach((orb) => {
        ctx.save();
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Render Particles
      particlesRef.current.forEach((pt) => {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
      });

      // Render Glider
      ctx.save();
      ctx.translate(80, gliderYRef.current);
      const pitch = Math.max(-0.6, Math.min(0.6, gliderVyRef.current * 0.0025));
      ctx.rotate(pitch);

      // Shield Aura
      if (shieldTimerRef.current > 0) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Fuselage
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-14, -8);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 8);
      ctx.closePath();
      ctx.fill();

      // Wings & Accent
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(-10, -14);
      ctx.lineTo(-4, -2);
      ctx.lineTo(-4, 2);
      ctx.lineTo(-10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      animFrameIdRef.current = requestAnimationFrame(loop);
    };

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameIdRef.current);
  }, [gameState, handleGameOver, playTone]);

  const handleInteractionStart = () => {
    if (gameState !== "playing") {
      startGame();
    } else {
      isAscendingRef.current = true;
    }
  };

  const handleInteractionEnd = () => {
    isAscendingRef.current = false;
  };

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-slate-950 text-slate-100 p-4 select-none">
      <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-5 flex flex-col items-center">
        {/* Header */}
        <div className="w-full flex justify-between items-center mb-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span>✈️ Cloud Strata Glider</span>
            </h1>
            <p className="text-xs text-slate-400">Ride thermal drafts & bypass electric fronts</p>
          </div>
          <div className="text-right">
            <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold block">Best Altitude</span>
            <span className="text-lg font-mono font-bold text-cyan-400">{highScore}m</span>
          </div>
        </div>

        {/* Canvas Frame */}
        <div className="relative w-full rounded-xl overflow-hidden border border-slate-700/60 bg-black aspect-[4/3] touch-none">
          <canvas
            ref={canvasRef}
            width={540}
            height={400}
            onPointerDown={handleInteractionStart}
            onPointerUp={handleInteractionEnd}
            onPointerLeave={handleInteractionEnd}
            className="w-full h-full cursor-pointer block"
          />

          {/* Overlay Status HUD */}
          <div className="absolute top-3 left-4 flex gap-4 pointer-events-none">
            <div className="bg-slate-900/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
              <span className="text-slate-400">Dist: </span>
              <span className="font-mono font-bold text-white">{score}m</span>
            </div>
            <div className="bg-slate-900/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-800 text-xs flex items-center gap-1.5">
              <span className="text-slate-400">Shield:</span>
              <div className="w-12 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    shieldActive ? "bg-cyan-400 animate-pulse" : "bg-amber-400"
                  }`}
                  style={{ width: `${shieldActive ? 100 : shieldCharge * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Idle / Gameover UI */}
          {gameState !== "playing" && (
            <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              {gameState === "idle" ? (
                <>
                  <div className="w-14 h-14 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl flex items-center justify-center text-3xl mb-3">
                    🌩️
                  </div>
                  <h2 className="text-xl font-bold text-white mb-1">Prepare for Launch</h2>
                  <p className="text-xs text-slate-300 max-w-xs mb-5">
                    Press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">Space</kbd> or Hold click/tap to rise. Release to glide. Collect 4 energy cores to ignite overdrive shielding.
                  </p>
                  <button
                    onClick={startGame}
                    className="px-6 py-2.5 rounded-xl font-semibold bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-sm transition shadow-lg shadow-cyan-500/20 active:scale-95"
                  >
                    Start Flight
                  </button>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-bold text-rose-400 mb-1">Glider Destroyed</h2>
                  <p className="text-xs text-slate-400 mb-4">
                    Flight Distance: <span className="text-white font-mono font-bold">{score} meters</span>
                  </p>
                  <button
                    onClick={startGame}
                    className="px-6 py-2.5 rounded-xl font-semibold bg-rose-500 hover:bg-rose-400 text-white text-sm transition shadow-lg shadow-rose-500/25 active:scale-95"
                  >
                    Launch Again
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile / Quick Action Button */}
        <div className="w-full flex items-center justify-between text-xs text-slate-400 mt-4 px-2">
          <span>Hold [Space] or [Touch/Click] to Ascend</span>
          <span className="font-mono">v1.2 Strata</span>
        </div>
      </div>
    </div>
  );
}
