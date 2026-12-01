import { ImageResponse } from "next/og";
import { getToolBySlug } from "@/tools/registry";
import { site } from "@/lib/site";

/*
 * On-demand Open Graph image: /api/og?slug=<tool-slug>
 *
 * Rendered as a 1200×630 social preview card used by the per-tool openGraph /
 * twitter metadata. A nice preview card measurably lifts click-through when a
 * link is shared on X, WhatsApp, Discord, iMessage, etc.
 *
 * IMPORTANT (why a route handler, not an `opengraph-image` file):
 *   The file convention is prerendered at build time, which fails on Windows
 *   (Satori font loading via file://). As a `force-dynamic` route handler this
 *   code only ever runs on Vercel's edge at request time, so the local build
 *   never touches it. We also use no custom font — Satori's built-in font
 *   avoids any file:// fetch.
 */
export const runtime = "edge";
export const dynamic = "force-dynamic";

const WIDTH = 1200;
const HEIGHT = 630;

export function GET(req: Request): Response {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug") ?? "";
  const tool = getToolBySlug(slug);

  // Fallback card for the homepage / unknown slugs.
  const emoji = tool?.emoji ?? "🎮";
  const title = tool?.title ?? site.name;
  const subtitle =
    tool?.description ??
    "Fresh mini-games & handy web tools — a new one every day.";
  const category = tool?.category ?? "Play";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "linear-gradient(135deg, #0a0a0f 0%, #11111b 55%, #1a1030 100%)",
          padding: "64px 72px",
          fontFamily: "sans-serif",
          color: "#ffffff",
        }}
      >
        {/* Top row: brand + category pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: "-0.5px",
            }}
          >
            <span
              style={{
                display: "flex",
                width: 56,
                height: 56,
                marginRight: 18,
                borderRadius: 16,
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(135deg, #22d3ee, #a855f7)",
                fontSize: 32,
              }}
            >
              ▶
            </span>
            {site.name}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              fontWeight: 700,
              padding: "10px 26px",
              borderRadius: 999,
              background: "rgba(168,85,247,0.18)",
              border: "1px solid rgba(168,85,247,0.45)",
              color: "#d8b4fe",
            }}
          >
            {category}
          </div>
        </div>

        {/* Center: big emoji + title */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 128, marginBottom: 8 }}>
            {emoji}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-1.5px",
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 34,
              lineHeight: 1.3,
              marginTop: 22,
              maxWidth: 1000,
              color: "#cbd5e1",
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom: call to action */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            fontSize: 30,
            fontWeight: 700,
            color: "#67e8f9",
          }}
        >
          Play free in your browser · no download
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
    }
  );
}
