import { cn } from "@/lib/utils";
import { GAME_GLYPHS, GAME_TILE_COLOR } from "./game-glyphs";

/**
 * A game as an arcade tile (Martin, 06/12): its colour with a light gradient, a light inner edge and a
 * hard shadow, and its cream pixel pictogram in the middle. The open game wears the logo's stacked
 * shadow; the games to come are muted. Decorative: the link around it carries the name.
 */
export function GameTile({ game, active = false, soon = false, className }: { game: string; active?: boolean; soon?: boolean; className?: string }) {
  const glyph = GAME_GLYPHS[game];
  return (
    <span
      aria-hidden
      className={cn("game-tile grid size-11 place-items-center rounded-xl", active && "game-tile-on", soon && "game-tile-soon", className)}
      style={{ "--c": GAME_TILE_COLOR[game] ?? "#7a7a7a" } as React.CSSProperties}
    >
      {glyph && (
        <svg viewBox="-1 -1 14 14" shapeRendering="crispEdges" className="size-2/3">
          <path d={glyph} fill="rgb(18 9 4 / 0.55)" transform="translate(.8 .8)" />
          <path d={glyph} fill="#fff7e6" />
        </svg>
      )}
    </span>
  );
}
