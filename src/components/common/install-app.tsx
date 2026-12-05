"use client";

import { Download, Share } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/** The browser's install event (Chrome, Edge, Android). Not in the DOM typings yet. */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** iPhone/iPad Safari has no install event: the visitor adds the site from the Share menu. */
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * Registers the service worker (production only, so `next dev` keeps hot reload) and offers
 * « Installer l'appli » where the browser allows it. Hidden once 1DIFF runs as an app.
 */
export function InstallApp() {
  const t = useTranslations("InstallApp");
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
    if (isStandalone()) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    // Read once on mount: the user agent never changes while the page is open.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIos(isIos());
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (prompt) {
    return (
      <button
        type="button"
        onClick={async () => {
          await prompt.prompt();
          await prompt.userChoice;
          setPrompt(null);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-medium text-foreground hover:bg-muted"
      >
        <Download className="size-3.5" aria-hidden />
        {t("install")}
      </button>
    );
  }

  if (ios) {
    return (
      <div>
        <button
          type="button"
          aria-expanded={showIosHelp}
          onClick={() => setShowIosHelp((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-medium text-foreground hover:bg-muted"
        >
          <Download className="size-3.5" aria-hidden />
          {t("install")}
        </button>
        {showIosHelp && (
          <p className="mt-2 flex items-center gap-1">
            {t.rich("iosHelp", { share: () => <Share className="inline size-3.5" aria-label={t("share")} /> })}
          </p>
        )}
      </div>
    );
  }

  return null;
}
