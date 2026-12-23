"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";

/** A short confirmation at the bottom of the screen ("Compte retiré"), so every action shows that it happened. */
const EVENT = "1diff:toast";

export function toast(text: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: text }));
}

export function Toaster() {
  const [items, setItems] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    let n = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const on = (e: Event) => {
      const id = ++n;
      setItems((l) => [...l.slice(-2), { id, text: (e as CustomEvent<string>).detail }]);
      const t = setTimeout(() => {
        setItems((l) => l.filter((i) => i.id !== id));
        timers.delete(t);
      }, 2800);
      timers.add(t);
    };
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener(EVENT, on);
      timers.forEach(clearTimeout);
    };
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[var(--z-toast)] flex flex-col items-center gap-2 px-4">
      {items.map((i) => (
        <p
          key={i.id}
          className="flex animate-in items-center gap-2 rounded-xl border border-success/40 bg-popover px-4 py-2.5 text-sm font-medium text-popover-foreground shadow-xl fade-in slide-in-from-bottom-3 duration-200"
        >
          <Check className="size-4 text-success" aria-hidden />
          {i.text}
        </p>
      ))}
    </div>
  );
}
