import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="text-6xl">🕹️</div>
      <h1 className="text-3xl font-bold text-white">Game over — page not found</h1>
      <p className="max-w-md text-slate-400">
        The game or tool you&apos;re looking for doesn&apos;t exist (or hasn&apos;t
        been generated yet). Head back and pick another.
      </p>
      <Link
        href="/"
        className="rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple px-6 py-3 font-semibold text-bg transition hover:brightness-110"
      >
        ← Back to all games
      </Link>
    </div>
  );
}
