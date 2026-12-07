"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import type { TalentNode } from "@/games/wow/blizzard";
import { TalentGrid, type Tone } from "@/games/wow/components/talent-grid";

type Labels = { classTree: string; specTree: string; reset: string; points: string; share: string; copied: string; hint: string };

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
  const tones = (nodes: TalentNode[]) => Object.fromEntries(nodes.map((n) => [n.id, on.has(n.id) ? "on" : "off"])) as Record<number, Tone>;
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
        <TalentGrid title={labels.classTree} nodes={classNodes} tones={tones(classNodes)} onToggle={toggle} />
        <TalentGrid title={labels.specTree} nodes={specNodes} tones={tones(specNodes)} onToggle={toggle} />
      </div>
    </div>
  );
}
