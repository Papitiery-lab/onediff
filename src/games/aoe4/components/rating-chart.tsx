"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

export type ChartPoint = {
  t: number;
  rating: number;
  opponents: number | null;
  diff: number | null;
  result: "win" | "loss" | null;
  civ: string;
};
export type ChartSeries = { name: string; points: ChartPoint[] };

const COLORS = ["var(--viz-1)", "var(--viz-2)", "var(--viz-3)"];
const PAD = { top: 16, right: 92, bottom: 28, left: 44 };
const HEIGHT = 300;
const GAP = 21 * 24 * 3600 * 1000;


/** Rolling mean over the last n values, to calm the opponents line. */
function rolling(values: (number | null)[], n: number): (number | null)[] {
  return values.map((_, i) => {
    const w = values.slice(Math.max(0, i - n + 1), i + 1).filter((v): v is number => v !== null);
    return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null;
  });
}

function niceTicks(min: number, max: number, count = 4): number[] {
  const step = Math.max(10, Math.ceil((max - min) / count / 25) * 25);
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max; v += step) out.push(v);
  return out;
}

/** Rating over time, one line per account, opponents' average dashed. Hover for each game. */
export function RatingChart({ series }: { series: ChartSeries[] }) {
  const t = useTranslations("Aoe4Chart");
  const loc = useLocale() === "en" ? "en-GB" : "fr-FR";
  const dateFmt = new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "2-digit" });
  const monthFmt = new Intl.DateTimeFormat(loc, { month: "short" });
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState<{ s: number; i: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const all = series.flatMap((s) => s.points);
  const geo = useMemo(() => {
    const ts = all.map((p) => p.t);
    const vs = all.flatMap((p) => [p.rating, ...(p.opponents ? [p.opponents] : [])]);
    const t0 = Math.min(...ts);
    const t1 = Math.max(...ts, t0 + 1);
    const v0 = Math.floor((Math.min(...vs) - 20) / 25) * 25;
    const v1 = Math.ceil((Math.max(...vs) + 20) / 25) * 25;
    const right = PAD.right > width / 4 ? 16 : PAD.right;
    const w = width - PAD.left - right;
    const h = HEIGHT - PAD.top - PAD.bottom;
    const x = (t: number) => PAD.left + ((t - t0) / (t1 - t0)) * w;
    const y = (v: number) => PAD.top + (1 - (v - v0) / (v1 - v0)) * h;
    return { t0, t1, v0, v1, x, y, w, h, right };
  }, [all, width]);

  if (all.length < 2) return <p className="text-sm text-muted-foreground">{t("notEnough")}</p>;

  const { x, y, v0, v1, t0, t1, right } = geo;
  /** Path through the points, lifted over breaks longer than GAP so that months without games are not drawn as a trend. */
  const line = (pts: [number, number, number][]) =>
    pts.map(([a, b, t], i) => `${i && t - pts[i - 1][2] < GAP ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join("");
  const months: number[] = [];
  const d = new Date(t0);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  while (d.getTime() <= t1) {
    if (d.getTime() >= t0) months.push(d.getTime());
    d.setMonth(d.getMonth() + 1);
  }
  const monthStep = Math.ceil(months.length / Math.max(1, Math.floor(geo.w / 70)));

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    let best: { s: number; i: number; d: number } | null = null;
    series.forEach((s, si) =>
      s.points.forEach((p, i) => {
        const dist = Math.abs(x(p.t) - px);
        if (!best || dist < best.d) best = { s: si, i, d: dist };
      }),
    );
    setHover(best ? { s: (best as { s: number }).s, i: (best as { i: number }).i } : null);
  }

  const hp = hover && series[hover.s]?.points[hover.i];

  return (
    <div ref={box} className="relative">
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={t("aria")}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        className="block touch-none"
      >
        {niceTicks(v0, v1).map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={width - right} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth={1} />
            <text x={PAD.left - 6} y={y(v)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
              {v}
            </text>
          </g>
        ))}
        {months.map((m, i) =>
          i % monthStep ? null : (
            <text key={m} x={x(m)} y={HEIGHT - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
              {monthFmt.format(m)}
            </text>
          ),
        )}

        {series.map((s, si) => {
          const opp = rolling(
            s.points.map((p) => p.opponents),
            5,
          );
          const oppPts = s.points.flatMap((p, i) => (opp[i] === null ? [] : [[x(p.t), y(opp[i]!), p.t] as [number, number, number]]));
          return (
            <path
              key={`o${si}`}
              d={line(oppPts)}
              fill="none"
              stroke="var(--muted-foreground)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              opacity={0.7}
            />
          );
        })}
        {series.map((s, si) => {
          const pts = s.points.map((p) => [x(p.t), y(p.rating), p.t] as [number, number, number]);
          const last = pts[pts.length - 1];
          return (
            <g key={s.name}>
              <path d={line(pts)} fill="none" stroke={COLORS[si % COLORS.length]} strokeWidth={2} strokeLinejoin="round" />
              {right > 16 && last && (
                <text x={last[0] + 8} y={last[1]} dy="0.32em" className="fill-foreground text-[12px] font-medium">
                  {s.name}
                </text>
              )}
            </g>
          );
        })}

        {hp && (
          <g pointerEvents="none">
            <line x1={x(hp.t)} x2={x(hp.t)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--foreground)" strokeOpacity={0.4} />
            <circle cx={x(hp.t)} cy={y(hp.rating)} r={4.5} fill={COLORS[hover!.s % COLORS.length]} stroke="var(--background)" strokeWidth={2} />
          </g>
        )}
      </svg>

      {hp && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-52 border border-foreground bg-background px-3 py-2 text-xs shadow-[3px_3px_0_var(--color-mustard)]"
          style={{ left: Math.min(Math.max(0, x(hp.t) + 12), width - 216) }}
        >
          <p className="font-medium">
            {series[hover!.s].name} · {dateFmt.format(hp.t)}
          </p>
          <p className="tabular-nums">
            {t("rating", { n: hp.rating })}
            {hp.diff !== null && hp.diff !== 0 ? ` (${hp.diff > 0 ? "+" : ""}${hp.diff})` : ""} ·{" "}
            {t("result", { result: hp.result ?? "unknown" })}
          </p>
          <p className="text-muted-foreground">
            {hp.civ}
            {hp.opponents !== null ? t("opponents", { n: hp.opponents }) : ""}
          </p>
        </div>
      )}

      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {series.map((s, si) => (
          <li key={s.name} className="flex items-center gap-2">
            <span className="inline-block h-0.5 w-5" style={{ background: COLORS[si % COLORS.length] }} />
            {s.name}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="inline-block w-5 border-t-2 border-dashed border-muted-foreground" />
          {t("oppLegend")}
        </li>
        <li>{t("gapLegend")}</li>
      </ul>
    </div>
  );
}
