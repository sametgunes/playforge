/**
 * Central site configuration. Edit the display values here; URLs come from env.
 */
export const site = {
  name: "PlayForge",
  tagline: "Fresh mini-games & handy web tools — a new one every day.",
  description:
    "PlayForge is a fast, free portal of addictive browser mini-games and genuinely useful client-side tools. No installs, no sign-ups — just play. A brand-new game or tool ships automatically every single day.",
  // Falls back to localhost for local dev; set NEXT_PUBLIC_SITE_URL in production.
  url:
    (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
      /\/$/,
      ""
    ),
  locale: "en_US",
  twitter: "@playforge",
  themeColor: "#0a0a0f",
} as const;

export type Site = typeof site;
