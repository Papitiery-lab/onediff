"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { TalentNode } from "@/games/wow/blizzard";

type Labels = { classTree: string; specTree: string; reset: string; points: string; share: string; copied: string; hint: string };

function layout(nodes: TalentNode[]) {
  const idx = (vs: number[]) => new Map([...new Set(vs)].sort((a, b) => a - b).map((v, i) => [v, i]));
  return { rows: idx(nodes.map((n) => n.row)), cols: idx(nodes.map((n) => n.col)) };
}

function Grid({ title, nodes, on, toggle }: { title: string; nodes: TalentNode[]; on: Set<number>; toggle: (n: TalentNode) => void }) {
  const { rows, cols } = useMemo(() => layout(nodes), [nodes]);
  if (nodes.length === 0) return null;
  const w = 100 / cols.size;
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h3>
      <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: `${cols.size} / ${rows.size}` }}>
        {nodes.map((n) => {
          const lit = on.has(n.id);
          return (
            <button
              key={n.id}
              type="button"
              aria-pressed={lit}
              aria-label={n.names.join(" / ")}
              title={n.names.join(" / ")}
              onClick={() => toggle(n)}
              className={`absolute flex items-center justify-center border text-[10px] font-bold transition active:scale-90 ${n.choice ? "rotate-45 rounded-md" : "rounded-full"} ${lit ? "border-brand bg-brand/80 text-black shadow-[0_0_8px] shadow-brand/60" : "border-border bg-muted/40 text-transparent hover:border-brand"}`}
              style={{ left: `${cols.get(n.col)! * w + w * 0.1}%`, top: `${(rows.get(n.row)! / rows.size) * 100 + (w * cols.size) / rows.size * 0.1}%`, width: `${w * 0.8}%`, aspectRatio: "1 / 1" }}
            />
          );
        })}
      </div>
    </div>
  );
}

/** Talent simulator: click a node to light or clear it, count the points, start from a real build. Nothing is saved; the link keeps the choice. */
export function TalentSim({ classNodes, specNodes, initial, labels }: { classNodes: TalentNode[]; specNodes: TalentNode[]; initial: number[]; labels: Labels }) {
  const [on, setOn] = useState<Set<number>>(() => new Set(initial));
  const [copied, setCopied] = useState(false);
  const toggle = (n: TalentNode) =>
    setOn((prev) => {
      const next = new Set(prev);
      if (next.has(n.id)) next.delete(n.id);
      else next.add(n.id);
      return next;
    });
  const count = (nodes: TalentNode[]) => nodes.filter((n) => on.has(n.id)).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="score rounded-lg border border-border bg-card px-3 py-2">
          {labels.classTree} {count(classNodes)} · {labels.specTree} {count(specNodes)}
        </span>
        <button type="button" onClick={() => setOn(new Set())} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 hover:border-brand">
          <RotateCcw className="size-4" aria-hidden /> {labels.reset}
        </button>
        <button
          type="button"
          onClick={() => {
            const url = new URL(window.location.href);
            url.searchParams.set("n", [...on].join("."));
            navigator.clipboard?.writeText(url.toString());
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 hover:border-brand"
        >
          {copied ? labels.copied : labels.share}
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{labels.hint}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Grid title={labels.classTree} nodes={classNodes} on={on} toggle={toggle} />
        <Grid title={labels.specTree} nodes={specNodes} on={on} toggle={toggle} />
      </div>
    </div>
  );
}
