/**
 * Resolve the canonical site URL in priority order:
 *   1. NEXT_PUBLIC_SITE_URL           — set this to override (recommended in prod)
 *   2. VERCEL_PROJECT_PRODUCTION_URL  — auto-provided by Vercel at build time
 *      (the stable production domain, e.g. "playforge-hub.vercel.app")
 *   3. http://localhost:3000          — local dev fallback
 *
 * This means the live sitemap / robots / canonical tags are correct on Vercel
 * even without any manual configuration.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd.replace(/\/$/, "")}`;

  return "http://localhost:3000";
}

/**
 * Central site configuration. Edit the display values here; the URL comes from env.
 */
export const site = {
  name: "PlayForge",
  tagline: "Fresh mini-games & handy web tools — a new one every day.",
  description:
    "PlayForge is a fast, free portal of addictive browser mini-games and genuinely useful client-side tools. No installs, no sign-ups — just play. A brand-new game or tool ships automatically every single day.",
  url: resolveSiteUrl(),
  locale: "en_US",
  twitter: "@playforge",
  themeColor: "#0a0a0f",
} as const;

export type Site = typeof site;
