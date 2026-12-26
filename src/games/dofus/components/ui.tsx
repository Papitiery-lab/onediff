"use client";

import { cn } from "@/lib/utils";

/** Two or three exclusive choices kept in the page's state (roll, mode…): the same framed control as `Segmented`, made of buttons. */
export function SegmentedButtons<T extends string>({ label, items, value, onChange, className }: { label: string; items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex w-full rounded-xl border border-border bg-card/60 p-1", className)}>
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-pressed={value === i.id}
          onClick={() => onChange(i.id)}
          className={cn("min-h-10 flex-1 rounded-lg px-3 text-sm transition-colors", value === i.id ? "bg-background font-semibold shadow-[inset_0_-2px_0_var(--band-accent,var(--brand))]" : "text-muted-foreground hover:text-foreground")}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}
