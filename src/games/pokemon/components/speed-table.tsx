"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { SpeedRow } from "../speed-tiers";
import { MonSprite } from "./marks";

export type SpeedLabels = {
  pokemon: string;
  none: string;
  max: string;
  plus: string;
  scarf: string;
  tailwind: string;
  mine: string;
  slower: string;
  tie: string;
  faster: string;
  usage: string;
};

/**
 * The Speed table of the most played Pokémon. A visitor types their own Speed to see who they outrun, and turns
 * Tailwind on (every Speed doubles). Names are given ready written so the page needs no message namespace.
 */
export function SpeedTable({ rows, names, labels }: { rows: SpeedRow[]; names: Record<string, string>; labels: SpeedLabels }) {
  const [mine, setMine] = useState("");
  const [tail, setTail] = useState(false);
  const k = tail ? 2 : 1;
  const my = Number(mine) > 0 ? Number(mine) : null;
  const verdict = (v: number) => (my === null ? "" : my > v * k ? "text-success" : my === v * k ? "text-warning" : "text-danger");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          <span className="font-semibold">{labels.mine}</span>
          <input value={mine} onChange={(e) => setMine(e.target.value.replace(/\D/g, "").slice(0, 3))} inputMode="numeric" placeholder="150" className="h-10 w-24 rounded-lg border border-border bg-background px-3 font-mono tabular-nums" />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={tail} onChange={(e) => setTail(e.target.checked)} /> {labels.tailwind}
        </label>
        {my !== null && (
          <span className="flex flex-wrap gap-3 text-xs">
            <span className="text-success">■ {labels.faster}</span>
            <span className="text-warning">■ {labels.tie}</span>
            <span className="text-danger">■ {labels.slower}</span>
          </span>
        )}
      </div>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
            <tr>
              <th className="px-2 py-2 sm:px-3">{labels.pokemon}</th>
              <th className="px-1.5 py-2 text-right sm:px-3">{labels.none}</th>
              <th className="px-1.5 py-2 text-right sm:px-3">{labels.max}</th>
              <th className="px-1.5 py-2 text-right sm:px-3">{labels.plus}</th>
              <th className="px-1.5 py-2 text-right sm:px-3">{labels.scarf}</th>
              <th className="hidden px-3 py-2 text-right sm:table-cell">{labels.usage}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.species.id} className="border-t border-border">
                <td className="px-2 py-1.5 sm:px-3">
                  <span className="flex items-center gap-1.5 sm:gap-2">
                    <MonSprite species={r.species} size={32} />
                    <span className="font-semibold">{names[r.species.id] ?? r.species.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{r.base}</span>
                  </span>
                </td>
                {([r.none, r.max, r.plus, r.scarf] as const).map((v, i) => (
                  <td key={i} className={cn("px-1.5 py-1.5 text-right font-mono tabular-nums sm:px-3", verdict(v), i === 2 && "font-bold")}>{v * k}</td>
                ))}
                <td className="hidden px-3 py-1.5 text-right font-mono text-xs text-muted-foreground tabular-nums sm:table-cell">{r.usage.toLocaleString("en", { maximumFractionDigits: 1 })} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
