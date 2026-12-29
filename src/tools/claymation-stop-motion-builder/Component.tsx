"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface BlobNode {
  x: number;
  y: number;
  radius: number;
  color: string;
}

interface FrameData {
  blobs: BlobNode[];
}

export default function ClaymationStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [blobs, setBlobs] = useState<BlobNode[]>([]);
  const [frames, setFrames] = useState<FrameData[]>([]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [fps, setFps] = useState<number>(6);
  const [selectedColor, setSelectedColor] = useState<string>("#ec4899");
  const [brushSize, setBrushSize] = useState<number>(30);
  const [onionSkin, setOnionSkin] = useState<boolean>(true);

  const colors = ["#ec4899", "#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw onion skin (previous frame)
    if (onionSkin && frames.length > 0 && !isPlaying) {
      const prevFrame = frames[Math.min(currentFrameIndex, frames.length - 1)];
      if (prevFrame) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        prevFrame.blobs.forEach((b) => {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fillStyle = b.color;
          ctx.fill();
        });
        ctx.restore();
      }
    }

    // Draw current active blobs
    blobs.forEach((b) => {
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 4;

      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = b.color;
      ctx.fill();

      // Clay highlight for 3D look
      ctx.beginPath();
      ctx.arc(b.x - b.radius * 0.3, b.y - b.radius * 0.3, b.radius * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.fill();

      ctx.restore();
    });
  }, [blobs, frames, currentFrameIndex, onionSkin, isPlaying]);

  useEffect(() => {
    drawScene();
  }, [drawScene]);

  // Playback loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isPlaying && frames.length > 0) {
      interval = setInterval(() => {
        setCurrentFrameIndex((prev) => (prev + 1) % frames.length);
      }, 1000 / fps);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, frames.length, fps]);

  // Sync active blobs when playing frame changes
  useEffect(() => {
    if (isPlaying && frames[currentFrameIndex]) {
      setBlobs(frames[currentFrameIndex].blobs);
    }
  }, [currentFrameIndex, isPlaying, frames]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPlaying) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setBlobs((prev) => [...prev, { x, y, radius: brushSize, color: selectedColor }]);
  };

  const captureFrame = () => {
    const newFrame: FrameData = { blobs: [...blobs] };
    setFrames((prev) => [...prev, newFrame]);
    setCurrentFrameIndex(frames.length);
  };

  const clearWorkspace = () => {
    setBlobs([]);
  };

  const resetAll = () => {
    setBlobs([]);
    setFrames([]);
    setCurrentFrameIndex(0);
    setIsPlaying(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col items-center">
        <div className="flex items-center justify-between w-full mb-4">
          <h1 className="text-2xl font-black tracking-wider flex items-center gap-2">
            <span>🎨</span> Claymation Studio
          </h1>
          <div className="text-sm bg-slate-800 px-3 py-1 rounded-full text-pink-400 font-mono">
            Frame: {frames.length > 0 ? currentFrameIndex + 1 : 1} / {Math.max(1, frames.length)}
          </div>
        </div>

        {/* Canvas */}
        <div className="relative border-4 border-slate-800 rounded-xl overflow-hidden shadow-inner bg-slate-900 cursor-crosshair">
          <canvas
            ref={canvasRef}
            width={600}
            height={360}
            onClick={handleCanvasClick}
            className="w-full max-w-full h-auto block"
          />
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between w-full mt-4 gap-3">
          <div className="flex items-center gap-2">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedColor(c)}
                style={{ backgroundColor: c }}
                className={`w-7 h-7 rounded-full transition-transform ${
                  selectedColor === c ? "scale-125 ring-2 ring-white" : "opacity-80 hover:opacity-100"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">Size:</label>
              <input
                type="range"
                min="10"
                max="60"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="accent-pink-500 w-20"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">FPS: {fps}</label>
              <input
                type="range"
                min="1"
                max="24"
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="accent-pink-500 w-20"
              />
            </div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between w-full mt-6 pt-4 border-t border-slate-800 gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={captureFrame}
              disabled={isPlaying}
              className="px-4 py-2 bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white font-bold rounded-lg shadow transition text-sm"
            >
              📸 Capture Frame
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              disabled={frames.length === 0}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold rounded-lg shadow transition text-sm"
            >
              {isPlaying ? "⏸ Pause" : "▶ Play Animation"}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setOnionSkin(!onionSkin)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                onionSkin ? "bg-slate-800 border-pink-500 text-pink-400" : "bg-slate-900 border-slate-700 text-slate-400"
              }`}
            >
              🧅 Onion Skin
            </button>
            <button
              onClick={clearWorkspace}
              disabled={isPlaying}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
            >
              Clear Blob
            </button>
            <button
              onClick={resetAll}
              className="px-3 py-2 bg-red-950/40 hover:bg-red-900/50 text-red-400 rounded-lg text-xs font-semibold"
            >
              Reset All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
