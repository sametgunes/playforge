"use client";

import { useEffect, useState } from "react";

/* ------------------------------------------------------------------ */
/*  Registers the service worker and offers an "Install app" button.    */
/* ------------------------------------------------------------------ */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function PwaManager() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [installed, setInstalled] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  // Register the service worker (production only — avoids dev caching headaches).
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    ) {
      return;
    }
    const onLoad = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* registration failed — site still works, just not offline */
      });
    };
    window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, []);

  // Capture the install prompt (Chrome/Android/desktop).
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Detect iOS Safari (no beforeinstallprompt) & not already standalone.
    const ua = window.navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // iOS Safari exposes navigator.standalone
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    if (isIos && !isStandalone) setIosHint(true);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  };

  if (installed) return null;

  // Android/Chrome/desktop: one-tap install button.
  if (deferred) {
    return (
      <button
        type="button"
        onClick={install}
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple px-5 py-3 text-sm font-semibold text-bg shadow-glow-purple transition hover:brightness-110"
        aria-label="Install PlayForge app"
      >
        📲 Install app
      </button>
    );
  }

  // iOS: can't auto-prompt — show a dismissible hint.
  if (iosHint) {
    return (
      <div className="fixed bottom-4 left-1/2 z-50 flex max-w-xs -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/10 bg-bg-card/95 px-4 py-3 text-xs text-slate-200 shadow-lg backdrop-blur">
        <span className="text-lg">📲</span>
        <span>
          Install this app: tap <strong>Share</strong> then{" "}
          <strong>Add to Home Screen</strong>.
        </span>
        <button
          type="button"
          onClick={() => setIosHint(false)}
          className="ml-1 text-slate-400 hover:text-white"
          aria-label="Dismiss"
        >
          ✕
        </button>
      </div>
    );
  }

  return null;
}
