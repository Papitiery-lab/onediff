import { METALS } from "./rank-badge";

/** Round medal on a 16 × 20 pixel grid: [first column, last column] for each row, under a 5-row ribbon. */
const MEDAL: [number, number][] = [
  [5, 10], [3, 12], [2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [3, 12], [5, 10],
];
const RIBBON = 5;
/** Five-point pixel star in the middle of the medal (x, y, width). */
const STAR: [number, number, number][] = [
  [7, 2, 2], [6, 3, 4], [4, 4, 8], [5, 5, 6], [5, 6, 6], [4, 7, 3], [9, 7, 3],
];

/**
 * Civilization mastery badge: a medal on a ribbon, so it never reads as a league rank (those are shields).
 * Same metals as the leagues (bronze → conqueror); before bronze it stays grey and empty.
 * Extra conqueror levels show as small bars on the ribbon.
 */
export function MasteryBadge({ tier, level = 1, size = 48, title }: { tier: string | null; level?: number; size?: number; title?: string }) {
  const [edge, body, light] = METALS[tier ?? "unranked"] ?? METALS.unranked;
  const rows = RIBBON + MEDAL.length;
  const reached = tier !== null;
  return (
    <svg
      viewBox={`0 0 16 ${rows}`}
      width={size}
      height={(size * rows) / 16}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className="shrink-0"
    >
      {/* ribbon: two bands in the logo's rust and pink, crossing above the medal */}
      <rect x={4} y={0} width={3} height={RIBBON} fill={reached ? "#c8401c" : "#b8a58c"} />
      <rect x={9} y={0} width={3} height={RIBBON} fill={reached ? "#ff2f7d" : "#d8c8b0"} />
      {level > 1 &&
        Array.from({ length: Math.min(4, level - 1) }, (_, i) => (
          <rect key={i} x={5} y={i + 0.25} width={6} height={0.5} fill="#f6b52a" />
        ))}
      {MEDAL.map(([a, b], y) => (
        <rect key={`e${y}`} x={a} y={y + RIBBON} width={b - a + 1} height={1} fill={edge} />
      ))}
      {MEDAL.slice(1, -1).map(([a, b], i) => (
        <rect key={`b${i}`} x={a + 1} y={i + 1 + RIBBON} width={b - a - 1} height={1} fill={reached ? body : "#e6d8c0"} />
      ))}
      {reached && (
        <>
          <rect x={3} y={2 + RIBBON} width={2} height={1} fill={light} />
          <rect x={2} y={3 + RIBBON} width={1} height={3} fill={light} />
          {STAR.map(([x, y, w]) => (
            <rect key={`s${y}${x}`} x={x} y={y + RIBBON} width={w} height={1} fill={light} />
          ))}
        </>
      )}
    </svg>
  );
}
