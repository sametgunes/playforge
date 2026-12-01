import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getToolBySlug, getAllTools, tools } from "@/tools/registry";
import { site } from "@/lib/site";
import ToolPlayer from "@/components/ToolPlayer";
import AdSlot from "@/components/AdSlot";
import ToolCard from "@/components/ToolCard";

interface Params {
  params: { slug: string };
}

export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: Params): Metadata {
  const tool = getToolBySlug(params.slug);
  if (!tool) return { title: "Not found" };
  const url = `${site.url}/play/${tool.slug}`;
  const title = `${tool.title} — Play Free Online`;
  const ogImage = `${site.url}/api/og?slug=${encodeURIComponent(tool.slug)}`;
  return {
    title,
    description: tool.description,
    keywords: tool.tags,
    alternates: {
      canonical: url,
      languages: { "x-default": url },
    },
    openGraph: {
      type: "article",
      url,
      title,
      description: tool.description,
      siteName: site.name,
      locale: site.locale,
      alternateLocale: ["es_ES", "pt_BR", "de_DE", "fr_FR"],
      images: [
        { url: ogImage, width: 1200, height: 630, alt: tool.title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: tool.description,
      images: [ogImage],
    },
  };
}

/** Render the article's lightweight markdown (## headings + paragraphs + - lists). */
function Article({ markdown }: { markdown: string }) {
  const blocks = markdown.split(/\n\n+/);
  return (
    <div className="prose-article">
      {blocks.map((block, i) => {
        const trimmed = block.trim();
        if (trimmed.startsWith("## ")) {
          return <h2 key={i}>{trimmed.slice(3)}</h2>;
        }
        // Bullet list: lines starting with "- "
        if (/^-\s+/m.test(trimmed) && trimmed.split("\n").every((l) => /^-\s+/.test(l.trim()) || l.trim() === "")) {
          const items = trimmed
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .map((l) => l.replace(/^-\s+/, ""));
          return (
            <ul key={i}>
              {items.map((it, j) => (
                <li key={j}>{renderInline(it)}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

/** Minimal **bold** support inside article text. */
function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="text-slate-100">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{p}</span>
    )
  );
}

export default function PlayPage({ params }: Params) {
  const tool = getToolBySlug(params.slug);
  if (!tool) notFound();

  const related = getAllTools()
    .filter((t) => t.slug !== tool.slug)
    .sort((a, b) => {
      // same category first
      const aScore = a.category === tool.category ? 0 : 1;
      const bScore = b.category === tool.category ? 0 : 1;
      return aScore - bScore;
    })
    .slice(0, 3);

  // FAQPage JSON-LD
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: tool.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  // Breadcrumb JSON-LD
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: site.url },
      {
        "@type": "ListItem",
        position: 2,
        name: tool.title,
        item: `${site.url}/play/${tool.slug}`,
      },
    ],
  };

  // Game/WebApplication JSON-LD
  const appLd = {
    "@context": "https://schema.org",
    "@type": tool.category === "Tool" ? "WebApplication" : "VideoGame",
    name: tool.title,
    description: tool.description,
    url: `${site.url}/play/${tool.slug}`,
    applicationCategory:
      tool.category === "Tool" ? "UtilitiesApplication" : "GameApplication",
    operatingSystem: "Any (web browser)",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <div className="flex flex-col gap-8">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify([appLd, faqLd, breadcrumbLd]) }}
      />

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-400">
        <Link href="/" className="transition hover:text-white">
          Home
        </Link>
        <span>/</span>
        <span className="text-slate-200">{tool.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* Main column */}
        <div className="flex flex-col gap-8">
          <ToolPlayer tool={tool} />

          {/* Article */}
          <article className="rounded-2xl border border-white/5 bg-bg-card p-6">
            <h2 className="mb-4 text-2xl font-bold text-white">
              {tool.title}: how it works &amp; tips
            </h2>
            <Article markdown={tool.article} />
          </article>

          {/* FAQ */}
          <section className="rounded-2xl border border-white/5 bg-bg-card p-6">
            <h2 className="mb-4 text-2xl font-bold text-white">
              Frequently asked questions
            </h2>
            <div className="divide-y divide-white/5">
              {tool.faqs.map((f) => (
                <details key={f.q} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-slate-100">
                    {f.q}
                    <span className="text-neon-cyan transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-slate-400">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="flex flex-col gap-6">
          <AdSlot placement="sidebar" />
          <div className="rounded-2xl border border-white/5 bg-bg-card p-5">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400">
              You might also like
            </h3>
            <div className="flex flex-col gap-3">
              {related.map((t) => (
                <Link
                  key={t.slug}
                  href={`/play/${t.slug}`}
                  className="flex items-center gap-3 rounded-xl bg-bg-soft p-3 transition hover:bg-bg-hover"
                >
                  <span className="text-2xl">{t.emoji}</span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-100">
                      {t.title}
                    </div>
                    <div className="text-xs text-slate-500">{t.category}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
          <AdSlot placement="sidebar" />
        </aside>
      </div>

      {/* Related grid at bottom */}
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-bold text-white">More to play</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </div>
      </section>
    </div>
  );
}
