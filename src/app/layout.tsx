import type { Metadata, Viewport } from "next";
import "./globals.css";
import { site } from "@/lib/site";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { AdPopunder } from "@/components/AdSlot";
import PwaManager from "@/components/PwaManager";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  // PWA / installable-app metadata (manifest link is auto-added from manifest.ts).
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: site.name,
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  keywords: [
    "free online games",
    "mini games",
    "browser games",
    "web tools",
    "no download games",
    "html5 games",
  ],
  openGraph: {
    type: "website",
    locale: site.locale,
    // Signals the major audiences this English site targets (content itself is English).
    alternateLocale: ["es_ES", "pt_BR", "de_DE", "fr_FR"],
    url: site.url,
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: [
      { url: `${site.url}/api/og`, width: 1200, height: 630, alt: site.name },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    creator: site.twitter,
    images: [`${site.url}/api/og`],
  },
  robots: { index: true, follow: true },
  alternates: {
    canonical: site.url,
    // English content served to every region/language → x-default is the correct
    // hreflang signal for a single-language global site.
    languages: { "x-default": site.url },
  },
};

export const viewport: Viewport = {
  themeColor: site.themeColor,
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Organization/WebSite JSON-LD for richer search presence.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: site.url,
    description: site.description,
    potentialAction: {
      "@type": "SearchAction",
      target: `${site.url}/?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <html lang="en">
      <body id="top">
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SiteHeader />
        <main className="container-page py-6">{children}</main>
        <SiteFooter />
        <AdPopunder />
        <PwaManager />
      </body>
    </html>
  );
}
