import { useId } from "react";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";

/** Metal of each league: dark edge, body, highlight. Still used by the civ mastery badges. */
export const METALS: Record<string, [string, string, string]> = {
  bronze: ["#5a2e14", "#b0683a", "#e8a36c"],
  silver: ["#4b535b", "#a9b3bd", "#eef2f6"],
  gold: ["#6e4600", "#e3a21a", "#ffd660"],
  platinum: ["#145650", "#3fb8b0", "#b4f1ea"],
  diamond: ["#163f86", "#3b8ef0", "#b7d9ff"],
  conqueror: ["#5a1406", "#c8401c", "#ff9a3c"],
  unranked: ["#6b5a4c", "#b8a58c", "#e6d8c0"],
};

/** Gradient of the 1DIFF badges (mockup « Identité 1DIFF et badges de rang »): light, middle, dark. */
const TONES: Record<string, [string, string, string]> = {
  bronze: ["#e08a4c", "#9c4f22", "#5a2a10"],
  silver: ["#e9eef5", "#9aa6b8", "#4c5566"],
  gold: ["#ffd75a", "#e3a21a", "#7a4c06"],
  platinum: ["#7ff3e0", "#14c4b4", "#0a5a55"],
  diamond: ["#a9c8ff", "#3d8bff", "#16306b"],
  conqueror: ["#ff9fbf", "#ff2f7d", "#6b0f33"],
  unranked: ["#d9cbb5", "#8d7a66", "#4a3b2f"],
};

const P = 6; // one pixel of the badge, in SVG units
const SHIELD = [
  "..XXXXXXXX..", ".XXXXXXXXXX.", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XXXXXXXXXXXX", "XXXXXXXXXXXX",
  "XXXXXXXXXXXX", ".XXXXXXXXXX.", ".XXXXXXXXXX.", "..XXXXXXXX..", "...XXXXXX...", "....XXXX....", ".....XX.....",
];
const LOZENGE = [
  ".....XX.....", "....XXXX....", "...XXXXXX...", "..XXXXXXXX..", ".XXXXXXXXXX.", "XXXXXXXXXXXX", "XXXXXXXXXXXX",
  ".XXXXXXXXXX.", "..XXXXXXXX..", "...XXXXXX...", "....XXXX....", ".....XX.....",
];
const CROWN = ["X..X..X..X..", "XX.XX.XX.XX.", "XXXXXXXXXXX."];
/** The "1" of the logo, in the middle of the badge. */
const ONE = [[6, 3], [5, 4], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [5, 9], [6, 9], [7, 9]];
/** The division in the middle (Conquérant III shows a 3): the logo's "1" read as division I on every badge. */
const TWO = [[5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [5, 6], [6, 6], [7, 6], [5, 7], [5, 8], [5, 9], [6, 9], [7, 9]];
const THREE = [[5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [6, 6], [7, 6], [7, 7], [7, 8], [5, 9], [6, 9], [7, 9]];
const DIGITS: Record<number, number[][]> = { 1: ONE, 2: TWO, 3: THREE };
/** A question mark for unranked. */
const ASK = [[5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [6, 6], [6, 7], [6, 9]];

const cells = (mask: string[], dx = 0, dy = 0) =>
  mask.flatMap((row, y) => [...row].flatMap((c, x) => (c === "X" ? [`M${(x + dx) * P} ${(y + dy) * P}h${P}v${P}h-${P}z`] : []))).join("");
const dots = (pts: number[][], dy = 0) => pts.map(([x, y]) => `M${x * P} ${(y + dy) * P}h${P}v${P}h-${P}z`).join("");

export function parseRank(level?: string | null): { league: string; division: number } {
  if (!level || level === "unranked") return { league: "unranked", division: 0 };
  const [league, n] = level.split("_");
  return { league: METALS[league] ? league : "unranked", division: Number(n) || 0 };
}

/**
 * 1DIFF rank badge: a pixel silhouette (shield, lozenge for diamond, crowned for conqueror) with a
 * gradient, a highlight and the division (1, 2 or 3) in the middle, I to III squares under it, a halo of its
 * colour and a lift on hover. Decorative when `label` is false: the rank is then written next to it.
 */
export function RankBadge({ level, size = 64, label = true }: { level?: string | null; size?: number; label?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { league, division } = parseRank(level);
  const [hi, mid, dk] = TONES[league];
  const shape = league === "diamond" ? LOZENGE : SHIELD;
  const crown = league === "conqueror";
  const top = crown ? 3 : 0;
  const tiers = league === "unranked" ? 0 : Math.min(3, Math.max(1, division));
  const W = 14 * P;
  const H = (14 + top + 2 + 3) * P;
  const name = rankLevelLabel(level) ?? "Non classé";
  const g = `rk${uid}`;
  // Highlight: the first pixel inside the left edge of each row.
  const shine = shape
    .slice(0, -2)
    .map((row, y) => [row.indexOf("X") + 1, y + top])
    .filter(([x]) => x > 0);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={size}
      height={Math.round((size * H) / W)}
      shapeRendering="crispEdges"
      role={label ? "img" : undefined}
      aria-label={label ? name : undefined}
      aria-hidden={label ? undefined : true}
      className="rank-badge shrink-0 transition-transform duration-200 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
      style={{ filter: size >= 32 ? `drop-shadow(0 0 ${Math.round(size / 8)}px ${mid}66)` : undefined }}
    >
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset=".55" stopColor={mid} />
          <stop offset="1" stopColor={dk} />
        </linearGradient>
      </defs>
      <path d={cells(shape, 2, 2 + top)} fill="#ff2f7d" opacity={0.55} />
      <path d={cells(shape, 1, 1 + top)} fill={dk} />
      <path d={cells(shape, 0, top)} fill={`url(#${g})`} />
      <path d={dots(shine)} fill="#fff" opacity={0.35} />
      {crown && <path d={cells(CROWN)} fill="#f6b52a" />}
      <path d={dots(league === "unranked" ? ASK : (DIGITS[division] ?? ONE), top)} fill="#fff" opacity={0.95} />
      {Array.from({ length: tiers }, (_, i) => {
        const x = (6 - tiers + 2 * i) * P - 3;
        const y = (14 + top + 1) * P;
        return (
          <g key={i}>
            <rect x={x + 3} y={y + 3} width={P} height={P} fill="#ff2f7d" />
            <rect x={x} y={y} width={P} height={P} fill={mid} />
          </g>
        );
      })}
    </svg>
  );
}
