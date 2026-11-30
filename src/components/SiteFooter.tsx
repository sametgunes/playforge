import Link from "next/link";
import { site } from "@/lib/site";

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t border-white/5 bg-bg-soft/50">
      <div className="container-page flex flex-col items-center gap-3 py-8 text-center text-sm text-slate-400">
        <div className="flex items-center gap-2 font-semibold text-slate-200">
          <span>🎮</span> {site.name}
        </div>
        <p className="max-w-xl text-slate-500">{site.tagline}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <Link href="/" className="transition hover:text-white">
            Home
          </Link>
          <Link href="/sitemap.xml" className="transition hover:text-white">
            Sitemap
          </Link>
          <a href="#top" className="transition hover:text-white">
            Back to top
          </a>
        </div>
        <p className="text-xs text-slate-600">
          © {year} {site.name}. New games & tools generated daily. All tools run
          free in your browser.
        </p>
      </div>
    </footer>
  );
}
