import type { RatingPoint } from "@/games/aoe4/aoe4world/rating-history";
import { useTranslations } from "next-intl";

/**
 * Arcade staircase of the rating over the latest ranked games: a mandarin step line,
 * a V or D square on each game, and the peak in mustard.
 */
export function MmrSteps({ points, label }: { points: RatingPoint[]; label: string }) {
  const t = useTranslations("Aoe4Player");
  if (points.length < 2) return null;
  const W = 720;
  const H = 150;
  const pad = { l: 8, r: 64, t: 22, b: 12 };
  const values = points.map((p) => p.rating);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(20, max - min);
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1);
  const y = (v: number) => Math.round(pad.t + ((max - v) * (H - pad.t - pad.b)) / span);
  const d = points.map((p, i) => (i === 0 ? `M${x(i)} ${y(p.rating)}` : `H${x(i)} V${y(p.rating)}`)).join(" ");
  const peak = points.reduce((a, b) => (b.rating > a.rating ? b : a));
  const peakI = points.indexOf(peak);
  const last = points[points.length - 1];
  const first = points[0];
  return (
    <figure className="rounded-xl space-y-2 border border-border bg-card p-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {t("lastGames", { count: points.length })} · {last.rating - first.rating >= 0 ? "+" : "−"}
          {Math.abs(last.rating - first.rating)}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full"
        shapeRendering="crispEdges"
        role="img"
        aria-label={t("stepsAria", { label, from: first.rating, to: last.rating, peak: peak.rating })}
      >
        <line x1={pad.l} x2={W - pad.r} y1={y(peak.rating)} y2={y(peak.rating)} style={{ stroke: "var(--mustard)" }} strokeDasharray="4 4" strokeWidth="1" opacity="0.6" />
        <path d={d} fill="none" stroke="#ff8f1f" strokeWidth="4" />
        {points.map((p, i) => (
          <rect
            key={p.gameId}
            x={x(i) - 4}
            y={y(p.rating) - 4}
            width="8"
            height="8"
            style={{ fill: p.result === "win" ? "var(--success)" : p.result === "loss" ? "var(--danger)" : "var(--muted-foreground)" }}
          >
            <title>{`${p.result === "win" ? t("win") : t("loss")} · MMR ${p.rating}`}</title>
          </rect>
        ))}
        <text x={Math.min(x(peakI), W - pad.r - 70)} y={y(peak.rating) - 8} fontSize="12" style={{ fill: "var(--mustard)", fontFamily: "var(--font-pixel)" }}>
          {t("peak", { n: peak.rating })}
        </text>
        <text x={W - pad.r + 8} y={y(last.rating) + 4} fill="currentColor" fontSize="14" style={{ fontFamily: "var(--font-pixel)" }}>
          {last.rating}
        </text>
      </svg>
    </figure>
  );
}
