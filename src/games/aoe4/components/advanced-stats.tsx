"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";

const KEY = "1diff.analyse.avancee";
const EVENT = "1diff-analyse-avancee";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const stored = () => localStorage.getItem(KEY) === "1";

/**
 * "Advanced stats" on demand (Martin, 06/12): the synthesis first, and every detailed tab behind
 * a switch, remembered on this device. A link to a precise tab (?vue=…) opens it whatever the choice.
 */
export function AdvancedStats({ forceOpen, title, hint, show, hide, children }: { forceOpen: boolean; title: string; hint: string; show: string; hide: string; children: ReactNode }) {
  // The stored choice; on the server (and the first paint) closed unless a tab was asked for.
  const remembered = useSyncExternalStore(subscribe, stored, () => false);
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? (forceOpen || remembered);
  const toggle = () => {
    setChoice(!open);
    localStorage.setItem(KEY, open ? "0" : "1");
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <section aria-labelledby="stats-avancees" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div>
          <h2 id="stats-avancees" className="text-base font-semibold">
            {title}
          </h2>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={open}
          aria-controls="stats-avancees-contenu"
          onClick={toggle}
          className="inline-flex min-h-10 items-center gap-2.5 rounded-lg border border-border px-3 text-sm font-medium hover:border-foreground"
        >
          <span aria-hidden="true" className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors ${open ? "bg-brand" : "bg-muted"}`}>
            <span className={`absolute top-0.5 left-0 size-4 rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${open ? "translate-x-[18px]" : "translate-x-0.5"}`} />
          </span>
          {open ? hide : show}
        </button>
      </div>
      <div id="stats-avancees-contenu" hidden={!open} className="space-y-8">
        {children}
      </div>
    </section>
  );
}
