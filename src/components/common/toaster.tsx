"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";

/** A short confirmation at the bottom of the screen ("Compte retiré"), so every action shows that it happened. */
const EVENT = "1diff:toast";

/** `action`: a button beside the text, such as "Annuler" after a deletion. The message then stays longer. */
export type ToastAction = { label: string; run: () => void };
type Detail = { text: string; action?: ToastAction; group?: string };

/** `group`: a message replaces the one before it of the same group, so that only the last change offers its way back. */
export function toast(text: string, action?: ToastAction, group?: string) {
  window.dispatchEvent(new CustomEvent<Detail>(EVENT, { detail: { text, action, group } }));
}

export function Toaster() {
  const [items, setItems] = useState<(Detail & { id: number })[]>([]);
  useEffect(() => {
    let n = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const on = (e: Event) => {
      const id = ++n;
      const detail = (e as CustomEvent<Detail>).detail;
      setItems((l) => [...l.filter((i) => !detail.group || i.group !== detail.group).slice(-2), { id, ...detail }]);
      const t = setTimeout(() => {
        setItems((l) => l.filter((i) => i.id !== id));
        timers.delete(t);
      }, detail.action ? 8000 : 2800);
      timers.add(t);
    };
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener(EVENT, on);
      timers.forEach(clearTimeout);
    };
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[var(--z-toast)] flex flex-col items-center gap-2 px-4 md:bottom-6">
      {items.map((i) => (
        <p
          key={i.id}
          className="flex animate-in items-center gap-2 rounded-xl border border-success/40 bg-popover px-4 py-2.5 text-sm font-medium text-popover-foreground shadow-xl fade-in slide-in-from-bottom-3 duration-200"
        >
          <Check className="size-4 text-success" aria-hidden />
          {i.text}
          {i.action && (
            <button type="button" onClick={() => { i.action!.run(); setItems((l) => l.filter((x) => x.id !== i.id)); }} className="pointer-events-auto -my-1 min-h-11 px-2 font-bold text-info-text underline underline-offset-2">
              {i.action.label}
            </button>
          )}
        </p>
      ))}
    </div>
  );
}
