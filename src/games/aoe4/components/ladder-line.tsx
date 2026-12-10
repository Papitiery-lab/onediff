import { RankBadge } from "./rank-badge";
import type { PlayerLadder, LadderEntry } from "@/games/aoe4/ladder";

function One({ label, e }: { label: string; e: LadderEntry | null }) {
  if (!e) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-x-1 whitespace-nowrap" title={`${label} ${e.rank ? `#${e.rank} · ` : ""}${e.rating}`}>
      <RankBadge level={e.level} size={16} label={false} />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-semibold tabular-nums text-foreground">{e.rating}</span>
      {e.rank ? <span className="font-mono tabular-nums text-muted-foreground">#{e.rank}</span> : null}
    </span>
  );
}

/** Current solo and team Elo with the world rank, in one small line. */
export function LadderLine({ ladder, solo, team, className }: { ladder: PlayerLadder | undefined; solo: string; team: string; className?: string }) {
  if (!ladder || (!ladder.solo && !ladder.team)) return null;
  return (
    <span className={className ?? "flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs"}>
      <One label={solo} e={ladder.solo} />
      <One label={team} e={ladder.team} />
    </span>
  );
}
