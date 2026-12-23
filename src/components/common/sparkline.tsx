/**
 * A small curve for progress (Martin, 07/12/2026: "des courbes de progression"): one dot per game, a line for the
 * moving average, and a dashed line at the next tier's threshold when it fits. Higher is always better: for a
 * habit where less is better the axis is flipped, so a line that climbs always means progress.
 * Martin, 14/12: "assez peu compréhensibles et visuels" → the axis shows its best and worst values, the dots are
 * coloured by result (win / loss), the target line is named and the first and last dates sit under the curve.
 * The labels are HTML around the SVG, so they keep their size whatever the card's width.
 * No drawing animation: its dash trick breaks on a stretched SVG with a non-scaling stroke.
 */
export function Sparkline({
  points,
  lowerIsBetter,
  target,
  targetLabel,
  label,
  format = (v) => String(Math.round(v * 10) / 10),
  dates,
  width = 320,
  height = 96,
}: {
  points: { value: number; average: number; won?: boolean | null }[];
  lowerIsBetter: boolean;
  /** Threshold of the next tier, drawn when it is inside the range of the curve. */
  target?: number | null;
  /** Name of the target line (the next tier). */
  targetLabel?: string;
  label: string;
  /** How a value reads on the axis (a time, a percentage…). */
  format?: (v: number) => string;
  /** First and last game, already written for the reader. */
  dates?: [string, string];
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;
  const pad = 8;
  // A single wild game (168 villagers denied, 66 lost) would flatten the rest: the scale stops at the usual spread
  // (3 interquartile ranges past the quartiles) and such a game sits on the edge.
  const sorted = points.map((p) => p.value).sort((a, b) => a - b);
  const q = (f: number) => sorted[Math.min(sorted.length - 1, Math.floor(f * (sorted.length - 1)))];
  const iqr = q(0.75) - q(0.25);
  const inFence = (v: number) => sorted.length < 8 || (v >= q(0.25) - 3 * iqr && v <= q(0.75) + 3 * iqr);
  const values = [...points.flatMap((p) => [p.value, p.average]).filter(inFence), ...(target != null ? [target] : [])];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (points.length - 1);
  const y = (v: number) => {
    const t = (Math.min(hi, Math.max(lo, v)) - lo) / span;
    return pad + (lowerIsBetter ? t : 1 - t) * (height - 2 * pad);
  };
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.average).toFixed(1)}`).join(" ");
  // Top of the chart = the best value, bottom = the worst.
  const best = lowerIsBetter ? lo : hi;
  const worst = lowerIsBetter ? hi : lo;
  const dot = (won?: boolean | null) => (won === true ? "var(--success)" : won === false ? "var(--destructive)" : "var(--muted-foreground)");
  return (
    <div className="space-y-1">
      <div className="flex gap-2">
        <div className="flex w-10 shrink-0 flex-col justify-between py-1 text-right text-[11px] leading-none text-muted-foreground tabular-nums" aria-hidden>
          <span>{format(best)}</span>
          <span>{format(worst)}</span>
        </div>
        <div className="relative min-w-0 flex-1">
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label} className="h-28 w-full overflow-visible">
            <line x1={0} x2={width} y1={pad} y2={pad} stroke="var(--border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <line x1={0} x2={width} y1={height - pad} y2={height - pad} stroke="var(--border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            {target != null && (
              <line x1={0} x2={width} y1={y(target)} y2={y(target)} stroke="var(--info)" strokeWidth={1.5} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            )}
            <path d={line} fill="none" stroke="var(--brand)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {/* One game = one dot: a zero-length stroke with round ends stays round when the curve stretches with the card.
                One path per colour, not one element per game (a season is hundreds of them). */}
            {[true, false, null].map((won) => {
              const d = points.map((p, i) => ((p.won ?? null) === won ? `M${x(i).toFixed(1)} ${y(p.value).toFixed(1)}h.01` : "")).join("");
              return d && <path key={String(won)} d={d} fill="none" stroke={dot(won)} strokeWidth={6} strokeLinecap="round" opacity={0.7} vectorEffect="non-scaling-stroke" aria-hidden />;
            })}
          </svg>
          <span
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-card"
            style={{ left: `${(100 * x(points.length - 1)) / width}%`, top: `${(100 * y(points[points.length - 1].average)) / height}%` }}
            aria-hidden
          />
          {target != null && targetLabel && (
            <span
              className="pointer-events-none absolute left-1 -translate-y-full rounded bg-card/80 px-1 text-[11px] leading-tight text-info-text"
              style={{ top: `${(100 * y(target)) / height}%` }}
              aria-hidden
            >
              {targetLabel}
            </span>
          )}
        </div>
      </div>
      {dates && (
        <div className="flex justify-between pl-12 text-[11px] text-muted-foreground" aria-hidden>
          <span>{dates[0]}</span>
          <span>{dates[1]}</span>
        </div>
      )}
    </div>
  );
}
