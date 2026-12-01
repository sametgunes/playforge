"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { ToolMeta } from "@/tools/types";
import { getLoader } from "@/tools/loaders";
import AdSlot from "./AdSlot";
import ShareButton from "./ShareButton";

/**
 * Loads a tool's playable component lazily (client-side only) and wraps it in a
 * full-bleed stage. The component loader is resolved from the slug-keyed
 * loaders map so no function needs to cross the server/client boundary.
 */
export default function ToolPlayer({ tool }: { tool: ToolMeta }) {
  const [fullscreenHint, setFullscreenHint] = useState(false);

  const Game = useMemo(() => {
    const loader = getLoader(tool.slug);
    if (!loader) {
      const Missing = () => (
        <div className="flex h-[40vh] items-center justify-center text-center text-slate-400">
          This tool is still being prepared. Please check back shortly.
        </div>
      );
      Missing.displayName = "MissingTool";
      return Missing;
    }
    return dynamic(loader, {
      ssr: false,
      loading: () => (
        <div className="flex h-[50vh] items-center justify-center text-slate-400">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-neon-cyan border-t-transparent" />
            Loading {tool.title}…
          </div>
        </div>
      ),
    });
  }, [tool.slug, tool.title]);

  const enterFullscreen = () => {
    const el = document.getElementById("tool-stage");
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => setFullscreenHint(true));
    } else {
      setFullscreenHint(true);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{tool.emoji}</span>
          <div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">
              {tool.title}
            </h1>
            <p className="text-sm text-slate-400">{tool.description}</p>
          </div>
        </div>
        <div className="flex flex-none items-center gap-2">
          <ShareButton
            title={tool.title}
            text={`${tool.title} — ${tool.description} Can you beat my score? 🎮`}
          />
          <button
            type="button"
            onClick={enterFullscreen}
            className="hidden rounded-full border border-white/10 bg-bg-soft px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-bg-hover sm:block"
          >
            ⛶ Fullscreen
          </button>
        </div>
      </div>

      {/* The stage */}
      <div
        id="tool-stage"
        className="rounded-2xl border border-white/5 bg-bg-card p-4 sm:p-6"
      >
        <Game />
      </div>

      {fullscreenHint && (
        <p className="text-center text-xs text-slate-500">
          Fullscreen isn&apos;t available here — try your browser&apos;s
          fullscreen (F11).
        </p>
      )}

      {/* Post-play / in-article ad */}
      <AdSlot placement="in-article" />
    </div>
  );
}
