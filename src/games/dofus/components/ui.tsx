"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Two or three exclusive choices kept in the page's state (roll, mode…): the same framed control as `Segmented`, made of buttons. */
export function SegmentedButtons<T extends string>({ label, items, value, onChange, className }: { label: string; items: { id: T; label: string; icon?: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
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
          {i.icon ? <span className="flex flex-col items-center gap-0.5 py-1 text-xs min-[420px]:flex-row min-[420px]:justify-center min-[420px]:gap-1.5 min-[420px]:text-sm">{i.icon}{i.label}</span> : i.label}
        </button>
      ))}
    </div>
  );
}

export type ClassOpt = { slug: string; name: string; img: string };

/** The classes as icons to tap (one choice): a framed grid, the chosen one ringed in the game's colour. */
export function ClassPicker({ label, classes, value, onChange, allowNone, noneLabel, names }: { label: string; classes: ClassOpt[]; value: string; onChange: (slug: string) => void; allowNone?: boolean; noneLabel?: string; /** Writes the name under each icon. */ names?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid grid-cols-5 gap-1.5", names ? "sm:grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))]" : "min-[420px]:grid-cols-7 sm:grid-cols-10")}>
      {allowNone && (
        <button type="button" role="radio" aria-checked={value === ""} onClick={() => onChange("")} className={cn("grid min-h-11 place-items-center rounded-lg border px-1 text-[11px] leading-tight text-muted-foreground", value === "" ? "border-brand bg-brand/10 text-foreground" : "border-border hover:border-brand/50")}>
          {noneLabel}
        </button>
      )}
      {classes.map((c) => (
        <button key={c.slug} type="button" role="radio" aria-checked={value === c.slug} aria-label={c.name} title={c.name} onClick={() => onChange(c.slug)} className={cn("grid place-items-center rounded-lg border transition-colors", names ? "px-0.5 py-1" : "aspect-square p-1", value === c.slug ? "border-brand bg-brand/15 ring-1 ring-brand" : "border-border bg-background hover:border-brand/50")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.img} alt="" width={40} height={40} loading="lazy" className="size-full max-h-10 max-w-10 object-contain" />
          {names && <span className="w-full truncate text-center text-[10px] leading-tight tracking-tighter min-[420px]:tracking-tight sm:text-[11px] sm:tracking-normal">{c.name}</span>}
        </button>
      ))}
    </div>
  );
}

/** A class shown as a chip (icon + name) that opens its picker: keeps a screen short once the choice is made. */
export function ClassChip({ cls, empty, action, onClick, expanded }: { cls?: ClassOpt; empty: string; action: string; onClick: () => void; expanded: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={expanded} className="flex h-12 w-full items-center gap-3 rounded-lg border border-border bg-background px-3 text-left hover:border-brand/50">
      {cls ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cls.img} alt="" width={32} height={32} className="size-8 object-contain" />
      ) : (
        <span className="size-8 rounded-md border border-dashed border-border" aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate font-medium">{cls ? cls.name : empty}</span>
      <span className="text-xs font-semibold text-info-text">{action}</span>
    </button>
  );
}
