"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

const RELOADED = "1diff-error-reload";

/** A page opened before a release asks for scripts that are gone: only a fresh load fixes it. */
function staleBuild(error: Error): boolean {
  return error.name === "ChunkLoadError" || /Loading chunk|Loading CSS chunk|dynamically imported module|Failed to find Server Action/i.test(error.message);
}

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("Error");
  useEffect(() => {
    const stale = staleBuild(error);
    try {
      const body = JSON.stringify({ m: `${error.name}: ${error.message}`, d: error.digest, p: window.location.pathname, stale });
      if (!navigator.sendBeacon?.("/api/client-error", body)) void fetch("/api/client-error", { method: "POST", body, keepalive: true }).catch(() => {});
      // Once per minute at most, so a page that keeps failing does not reload in a loop.
      const lastReload = Number(window.sessionStorage.getItem(RELOADED) ?? 0);
      if (stale && Date.now() - lastReload > 60_000) {
        window.sessionStorage.setItem(RELOADED, String(Date.now()));
        window.location.reload();
      }
    } catch {
      // Reporting must never break the error screen itself.
    }
  }, [error]);
  return (
    <section className="max-w-xl space-y-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">{t("heading")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      <button type="button" onClick={reset} className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
        {t("retry")}
      </button>
    </section>
  );
}
