import Link from "next/link";
import { site } from "@/lib/site";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-bg/80 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple text-lg shadow-glow">
            🎮
          </span>
          <span className="text-lg tracking-tight">
            Play<span className="text-neon-cyan">Forge</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className="rounded-full px-4 py-2 text-slate-300 transition hover:bg-bg-hover hover:text-white"
          >
            All
          </Link>
          <Link
            href="/#games"
            className="rounded-full px-4 py-2 text-slate-300 transition hover:bg-bg-hover hover:text-white"
          >
            Games
          </Link>
          <Link
            href="/#tools"
            className="rounded-full px-4 py-2 text-slate-300 transition hover:bg-bg-hover hover:text-white"
          >
            Tools
          </Link>
          <a
            href={`mailto:hello@example.com?subject=${encodeURIComponent(
              site.name
            )}`}
            className="ml-1 hidden rounded-full bg-bg-soft px-4 py-2 text-slate-300 transition hover:bg-bg-hover hover:text-white sm:block"
          >
            Suggest a game
          </a>
        </nav>
      </div>
    </header>
  );
}
