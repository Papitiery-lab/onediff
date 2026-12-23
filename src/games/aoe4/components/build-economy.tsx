import { formatSeconds } from "@/games/aoe4/aoe4guides/rich-text";
import type { EcoPoint } from "@/games/aoe4/builds/economy";

const W = 640;
const H = 180;
const PAD = { l: 26, r: 10, t: 16, b: 22 };
const SERIES = [
  ["food", "stroke-res-food", "bg-res-food"],
  ["wood", "stroke-res-wood", "bg-res-wood"],
  ["gold", "stroke-res-gold", "bg-res-gold"],
  ["stone", "stroke-res-stone", "bg-res-stone"],
] as const;

/**
 * The frieze of a build (Martin, 23/12): villagers on each resource over time, read from the steps, with a mark at
 * each age the build reaches. A drawing only: the same numbers are in the steps table below.
 */
export function BuildEconomy({ points, ages, labels, title }: {
  points: EcoPoint[]; ages: { label: string; t: number }[]; labels: Record<"food" | "wood" | "gold" | "stone", string>; title: string;
}) {
  if (!points.length) return null;
  const end = Math.max(points.at(-1)!.t, ...ages.map((a) => a.t), 60);
  const top = Math.max(4, ...points.flatMap((p) => [p.food, p.wood, p.gold, p.stone]));
  const x = (t: number) => PAD.l + (t / end) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const used = SERIES.filter(([k]) => points.some((p) => p[k] > 0));
  // A count holds until the next step changes it: steps, not slopes.
  const path = (k: (typeof SERIES)[number][0]) => points.map((p, i) => (i === 0 ? `M${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}` : `H${x(p.t).toFixed(1)}V${y(p[k]).toFixed(1)}`)).join("") + `H${x(end).toFixed(1)}`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round((end * f) / 30) * 30).filter((t, i, a) => a.indexOf(t) === i);
  return (
    <figure className="space-y-2 rounded-xl border border-border bg-card p-3 sm:p-4">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="font-semibold">{title}</span>
        {used.map(([k, , swatch]) => (
          <span key={k} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span aria-hidden className={`inline-block size-2.5 ${swatch}`} />
            {labels[k]}
          </span>
        ))}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        {[0, top / 2, top].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
            <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">{Math.round(v)}</text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - 6} textAnchor={t === 0 ? "start" : t >= end ? "end" : "middle"} className="fill-muted-foreground text-[11px] tabular-nums">{formatSeconds(t)}</text>
        ))}
        {ages.map((a) => (
          <g key={a.label}>
            <line x1={x(a.t)} x2={x(a.t)} y1={PAD.t - 2} y2={H - PAD.b} className="stroke-brand" strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={x(a.t)} y={10} textAnchor={x(a.t) > W - 60 ? "end" : "middle"} className="fill-brand-text text-[11px] font-semibold">{a.label}</text>
          </g>
        ))}
        {used.map(([k, stroke]) => (
          <path key={k} d={path(k)} fill="none" className={stroke} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        ))}
      </svg>
    </figure>
  );
}
