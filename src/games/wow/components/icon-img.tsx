"use client";
/* eslint-disable @next/next/no-img-element -- Blizzard CDN icons */
import { useState } from "react";

/** An icon that never leaves an empty square: when the picture does not load, a badge with the initials takes its place. The name stays in the tooltip. */
export function IconImg({ src, label, short, size, className = "" }: { src: string | null; label: string; short: string; size: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <span title={label} aria-label={label} role="img" style={{ width: size, height: size, fontSize: Math.max(12, size * 0.36) }} className={`inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-muted font-bold text-muted-foreground ${className}`}>
        {short}
      </span>
    );
  return <img src={src} alt={label} title={label} width={size} height={size} className={`shrink-0 rounded-md ${className}`} onError={() => setFailed(true)} />;
}
