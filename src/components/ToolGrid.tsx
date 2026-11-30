"use client";

import { useMemo, useState } from "react";
import type { ToolMeta } from "@/tools/types";
import ToolCard from "./ToolCard";

export default function ToolGrid({
  tools,
  categories,
}: {
  tools: ToolMeta[];
  categories: string[];
}) {
  const [active, setActive] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((t) => {
      const catOk = active === "All" || t.category === active;
      if (!catOk) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [tools, active, query]);

  return (
    <section id="games" className="flex flex-col gap-5">
      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setActive(c)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                active === c
                  ? "bg-neon-cyan text-bg shadow-glow"
                  : "bg-bg-soft text-slate-300 hover:bg-bg-hover hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games & tools…"
            aria-label="Search games and tools"
            className="w-full rounded-full border border-white/10 bg-bg-soft px-4 py-2 pl-9 text-sm text-slate-100 outline-none transition focus:border-neon-cyan sm:w-64"
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
            🔍
          </span>
        </div>
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/10 bg-bg-soft/40 py-16 text-center text-slate-400">
          No games or tools match “{query}”. Try another search.
        </div>
      )}

      <p className="pt-2 text-center text-xs text-slate-600">
        Showing {filtered.length} of {tools.length} · a brand-new one is added
        automatically every day.
      </p>
    </section>
  );
}
