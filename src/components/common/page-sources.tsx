"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Notes about where a page's data comes from. They are not shown in the page:
 * they go into the "Sources" panel of the footer. `summary` replaces the panel's
 * closed label when an attribution must stay visible (e.g. Liquipedia, CC BY-SA).
 */
export function PageSources({ children, summary }: { children?: React.ReactNode; summary?: React.ReactNode }) {
  const [targets, setTargets] = useState<{ list: Element | null; summary: Element | null } | null>(null);
  useEffect(() => {
    // The footer is in the root layout, so it exists once the page has mounted.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTargets({ list: document.getElementById("page-sources"), summary: document.getElementById("page-sources-summary") });
  }, []);
  if (!targets) return null;
  return (
    <>
      {children && targets.list && createPortal(<li>{children}</li>, targets.list)}
      {summary && targets.summary && createPortal(<span className="ml-1">· {summary}</span>, targets.summary)}
    </>
  );
}
