"use client";

import { useEffect } from "react";

/**
 * Links to other sites (YouTube, Twitch, sources…) always open in a new window. In the installed apps
 * (Windows, phone) a plain link to another origin would load inside the app's own window; a new window
 * hands it to the default browser. Same-site links, mailto:/tel: and links that already set a target are left alone.
 */
export function ExternalLinks() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target || a.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(a.href, location.href);
      } catch {
        return;
      }
      if ((url.protocol !== "http:" && url.protocol !== "https:") || url.origin === location.origin) return;
      e.preventDefault();
      window.open(url.href, "_blank", "noopener,noreferrer");
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
