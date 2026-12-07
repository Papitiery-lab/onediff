"use client";

import { useState } from "react";
import type { ArmyPoint } from "@/games/aoe4/analysis/matchup";
import type { Lang } from "@/i18n/format";
import { intlLocale } from "@/i18n/format";
import { useLocale } from "next-intl";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

// Fixed series colours: ours warm (orange), theirs blue, as in the mockup (teal means "good").
const MINE = "stroke-[#c8401c] dark:stroke-[#ff8f1f]";
const THEIRS = "stroke-[#1f6fe0] dark:stroke-[#3d8bff]";
const MINE_FILL = "bg-[#c8401c] dark:bg-[#ff8f1f]";
const THEIRS_FILL = "bg-[#1f6fe0] dark:bg-[#3d8bff]";

const W = 720;
const H = 220;
const PAD = { l: 34, r: 12, t: 12, b: 40 };

export type AgeMark = { at: number; label: string };

/**
 * Two curves over time, ours against theirs (military units alive, or income), with
 * the viewer's age-ups as vertical lines and villager deaths as ticks under the axis.
 * Hover for values.
 */
export function ArmyChart({
  points,
  ages,
  villagerDeaths,
  names,
  label: labelIn,
  note: noteIn,
}: {
  points: ArmyPoint[];
  ages: AgeMark[];
  villagerDeaths?: { mine: number[]; theirs: number[] };
  names: { mine: string; theirs: string };
  /** What the curves count, for screen readers. */
  label?: string;
  note?: string;
}) {
  const lang = useLocale() as Lang;
  const label = labelIn ?? (lang === "en" ? "Military units alive" : "Unités militaires en vie");
  const note = noteIn ?? (lang === "en" ? "Dashed lines: your age-ups. Below the axis: villagers lost." : "Traits pointillés : tes passages d'âge. Sous l'axe : villageois perdus.");
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;
  const end = points.at(-1)!.at;
  const top = Math.max(5, ...points.map((p) => Math.max(p.mine, p.theirs)));
  // Round the axis to a readable step (10, 100, 1000…).
  const unit = 10 ** Math.max(1, Math.floor(Math.log10(top)));
  const yMax = Math.ceil(top / unit) * unit;
  const x = (t: number) => PAD.l + ((W - PAD.l - PAD.r) * t) / end;
  const y = (v: number) => PAD.t + (H - PAD.t - PAD.b) * (1 - v / yMax);
  const path = (k: "mine" | "theirs") => points.map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");
  const ticksX = Array.from({ length: Math.floor(end / 300) + 1 }, (_, i) => i * 300);
  const ticksY = [0, yMax / 2, yMax];
  const base = H - PAD.b;
  const h = hover === null ? null : points[hover];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const t = (((e.clientX - r.left) / r.width) * W - PAD.l) / ((W - PAD.l - PAD.r) / end);
    const i = Math.round(t / (points[1].at - points[0].at));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  return (
    <figure className="space-y-2">
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className={`inline-block h-0.5 w-4 ${MINE_FILL}`} /> {names.mine}
        </span>
        <span className="flex items-center gap-1.5">
          <span className={`inline-block h-0.5 w-4 ${THEIRS_FILL}`} /> {names.theirs}
        </span>
        <span>{note}</span>
      </figcaption>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full touch-none select-none"
          role="img"
          aria-label={`${label}, ${names.mine} contre ${names.theirs}`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {ticksY.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
              <text x={PAD.l - 6} y={y(v) + 3} textAnchor="end" className="fill-muted-foreground text-[10px]">
                {v.toLocaleString(intlLocale(lang))}
              </text>
            </g>
          ))}
          {ticksX.map((t) => (
            <text key={t} x={x(t)} y={base + 30} textAnchor="middle" className="fill-muted-foreground text-[10px]">
              {clock(t)}
            </text>
          ))}
          {ages.map((a) => (
            <g key={a.label}>
              <line x1={x(a.at)} x2={x(a.at)} y1={PAD.t} y2={base} className="stroke-foreground/50" strokeDasharray="3 3" />
              <text x={x(a.at) + 3} y={PAD.t + 9} className="fill-muted-foreground text-[10px]">
                {a.label}
              </text>
            </g>
          ))}
          {villagerDeaths?.mine.map((t, i) => (
            <line key={`m${i}`} x1={x(t)} x2={x(t)} y1={base + 4} y2={base + 11} className={MINE} strokeWidth={2} />
          ))}
          {villagerDeaths?.theirs.map((t, i) => (
            <line key={`t${i}`} x1={x(t)} x2={x(t)} y1={base + 13} y2={base + 20} className={THEIRS} strokeWidth={2} />
          ))}
          <path d={path("theirs")} fill="none" strokeWidth={2} strokeLinejoin="round" className={THEIRS} />
          <path d={path("mine")} fill="none" strokeWidth={2} strokeLinejoin="round" className={MINE} />
          {h && <line x1={x(h.at)} x2={x(h.at)} y1={PAD.t} y2={base} className="stroke-foreground" strokeWidth={1} />}
        </svg>
        {h && (
          <div
            className="rounded-lg pointer-events-none absolute top-2 border border-border bg-popover px-2.5 py-1.5 text-xs shadow-sm"
            style={x(h.at) > W / 2 ? { right: `${100 - (100 * x(h.at)) / W + 2}%` } : { left: `${(100 * x(h.at)) / W + 2}%` }}
          >
            <p className="text-muted-foreground">{clock(h.at)}</p>
            <p className="flex items-center gap-1.5">
              <span className={`inline-block h-0.5 w-3 ${MINE_FILL}`} />
              <strong className="tabular-nums">{h.mine.toLocaleString(intlLocale(lang))}</strong> {names.mine}
            </p>
            <p className="flex items-center gap-1.5">
              <span className={`inline-block h-0.5 w-3 ${THEIRS_FILL}`} />
              <strong className="tabular-nums">{h.theirs.toLocaleString(intlLocale(lang))}</strong> {names.theirs}
            </p>
          </div>
        )}
      </div>
    </figure>
  );
}
