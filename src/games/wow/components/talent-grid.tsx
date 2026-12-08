"use client";

import { useMemo, useState } from "react";
import type { TalentNode } from "@/games/wow/blizzard";

export type Tone = "off" | "on" | "a" | "b";
const RING: Record<Tone, string> = {
  off: "border-border opacity-45 grayscale",
  on: "border-brand shadow-[0_0_8px] shadow-brand/60",
  a: "border-info shadow-[0_0_8px] shadow-info/60",
  b: "border-danger shadow-[0_0_8px] shadow-danger/60",
};
const LINE: Record<Tone, string> = { off: "var(--border)", on: "var(--brand)", a: "var(--info)", b: "var(--danger)" };

/**
 * One talent tree: every node at its place with the spell icon, the links between nodes, the chosen ones lit.
 * Tap or hover a node to read its name and text below the tree (a phone has no hover). With `onToggle` a tap also lights or clears the node.
 */
export function TalentGrid({ title, nodes, tones, onToggle, hint }: { title: string; nodes: TalentNode[]; tones: Record<number, Tone>; onToggle?: (n: TalentNode) => void; hint?: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const g = useMemo(() => {
    const idx = (vs: number[]) => new Map([...new Set(vs)].sort((a, b) => a - b).map((v, i) => [v, i]));
    const rows = idx(nodes.map((n) => n.row));
    const cols = idx(nodes.map((n) => n.col));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return { rows, cols, byId };
  }, [nodes]);
  if (nodes.length === 0) return null;
  const w = 100 / g.cols.size;
  const cx = (n: TalentNode) => g.cols.get(n.col)! * w + w * 0.5;
  const cy = (n: TalentNode) => (g.rows.get(n.row)! / g.rows.size) * 100 + 50 / g.rows.size;
  const picked = sel != null ? g.byId.get(sel) : null;
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h3>
      <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: `${g.cols.size} / ${g.rows.size}` }}>
        <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {nodes.flatMap((n) =>
            n.unlocks.flatMap((id) => {
              const m = g.byId.get(id);
              if (!m) return [];
              const lit = tones[n.id] !== "off" && tones[m.id] !== "off";
              return [<line key={`${n.id}-${id}`} x1={cx(n)} y1={cy(n)} x2={cx(m)} y2={cy(m)} stroke={lit ? LINE[tones[m.id]] : LINE.off} strokeWidth={lit ? 2.2 : 1.4} strokeOpacity={lit ? 0.9 : 0.5} vectorEffect="non-scaling-stroke" />];
            }),
          )}
        </svg>
        {nodes.map((n) => {
          const tone = tones[n.id] ?? "off";
          return (
            <button
              key={n.id}
              type="button"
              aria-label={n.names.join(" / ")}
              aria-pressed={onToggle ? tone !== "off" : undefined}
              title={n.names.join(" / ")}
              onClick={() => {
                setSel(n.id);
                onToggle?.(n);
              }}
              className={`absolute flex items-center justify-center overflow-hidden border-2 bg-card transition active:scale-90 ${n.choice ? "rounded-md" : "rounded-full"} ${RING[tone]} ${sel === n.id ? "ring-2 ring-foreground" : ""}`}
              style={{ left: `${g.cols.get(n.col)! * w + w * 0.1}%`, top: `${(g.rows.get(n.row)! / g.rows.size) * 100 + (100 / g.rows.size) * 0.1}%`, width: `${w * 0.8}%`, aspectRatio: "1 / 1" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard CDN spell icon */}
              {n.icon ? <img src={n.icon} alt="" className="size-full object-cover" loading="lazy" draggable={false} /> : null}
              {tone !== "off" && n.max > 1 && <span className="absolute right-0 bottom-0 rounded-tl bg-black/75 px-0.5 text-[9px] leading-tight font-bold text-white">{n.max}</span>}
            </button>
          );
        })}
      </div>
      {picked ? (
        <div className="mt-3 space-y-2 rounded-lg border border-border bg-background/60 p-3 text-sm" aria-live="polite">
          {picked.talents.map((x) => (
            <div key={x.id} className="flex gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard CDN spell icon */}
              {x.icon ? <img src={x.icon} alt="" width={36} height={36} className="size-9 shrink-0 rounded-md border border-border" /> : null}
              <div className="min-w-0">
                <p className="font-semibold">{x.name}</p>
                {x.desc && <p className="text-xs text-muted-foreground">{x.desc}</p>}
              </div>
            </div>
          ))}
        </div>
      ) : hint ? (
        <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
