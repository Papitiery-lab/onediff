"use client";

import type { ScoreCurves } from "@/games/aoe4/analysis/scoreboard";
import { colorsFor } from "@/games/aoe4/analysis/player-colors";
import { cn } from "@/lib/utils";

/**
 * Actions per minute of each player, one bar in the player's game colour (the viewer in orange).
 * The summary gives only the average of the whole game, not a curve: there is no way to see APM
 * move over time, so the bars compare the players, best first inside each team.
 */
export function ApmBars({ curves, viewer, labels }: { curves: ScoreCurves; viewer: number; labels: { title: string; note: string; unit: string } }) {
  const players = curves.players.filter((p) => (p.apm ?? 0) > 0);
  if (players.length < 2) return null;
  const colors = colorsFor(curves.players, viewer);
  const myTeam = curves.players.find((p) => p.profileId === viewer)?.team;
  const sorted = [...players].sort((a, b) => Number(b.team === myTeam) - Number(a.team === myTeam) || a.team - b.team || (b.apm ?? 0) - (a.apm ?? 0));
  const max = Math.max(...players.map((p) => p.apm ?? 0));
  return (
    <figure className="space-y-2">
      <p className="text-sm font-medium">{labels.title}</p>
      <ul className="space-y-1.5">
        {sorted.map((p, i) => (
          <li
            key={p.profileId}
            className={cn(
              "grid grid-cols-[7rem_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm",
              i > 0 && sorted[i - 1].team !== p.team && "mt-3 border-t border-border/60 pt-2",
            )}
          >
            <span className={cn("truncate", p.profileId === viewer && "font-semibold")}>{p.name}</span>
            <span className="h-3 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full" style={{ width: `${(100 * (p.apm ?? 0)) / max}%`, background: colors.get(p.profileId) }} />
            </span>
            <span className="text-right tabular-nums">
              {p.apm} <span className="text-xs text-muted-foreground">{labels.unit}</span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="text-xs text-muted-foreground">{labels.note}</figcaption>
    </figure>
  );
}
