"use client";

import { useCallback, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/*  Everything runs 100% in the browser — no upload, fully private.     */
/* ------------------------------------------------------------------ */

type OutFormat = "image/webp" | "image/jpeg" | "image/png";

interface Result {
  name: string;
  originalSize: number;
  outSize: number;
  url: string;
  width: number;
  height: number;
  format: OutFormat;
}

function prettyBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function extFor(fmt: OutFormat): string {
  return fmt === "image/webp" ? "webp" : fmt === "image/jpeg" ? "jpg" : "png";
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not decode image"));
      img.src = url;
    });
    return img;
  } finally {
    // Revoke after a tick so decoding completes.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export default function ImageCompressor() {
  const [format, setFormat] = useState<OutFormat>("image/webp");
  const [quality, setQuality] = useState(0.8);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFiles = useCallback(
    async (files: FileList | File[]) => {
      setError(null);
      const list = Array.from(files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (list.length === 0) {
        setError("Please choose image files (PNG, JPG, WebP, GIF…).");
        return;
      }
      setBusy(true);
      const out: Result[] = [];
      try {
        for (const file of list) {
          const img = await loadImage(file);
          let { width, height } = img;
          if (maxWidth > 0 && width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas not supported in this browser.");
          // White matte for JPEG (no alpha) to avoid black backgrounds.
          if (format === "image/jpeg") {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, width, height);
          }
          ctx.drawImage(img, 0, 0, width, height);

          const blob: Blob | null = await new Promise((resolve) =>
            canvas.toBlob(
              (b) => resolve(b),
              format,
              format === "image/png" ? undefined : quality
            )
          );
          if (!blob) throw new Error("This browser can't export that format.");

          const base = file.name.replace(/\.[^.]+$/, "");
          out.push({
            name: `${base}.${extFor(format)}`,
            originalSize: file.size,
            outSize: blob.size,
            url: URL.createObjectURL(blob),
            width,
            height,
            format,
          });
        }
        // Revoke previous object URLs before replacing.
        setResults((prev) => {
          prev.forEach((r) => URL.revokeObjectURL(r.url));
          return out;
        });
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Something went wrong processing your images."
        );
      } finally {
        setBusy(false);
      }
    },
    [format, quality, maxWidth]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) void processFiles(e.dataTransfer.files);
  };

  const totalOriginal = results.reduce((s, r) => s + r.originalSize, 0);
  const totalOut = results.reduce((s, r) => s + r.outSize, 0);
  const totalSaved =
    totalOriginal > 0
      ? Math.round((1 - totalOut / totalOriginal) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Controls */}
      <div className="grid gap-4 rounded-xl border border-white/5 bg-bg-card p-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-300">Output format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as OutFormat)}
            className="rounded-lg border border-white/10 bg-bg-soft px-3 py-2 text-slate-100 outline-none focus:border-neon-cyan"
          >
            <option value="image/webp">WebP (best compression)</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG (lossless)</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-300">
            Quality{" "}
            {format !== "image/png" && (
              <span className="text-neon-cyan">
                {Math.round(quality * 100)}%
              </span>
            )}
          </span>
          <input
            type="range"
            min={0.3}
            max={1}
            step={0.05}
            value={quality}
            disabled={format === "image/png"}
            onChange={(e) => setQuality(parseFloat(e.target.value))}
            className="mt-2.5 accent-neon-cyan disabled:opacity-40"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-slate-300">Max width (px)</span>
          <input
            type="number"
            min={0}
            step={160}
            value={maxWidth}
            onChange={(e) =>
              setMaxWidth(Math.max(0, parseInt(e.target.value, 10) || 0))
            }
            className="rounded-lg border border-white/10 bg-bg-soft px-3 py-2 text-slate-100 outline-none focus:border-neon-cyan"
            placeholder="0 = keep original"
          />
        </label>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        className={`flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition ${
          dragOver
            ? "border-neon-cyan bg-neon-cyan/5"
            : "border-white/15 bg-bg-soft hover:border-white/30"
        }`}
      >
        <div className="text-4xl">🖼️</div>
        <div className="text-lg font-semibold text-slate-100">
          {busy ? "Compressing…" : "Drop images here or click to choose"}
        </div>
        <div className="text-sm text-slate-400">
          Everything happens in your browser — your images never leave your
          device.
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) void processFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Summary */}
      {results.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm">
          <span className="text-slate-200">
            {results.length} image{results.length > 1 ? "s" : ""} ·{" "}
            {prettyBytes(totalOriginal)} → {prettyBytes(totalOut)}
          </span>
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 font-semibold text-emerald-200">
            {totalSaved >= 0 ? `Saved ${totalSaved}%` : `+${-totalSaved}% larger`}
          </span>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {results.map((r) => {
            const saved = Math.round((1 - r.outSize / r.originalSize) * 100);
            return (
              <div
                key={r.name}
                className="flex items-center gap-3 rounded-xl border border-white/5 bg-bg-card p-3"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={r.url}
                  alt={r.name}
                  className="h-16 w-16 flex-none rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-100">
                    {r.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    {r.width}×{r.height} · {prettyBytes(r.originalSize)} →{" "}
                    {prettyBytes(r.outSize)}{" "}
                    <span
                      className={
                        saved >= 0 ? "text-emerald-400" : "text-amber-400"
                      }
                    >
                      ({saved >= 0 ? `-${saved}%` : `+${-saved}%`})
                    </span>
                  </div>
                </div>
                <a
                  href={r.url}
                  download={r.name}
                  className="flex-none rounded-full bg-neon-cyan px-4 py-1.5 text-xs font-semibold text-bg transition hover:brightness-110"
                >
                  Download
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
