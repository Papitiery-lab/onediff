"use client";

import { useRef, useState } from "react";

export type FaceStep = { at: number; type: string; label: string };
export type FacePlayer = { name: string; civ: string; team: number; steps: FaceStep[]; ages: { feudal: number | null; castle: number | null } };

const FILTERS = [
  { id: "all", label: "Tout", test: () => true },
  { id: "Unit", label: "Unités", test: (s: FaceStep) => s.type === "Unit" },
  { id: "Building", label: "Bâtiments", test: (s: FaceStep) => s.type === "Building" },
  { id: "Upgrade", label: "Améliorations", test: (s: FaceStep) => s.type === "Upgrade" },
  { id: "Age", label: "Âges", test: (s: FaceStep) => s.type === "Age" },
] as const;

const BUCKET = 30;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

/** Every player's build side by side, by 30-second slices, with filters and jumps to key moments. */
export function BuildsFaceToFace({ players }: { players: FacePlayer[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const box = useRef<HTMLDivElement>(null);
  const test = FILTERS.find((f) => f.id === filter)!.test;
  const shown = players.map((p) => p.steps.filter(test));
  const last = Math.max(0, ...shown.flat().map((s) => s.at));
  const buckets = Array.from({ length: Math.floor(last / BUCKET) + 1 }, (_, i) => i * BUCKET).filter((b) =>
    shown.some((steps) => steps.some((s) => s.at >= b && s.at < b + BUCKET)),
  );

  const firstOf = (k: "feudal" | "castle") => {
    const ts = players.map((p) => p.ages[k]).filter((t): t is number => t !== null);
    return ts.length ? Math.min(...ts) : null;
  };
  const jumps = [
    { label: "Féodal", at: firstOf("feudal") },
    { label: "Château", at: firstOf("castle") },
    { label: "5:00", at: 300 },
    { label: "10:00", at: 600 },
  ].filter((j): j is { label: string; at: number } => j.at !== null);

  function jump(at: number) {
    const target = buckets.find((b) => b + BUCKET > at) ?? buckets[buckets.length - 1];
    const row = box.current?.querySelector<HTMLElement>(`[data-at="${target}"]`);
    if (row && box.current) box.current.scrollTo({ top: row.offsetTop - 40, behavior: "smooth" });
  }

  const chip = (active: boolean) =>
    `h-8 border px-3 text-sm ${active ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted"}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={chip(filter === f.id)}>
            {f.label}
          </button>
        ))}
        <span className="ml-auto flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground">Aller à</span>
          {jumps.map((j) => (
            <button key={j.label} type="button" onClick={() => jump(j.at)} className={chip(false)}>
              {j.label}
            </button>
          ))}
        </span>
      </div>
      <div ref={box} className="relative max-h-[28rem] overflow-auto border border-border">
        <table className="w-full min-w-[40rem] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-card">
            <tr>
              <th className="w-14 border-b border-border px-2 py-2 text-left font-normal text-muted-foreground">Temps</th>
              {players.map((p) => (
                <th key={p.name} className="border-b border-border px-2 py-2 text-left">
                  <span className="block">{p.name}</span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {p.civ} · équipe {p.team + 1}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr key={b} data-at={b} className="align-top odd:bg-muted/30">
                <td className="px-2 py-1.5 tabular-nums text-muted-foreground">{clock(b)}</td>
                {shown.map((steps, i) => (
                  <td key={i} className="px-2 py-1.5">
                    {steps
                      .filter((s) => s.at >= b && s.at < b + BUCKET)
                      .map((s, k) => (
                        <span key={k} className={`block ${s.type === "Age" ? "font-medium text-brand-text" : ""}`}>
                          {s.label}
                        </span>
                      ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
