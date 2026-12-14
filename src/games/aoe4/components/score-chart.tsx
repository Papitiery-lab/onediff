"use client";

import { useState } from "react";
import type { Curve, ScoreCurves } from "@/games/aoe4/analysis/scoreboard";
import { colorsFor } from "@/games/aoe4/analysis/player-colors";
import { cn } from "@/lib/utils";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

// One solid line and one colour per player, the game's own colours, the viewer in orange and thickest.

const W = 720;
const H = 240;
const PAD = { l: 52, r: 12, t: 12, b: 26 };

export type ScoreChartLabels = { metrics: Record<Curve, string>; note: string; aria: string };

/** Score, its parts and army value over time, one line per player. Pick the measure above. */
export function ScoreChart({
  curves,
  viewer,
  ages,
  labels,
  lang,
  initial = "total",
}: {
  curves: ScoreCurves;
  viewer: number;
  ages: { at: number; label: string }[];
  labels: ScoreChartLabels;
  lang: "fr" | "en";
  /** Measure shown first. */
  initial?: Curve;
}) {
  const metrics = (Object.keys(labels.metrics) as Curve[]).filter((m) => curves.players.some((p) => p[m].length));
  const [metric, setMetric] = useState<Curve>(initial);
  const [hover, setHover] = useState<number | null>(null);
  const times = curves.timestamps;
  if (times.length < 2) return null;
  const fmt = (v: number) => v.toLocaleString(lang === "en" ? "en-GB" : "fr-FR");
  // Axis labels stay short so they fit the margin on a phone (Martin, 14/12: "20 000" was cut).
  const short = (v: number) => (v >= 10000 ? `${Math.round(v / 1000)}k` : fmt(v));

  const myTeam = curves.players.find((p) => p.profileId === viewer)?.team;
  const sides = { mine: curves.players.filter((p) => p.team === myTeam), theirs: curves.players.filter((p) => p.team !== myTeam) };
  // The viewer first in their side, so they get the solid line.
  sides.mine.sort((a, b) => Number(b.profileId === viewer) - Number(a.profileId === viewer));
  const colors = colorsFor(curves.players, viewer);
  const lines = (["theirs", "mine"] as const).flatMap((side) => sides[side].map((p) => ({ p, side, color: colors.get(p.profileId)! })));

  const end = times.at(-1)!;
  const top = Math.max(10, ...curves.players.flatMap((p) => p[metric]));
  const unit = 10 ** Math.max(1, Math.floor(Math.log10(top)));
  const yMax = Math.ceil(top / unit) * unit;
  const x = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * t) / end;
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / yMax);
  const base = H - PAD.b;
  const ticksX = Array.from({ length: Math.floor(end / 300) + 1 }, (_, i) => i * 300);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const t = (((e.clientX - r.left) / r.width) * W - PAD.l) / ((W - PAD.l - PAD.r) / end);
    let i = 0;
    while (i < times.length - 1 && times[i + 1] <= t) i++;
    setHover(i);
  };

  const chip = (on: boolean) =>
    cn("h-8 rounded-lg border px-3 text-sm transition-colors", on ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground");

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={labels.aria}>
        {metrics.map((m) => (
          <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)} className={chip(metric === m)}>
            {labels.metrics[m]}
          </button>
        ))}
      </div>
      <figcaption className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground sm:gap-x-4">
        {lines
          .slice()
          .reverse()
          .map(({ p, color }) => (
            <span key={p.profileId} className="flex max-w-[9rem] items-center gap-1.5">
              <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
              <span className={cn("truncate", p.profileId === viewer && "font-medium text-foreground")}>{p.name}</span>
            </span>
          ))}
      </figcaption>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none select-none"
          role="img"
          aria-label={`${labels.metrics[metric]}, ${labels.aria}`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {[0, yMax / 2, yMax].map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
              <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-muted-foreground text-xs">
                {short(v)}
              </text>
            </g>
          ))}
          {ticksX.map((t) => (
            <text key={t} x={x(t)} y={base + 16} textAnchor="middle" className="fill-muted-foreground text-xs">
              {clock(t)}
            </text>
          ))}
          {ages.map((a) => (
            <g key={a.label}>
              <line x1={x(a.at)} x2={x(a.at)} y1={PAD.t} y2={base} className="stroke-foreground/40" strokeDasharray="3 3" />
              <text x={x(a.at) + 3} y={PAD.t + 9} className="fill-muted-foreground text-xs">
                {a.label}
              </text>
            </g>
          ))}
          {lines.map(({ p, color }) => (
            <path
              key={p.profileId}
              d={p[metric].map((v, i) => `${i ? "L" : "M"}${x(times[i]).toFixed(1)},${y(v).toFixed(1)}`).join("")}
              fill="none"
              strokeWidth={p.profileId === viewer ? 2.5 : 1.75}
              strokeLinejoin="round"
              stroke={color}
            />
          ))}
          {hover !== null && <line x1={x(times[hover])} x2={x(times[hover])} y1={PAD.t} y2={base} className="stroke-foreground" strokeWidth={1} />}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs shadow-sm"
            style={x(times[hover]) > W / 2 ? { right: `${100 - (100 * x(times[hover])) / W + 2}%` } : { left: `${(100 * x(times[hover])) / W + 2}%` }}
          >
            <p className="text-muted-foreground">
              {clock(times[hover])} · {labels.metrics[metric]}
            </p>
            {lines
              .slice()
              .sort((a, b) => (b.p[metric][hover] ?? 0) - (a.p[metric][hover] ?? 0))
              .map(({ p, color }) => (
                <p key={p.profileId} className="flex items-center gap-1.5">
                  <span className="inline-block size-2 rounded-full" style={{ background: color }} />
                  <strong className="tabular-nums">{fmt(p[metric][hover] ?? 0)}</strong> {p.name}
                </p>
              ))}
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{labels.note}</p>
    </figure>
  );
}
