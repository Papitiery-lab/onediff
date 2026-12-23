import { METALS } from "./rank-badge";
import { PixelBars } from "@/components/common/pixel-bars";

/**
 * Pixel emblems of the 1DIFF badges (Martin, 05/12: "des logos ultra distinctifs"), in the modern pixel
 * arcade style of the rank badges: an octagon on a 16 × 16 grid in the tier's metal, with a glyph per
 * badge. Badges without tiers (rhythm, meta, moment) use the logo's pink once earned.
 * Never the shield of the ranks, nor the ribbon medal of the civ masteries.
 */

/** 10-column glyphs, "#" = pixel. */
const GLYPHS: Record<string, string[]> = {
  boomer: ["..#....#..", ".###..###.", "##########", ".###..###.", ".#.#..#.#.", ".#.#..#.#.", ".###..###."],
  fast_castle: ["#.#.##.#.#", "##########", ".########.", ".###..###.", ".##....##.", ".##....##.", ".########."],
  rusher: ["........##", ".......###", "......###.", ".....###..", "#...###...", ".#.###....", "..###.....", "..##......", ".#..#.....", "#........."],
  setup: ["......#...", "......##..", "#########.", "##########", "#########.", "......##..", "###...#...", "#.#.......", "###......."],
  cav: ["....##....", "...####...", "..######..", ".###.####.", "#########.", "####..###.", ".##...###.", ".....####.", "....#####.", "....#####."],
  cow: ["#........#", "##......##", ".########.", "##.####.##", ".########.", "..######..", "..#.##.#..", "..######..", "...####..."],
  one_trick: ["..######..", ".#......#.", "#..####..#", "#.#....#.#", "#.#.##.#.#", "#.#.##.#.#", "#.#....#.#", "#..####..#", ".#......#.", "..######.."],
  no_life: [".....###..", "....###...", "...###....", "..######..", ".....###..", "....###...", "...###....", "..##......", ".#........"],
  casual: ["..#.#.#...", ".#.#.#....", "..........", "########..", "#######.#.", "#######.#.", "#######.#.", ".######...", "..####...."],
  daddy: ["....##....", "...####...", "....##....", "...####...", "..######..", "..#....#..", "..######..", "..#....#..", "..######..", "...####..."],
  night_owl: ["...####...", "..##......", ".##.....#.", "##.....###", "##......#.", "##........", "###.......", ".###....##", "..#######.", "...#####.."],
  weekend_warrior: ["#........#", ".#......#.", "..#....#..", "...#..#...", "....##....", "....##....", "...#..#...", ".###..###.", ".##....##.", "#........#"],
  killer: ["..######..", ".########.", "##########", "#..####..#", "#..####..#", "####..####", ".########.", "..#.##.#..", "..######.."],
  slave: ["####......", "#..#......", "#..####...", "####..#...", "...#..####", "...####..#", "......#..#", "......####"],
  exotic: ["..######..", ".#.#..#.#.", "##########", ".#..##..#.", "..#.##.#..", "...####...", "....##...."],
  out_meta: ["....##....", "....##....", "#..####..#", ".########.", "..######..", "..######..", ".###..###.", ".##....##.", "#........#"],
  progress: ["....##....", "...####...", "..######..", ".########.", "##########", "....##....", "....##....", "....##....", "....##...."],
  league: ["....##....", "...####...", "..######..", ".########.", "....##....", "..######..", ".########.", "....##...."],
  production: [".##.##.##.", ".##.##.##.", "##########", "##########", ".##.##.##.", ".##.##.##."],
  pace: ["..######..", ".#..##..#.", "#...##...#", "#...###..#", "#........#", ".#......#.", "..######.."],
  safe: [".########.", ".#......#.", ".#..##..#.", ".#.####.#.", "..#.##.#..", "...####...", "....##...."],
  pressure: [".....#....", ".....##...", "##########", "##########", ".....##...", ".....#...."],
  start: ["#.###.....", "#.#####...", "#.#######.", "#.#####...", "#.###.....", "#.........", "#.........", "#........."],
  pillar: ["##########", ".########.", "..#.##.#..", "..#.##.#..", "..#.##.#..", "..#.##.#..", "..#.##.#..", ".########.", "##########"],
};

/** Octagon rows: [first column, last column]. */
const OCTAGON: [number, number][] = [
  [4, 11], [2, 13], [1, 14], [1, 14], ...Array.from({ length: 8 }, () => [0, 15] as [number, number]), [1, 14], [1, 14], [2, 13], [4, 11],
];
/** Pink of the logo, for badges without tiers. */
const SPARK: [string, string, string] = ["#6e0f33", "#ff2f7d", "#ffc2d8"];

export const hasEmblem = (glyph: string) => glyph in GLYPHS;

export function BadgeEmblem({
  glyph,
  tier,
  earned = tier !== null && tier !== undefined,
  level = 1,
  size = 44,
  title,
}: {
  glyph: string;
  /** Metal key (bronze… conqueror), or null/undefined for a badge without tiers. */
  tier?: string | null;
  earned?: boolean;
  level?: number;
  size?: number;
  title?: string;
}) {
  const [edge, body, light] = earned ? (tier ? (METALS[tier] ?? SPARK) : SPARK) : METALS.unranked;
  const rows = GLYPHS[glyph] ?? GLYPHS.one_trick;
  const top = 3 + Math.floor((10 - rows.length) / 2);
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={`shrink-0 ${earned ? "" : "opacity-55"}`}
    >
      <PixelBars fill={edge} bars={OCTAGON.map(([a, b], y) => [a, y, b - a + 1])} />
      <PixelBars fill={body} bars={OCTAGON.slice(1, -1).map(([a, b], i) => [a + 1, i + 1, b - a - 1])} />
      {/* highlight on the top left, as on the rank badges */}
      <PixelBars fill={light} bars={[[3, 2, 3], [2, 3, 1, 3]]} />
      <PixelBars fill={edge} bars={rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === "#" ? [[x + 3, y + top, 1] as const] : [])))} />
      {/* extra Conqueror levels: small bars at the bottom */}
      {level > 1 && <PixelBars fill={light} bars={Array.from({ length: Math.min(4, level - 1) }, (_, i) => [5 + i * 2, 14, 1])} />}
    </svg>
  );
}
