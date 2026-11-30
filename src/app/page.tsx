import { getAllTools, getCategories } from "@/tools/registry";
import { site } from "@/lib/site";
import ToolGrid from "@/components/ToolGrid";
import AdSlot from "@/components/AdSlot";

export default function HomePage() {
  const tools = getAllTools();
  const categories = getCategories();
  const latest = tools[0];

  // ItemList JSON-LD so search engines understand the catalog.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${site.name} — all games & tools`,
    numberOfItems: tools.length,
    itemListElement: tools.slice(0, 30).map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${site.url}/play/${t.slug}`,
      name: t.title,
    })),
  };

  return (
    <div className="flex flex-col gap-8">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-br from-bg-soft to-bg-card px-6 py-12 text-center sm:py-16">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background:radial-gradient(40rem_20rem_at_50%_-20%,rgba(168,85,247,0.25),transparent)]" />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-4">
          <span className="rounded-full border border-neon-cyan/20 bg-neon-cyan/10 px-4 py-1 text-xs font-semibold uppercase tracking-widest text-neon-cyan">
            ✨ A new game every single day
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Play fresh mini-games &amp; free web tools
          </h1>
          <p className="max-w-xl text-lg text-slate-300">
            No installs, no sign-ups. Instant, addictive browser games and
            genuinely useful tools — with a brand-new one added automatically
            every day.
          </p>
          {latest && (
            <a
              href={`/play/${latest.slug}`}
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple px-6 py-3 font-semibold text-bg transition hover:brightness-110"
            >
              <span className="text-xl">{latest.emoji}</span>
              Play today&apos;s pick: {latest.title}
            </a>
          )}
        </div>
      </section>

      {/* Top banner ad */}
      <AdSlot placement="top-banner" />

      {/* Catalog */}
      <ToolGrid tools={tools} categories={categories} />

      {/* SEO blurb */}
      <section id="tools" className="rounded-2xl border border-white/5 bg-bg-card p-6">
        <h2 className="mb-2 text-xl font-bold text-white">
          Free online games and web tools that just work
        </h2>
        <p className="prose-article max-w-3xl">
          {site.name} is a growing collection of lightweight browser games and
          practical client-side tools. Everything loads instantly, works on
          phones and desktops, and runs entirely in your browser — so tools like
          our image compressor never upload your files anywhere. Because an
          automated pipeline ships a new game or tool every day, there&apos;s
          always something fresh to try. Bookmark the page and check back
          tomorrow.
        </p>
      </section>
    </div>
  );
}
