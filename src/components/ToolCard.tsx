import Link from "next/link";
import type { ToolMeta } from "@/tools/types";

export default function ToolCard({ tool }: { tool: ToolMeta }) {
  const isNew =
    Date.now() - new Date(tool.createdAt).getTime() < 1000 * 60 * 60 * 24 * 7;

  return (
    <Link
      href={`/play/${tool.slug}`}
      className="group relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-white/5 bg-bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-neon-cyan/30 hover:shadow-glow"
    >
      <div className="flex items-start justify-between">
        <span className="grid h-14 w-14 place-items-center rounded-xl bg-gradient-to-br from-bg-soft to-bg-hover text-3xl transition-transform duration-200 group-hover:scale-110">
          {tool.emoji}
        </span>
        <div className="flex items-center gap-1.5">
          {tool.featured && (
            <span className="rounded-full bg-neon-amber/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neon-amber">
              Featured
            </span>
          )}
          {isNew && (
            <span className="rounded-full bg-neon-green/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neon-green">
              New
            </span>
          )}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold leading-tight text-white transition-colors group-hover:text-neon-cyan">
          {tool.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-400">
          {tool.description}
        </p>
      </div>

      <div className="mt-auto flex items-center justify-between pt-2">
        <span className="rounded-full bg-bg-soft px-3 py-1 text-xs font-medium text-slate-300">
          {tool.category}
        </span>
        <span className="text-sm font-semibold text-neon-cyan opacity-0 transition-opacity group-hover:opacity-100">
          Play →
        </span>
      </div>
    </Link>
  );
}
