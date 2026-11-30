"use client";

import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ */
/*  AdSlot                                                              */
/*  Renders an ad only when ad env vars are configured. Supports:       */
/*   • Google AdSense  (NEXT_PUBLIC_ADSENSE_ID)                          */
/*   • Generic networks like Adsterra / Monetag / PropellerAds          */
/*       (NEXT_PUBLIC_AD_SCRIPT_URL — a container/script URL)           */
/*  When neither is set, a tasteful placeholder is shown in dev and     */
/*  nothing in production, so the layout never breaks.                  */
/* ------------------------------------------------------------------ */

const ADSENSE_ID = process.env.NEXT_PUBLIC_ADSENSE_ID || "";
const AD_SCRIPT_URL = process.env.NEXT_PUBLIC_AD_SCRIPT_URL || "";
const AD_ENABLED = Boolean(ADSENSE_ID || AD_SCRIPT_URL);

export type AdPlacement = "top-banner" | "sidebar" | "in-article" | "interstitial";

interface AdSlotProps {
  placement: AdPlacement;
  /** AdSense ad-slot id (data-ad-slot). Optional; falls back to auto. */
  adSlotId?: string;
  className?: string;
}

const SIZES: Record<AdPlacement, string> = {
  "top-banner": "min-h-[90px] w-full",
  sidebar: "min-h-[250px] w-full",
  "in-article": "min-h-[250px] w-full",
  interstitial: "min-h-[250px] w-full",
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/** Load the AdSense library once. */
function useAdSenseLoader() {
  useEffect(() => {
    if (!ADSENSE_ID) return;
    const id = "adsbygoogle-js";
    if (document.getElementById(id)) return;
    const s = document.createElement("script");
    s.id = id;
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      ADSENSE_ID
    )}`;
    document.head.appendChild(s);
  }, []);
}

function AdSenseUnit({
  placement,
  adSlotId,
}: {
  placement: AdPlacement;
  adSlotId?: string;
}) {
  const ref = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  useEffect(() => {
    if (pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* ad blocker or not ready — ignore */
    }
  }, []);

  return (
    <ins
      ref={ref}
      className="adsbygoogle block"
      style={{ display: "block", width: "100%" }}
      data-ad-client={ADSENSE_ID}
      {...(adSlotId ? { "data-ad-slot": adSlotId } : {})}
      data-ad-format={placement === "sidebar" ? "rectangle" : "auto"}
      data-full-width-responsive="true"
      aria-hidden="true"
    />
  );
}

/** Generic network: inject the provided script into a scoped container. */
function GenericAdUnit() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host || !AD_SCRIPT_URL) return;
    // Avoid duplicate injection on re-render.
    if (host.dataset.loaded === "1") return;
    host.dataset.loaded = "1";
    const s = document.createElement("script");
    s.src = AD_SCRIPT_URL;
    s.async = true;
    host.appendChild(s);
  }, []);
  return <div ref={ref} className="w-full" />;
}

export default function AdSlot({
  placement,
  adSlotId,
  className = "",
}: AdSlotProps) {
  const [mounted, setMounted] = useState(false);
  useAdSenseLoader();
  useEffect(() => setMounted(true), []);

  const base = `relative overflow-hidden rounded-xl ${SIZES[placement]} ${className}`;

  // Not configured: dev placeholder so the author can see the slot; nothing in prod.
  if (!AD_ENABLED) {
    if (process.env.NODE_ENV === "production") return null;
    return (
      <div
        className={`${base} flex items-center justify-center border border-dashed border-white/10 bg-white/[0.02] text-xs uppercase tracking-widest text-slate-600`}
        aria-hidden="true"
      >
        Ad · {placement}
      </div>
    );
  }

  // Render container; children only after mount to keep SSR clean.
  return (
    <div className={base} aria-label="Advertisement">
      {mounted &&
        (ADSENSE_ID ? (
          <AdSenseUnit placement={placement} adSlotId={adSlotId} />
        ) : (
          <GenericAdUnit />
        ))}
    </div>
  );
}

/** Convenience: site-wide popunder/zone script (Monetag/Adsterra). */
export function AdPopunder() {
  const url = process.env.NEXT_PUBLIC_AD_POPUNDER_URL || "";
  useEffect(() => {
    if (!url) return;
    const id = "ad-popunder";
    if (document.getElementById(id)) return;
    const s = document.createElement("script");
    s.id = id;
    s.src = url;
    s.async = true;
    document.body.appendChild(s);
  }, [url]);
  return null;
}
