"use client";

import { useState } from "react";

/* ------------------------------------------------------------------ */
/*  One-tap share.                                                      */
/*  - Mobile: native share sheet (navigator.share) → TikTok, WhatsApp, */
/*    Instagram, X, Messages, etc. This is how a casual visitor sends  */
/*    the game to a friend and becomes your free marketing.            */
/*  - Desktop / no share support: copy the link to the clipboard and   */
/*    show a short "Copied!" confirmation.                             */
/* ------------------------------------------------------------------ */

interface ShareButtonProps {
  /** Page title to share (usually the tool title). */
  title: string;
  /** Short hook text included in the share. */
  text: string;
  /** Optional explicit URL; defaults to the current page at runtime. */
  url?: string;
  /** Visual size — "sm" for inline header use. */
  className?: string;
}

export default function ShareButton({
  title,
  text,
  url,
  className = "",
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    // Resolve the URL on the client so it's always the real, canonical page.
    const shareUrl =
      url ?? (typeof window !== "undefined" ? window.location.href : "");

    // Preferred path: the OS share sheet (mobile + some desktops).
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch {
        // User dismissed the sheet, or share failed — fall through to copy.
      }
    }

    // Fallback: copy the link.
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        // Very old browsers.
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — nothing more we can safely do */
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      className={
        "flex-none rounded-full border border-white/10 bg-bg-soft px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-bg-hover " +
        className
      }
      aria-label={`Share ${title}`}
    >
      {copied ? "✅ Copied!" : "🔗 Share"}
    </button>
  );
}
