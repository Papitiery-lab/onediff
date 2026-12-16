"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The id of a YouTube video link (watch, youtu.be, shorts, live), or null. */
export function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1);
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = url.pathname === "/watch" ? url.searchParams.get("v") : (url.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1] ?? null);
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Start time of a YouTube link in seconds ("t=90", "t=1m30s"), or null. */
export function youtubeStart(url: URL): number | null {
  const t = url.searchParams.get("t") ?? url.searchParams.get("start");
  if (!t) return null;
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!m) return null;
  const s = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return s > 0 ? s : null;
}

/** True when the site runs as the installed app (Windows, phone) rather than in a browser tab. */
const isApp = () =>
  ["standalone", "window-controls-overlay", "minimal-ui", "fullscreen"].some((m) => matchMedia(`(display-mode: ${m})`).matches) ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * Links to other sites (Twitch, sources…) always open in a new window. In the installed apps
 * (Windows, phone) a plain link to another origin would load inside the app's own window; a new window
 * hands it to the browser. Same-site links, mailto:/tel: and links that already set a target are left alone.
 *
 * YouTube videos play in the 1DIFF player (/lecteur) wherever the link comes from: the installed app
 * hands outside links to the browser it was installed with, which is not always the default one, so
 * videos stay inside 1DIFF (same window in the app, new tab in a browser). A link marked
 * `data-direct` (the player's own "Watch on YouTube") still goes to YouTube.
 */
export function ExternalLinks() {
  const router = useRouter();
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(a.href, location.href);
      } catch {
        return;
      }
      if ((url.protocol !== "http:" && url.protocol !== "https:") || url.origin === location.origin) return;
      const video = a.hasAttribute("data-direct") ? null : youtubeId(url);
      if (video) {
        e.preventDefault();
        const start = youtubeStart(url);
        const prefix = document.documentElement.lang === "en" ? "/en" : "";
        const player = `${prefix}/lecteur/${video}${start ? `?t=${start}` : ""}`;
        if (isApp()) router.push(player);
        else window.open(player, "_blank", "noopener");
        return;
      }
      if (a.target) return;
      e.preventDefault();
      window.open(url.href, "_blank", "noopener,noreferrer");
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [router]);
  return null;
}
