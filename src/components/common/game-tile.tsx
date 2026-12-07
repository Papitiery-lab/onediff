import { cn } from "@/lib/utils";
import { GAME_GLYPHS, GAME_TILE_BACKGROUND, GAME_TILE_COLOR } from "./game-glyphs";

/** The pixel pictogram of a game with its hard shadow, on a transparent square. Also the big one of the home tiles. */
export function GameGlyph({ game, className }: { game: string; className?: string }) {
  const layers = GAME_GLYPHS[game];
  if (!layers) return null;
  return (
    <svg aria-hidden viewBox="-1 -1 18 18" shapeRendering="crispEdges" className={className}>
      <path d={layers.map(([, d]) => d).join("")} fill="rgb(18 9 4 / 0.5)" transform="translate(.9 .9)" />
      {layers.map(([fill, d], i) => (
        <path key={i} d={d} fill={fill} />
      ))}
    </svg>
  );
}

/**
 * A game as an arcade tile (Martin, 06/12): its colour with a light gradient, a light inner edge and a
 * hard shadow, and its pixel pictogram in the middle (74 % of the tile). The open game wears the logo's
 * stacked shadow; the games to come are muted. Decorative: the link around it carries the name.
 */
export function GameTile({ game, active = false, soon = false, className }: { game: string; active?: boolean; soon?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("game-tile grid size-11 place-items-center rounded-xl", active && "game-tile-on", soon && "game-tile-soon", className)}
      style={{ "--c": GAME_TILE_COLOR[game] ?? "#7a7a7a", background: GAME_TILE_BACKGROUND[game] } as React.CSSProperties}
    >
      <GameGlyph game={game} className="size-[74%]" />
    </span>
  );
}
