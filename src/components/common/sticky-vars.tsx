"use client";

import { useEffect } from "react";

/**
 * Publishes the real height of the site header (`--header-h`, its 3 px band included) and of the game tabs bar
 * (`--tabs-h`) on <html>, so every sticky element sits exactly under them whatever the page, the account state
 * or the header's compact mode (audit 23/12: the tabs stuck 8 px too low). The CSS holds the same values as defaults.
 */
export function StickyVars() {
  useEffect(() => {
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>(".site-header");
    const set = () => {
      if (header) root.style.setProperty("--header-h", `${Math.round(header.getBoundingClientRect().height)}px`);
      const tabs = document.querySelector<HTMLElement>("[data-game-tabs]");
      if (tabs) root.style.setProperty("--tabs-h", `${Math.round(tabs.getBoundingClientRect().height)}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    if (header) ro.observe(header);
    // Game tabs come and go with the page: watch the body for them, and their size.
    const watch = () => {
      const tabs = document.querySelector<HTMLElement>("[data-game-tabs]");
      if (tabs) ro.observe(tabs);
      set();
    };
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });
    watch();
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
