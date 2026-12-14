/**
 * A small curve for progress (Martin, 07/12/2026: "des courbes de progression"): one dot per game, a line for the
 * moving average, and a dashed line at the next tier's threshold when it fits. Higher is always better: for a
 * habit where less is better the axis is flipped, so a line that climbs always means progress.
 * The line draws itself on first display (see .curve-draw in globals.css).
 */
export function Sparkline({
  points,
  lowerIsBetter,
  target,
  label,
  width = 320,
  height = 96,
}: {
  points: { value: number; average: number }[];
  lowerIsBetter: boolean;
  /** Threshold of the next tier, drawn when it is inside the range of the curve. */
  target?: number | null;
  label: string;
  width?: number;
  height?: number;
}) {
  if (points.length < 2) return null;
  const pad = 8;
  const values = [...points.flatMap((p) => [p.value, p.average]), ...(target != null ? [target] : [])];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => pad + (i * (width - 2 * pad)) / (points.length - 1);
  const y = (v: number) => {
    const t = (v - lo) / span;
    return pad + (lowerIsBetter ? t : 1 - t) * (height - 2 * pad);
  };
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.average).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="h-24 w-full overflow-visible">
      {target != null && (
        <line x1={pad} x2={width - pad} y1={y(target)} y2={y(target)} stroke="var(--info)" strokeWidth={1} strokeDasharray="4 4" opacity={0.7} />
      )}
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.value)} r={2.5} fill="var(--muted-foreground)" opacity={0.45} />
      ))}
      <path d={line} pathLength={1} fill="none" stroke="var(--brand)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="curve-draw" />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1].average)} r={4} fill="var(--brand)" />
    </svg>
  );
}
