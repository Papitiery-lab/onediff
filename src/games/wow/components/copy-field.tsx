"use client";
import { useState } from "react";

/** A read-only text (a talent import string) with a button that copies it. */
export function CopyField({ value, copy, copied, label, compact = false }: { value: string; copy: string; copied: string; label: string; compact?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-stretch gap-2">
      {!compact && <input readOnly value={value} aria-label={label} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 truncate rounded-lg border border-border bg-background/50 px-3 py-2 font-mono text-xs" />}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 1800);
          } catch {
            /* the field is selected on focus: the player can copy by hand */
          }
        }}
        className="btn-press shrink-0 rounded-lg bg-brand px-3 py-2 text-sm font-bold text-on-brand"
      >
        {done ? copied : copy}
      </button>
    </div>
  );
}
