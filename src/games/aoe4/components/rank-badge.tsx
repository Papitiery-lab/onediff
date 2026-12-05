import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";

/** Metal of each league: dark edge, body, highlight. Same in day and night (the badge carries its own edge). */
const METALS: Record<string, [string, string, string]> = {
  bronze: ["#5a2e14", "#b0683a", "#e8a36c"],
  silver: ["#4b535b", "#a9b3bd", "#eef2f6"],
  gold: ["#6e4600", "#e3a21a", "#ffd660"],
  platinum: ["#145650", "#3fb8b0", "#b4f1ea"],
  diamond: ["#163f86", "#3b8ef0", "#b7d9ff"],
  conqueror: ["#5a1406", "#c8401c", "#ff9a3c"],
  unranked: ["#6b5a4c", "#b8a58c", "#e6d8c0"],
};

/** Shield silhouette on a 16 × 18 pixel grid: [first column, last column] for each row. */
const SHIELD: [number, number][] = [
  [2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14],
  [2, 13], [2, 13], [3, 12], [4, 11], [5, 10], [6, 9], [7, 8],
];
const TOP = 3; // rows reserved above the shield for the conqueror crown

export function parseRank(level?: string | null): { league: string; division: number } {
  if (!level || level === "unranked") return { league: "unranked", division: 0 };
  const [league, n] = level.split("_");
  return { league: METALS[league] ? league : "unranked", division: Number(n) || 0 };
}

/**
 * Pixel-art league badge (bronze → conqueror), drawn here, with I to III bars for the division.
 * Decorative when `label` is false: the rank is then written next to it.
 */
export function RankBadge({ level, size = 64, label = true }: { level?: string | null; size?: number; label?: boolean }) {
  const { league, division } = parseRank(level);
  const [edge, body, light] = METALS[league];
  const rows = SHIELD.length + TOP;
  const name = rankLevelLabel(level) ?? "Non classé";
  return (
    <svg
      viewBox={`0 0 16 ${rows}`}
      width={size}
      height={(size * rows) / 16}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label ? name : undefined}
      aria-hidden={label ? undefined : true}
      className="shrink-0"
    >
      {league === "conqueror" && (
        <g fill="#f6b52a">
          <rect x={3} y={0} width={2} height={3} />
          <rect x={7} y={0} width={2} height={3} />
          <rect x={11} y={0} width={2} height={3} />
          <rect x={3} y={2} width={10} height={1} />
        </g>
      )}
      {SHIELD.map(([a, b], y) => (
        <rect key={`e${y}`} x={a} y={y + TOP} width={b - a + 1} height={1} fill={edge} />
      ))}
      {SHIELD.slice(1, -1).map(([a, b], i) => {
        const inner: [number, number] = [a + 1, b - 1];
        return inner[1] >= inner[0] ? (
          <rect key={`b${i}`} x={inner[0]} y={i + 1 + TOP} width={inner[1] - inner[0] + 1} height={1} fill={body} />
        ) : null;
      })}
      {/* highlight: top band and left edge */}
      <rect x={2} y={1 + TOP} width={12} height={1} fill={light} />
      <rect x={2} y={2 + TOP} width={1} height={8} fill={light} />
      {league === "unranked" ? (
        <rect x={6} y={7 + TOP} width={4} height={1} fill={edge} />
      ) : (
        Array.from({ length: Math.min(3, Math.max(1, division)) }, (_, i) => (
          <g key={i}>
            <rect x={5} y={4 + i * 3 + TOP} width={6} height={2} fill={edge} />
            <rect x={5} y={4 + i * 3 + TOP} width={6} height={1} fill={light} />
          </g>
        ))
      )}
    </svg>
  );
}
