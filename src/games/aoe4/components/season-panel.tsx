import type { ModeStats, Player, SeasonStats } from "@/games/aoe4/aoe4world/types";
import { rankLevelLabel, rankProgress } from "@/games/aoe4/aoe4world/stats";
import { RankBadge } from "./rank-badge";

const LADDERS = [
  { key: "rm_solo", label: "Solo" },
  { key: "rm_team", label: "En équipe" },
] as const;

const nf = new Intl.NumberFormat("fr-FR");
const pct = (n?: number) => (n === undefined ? "–" : `${n.toFixed(1).replace(".", ",")} %`);

/** Best past season of a ladder, by points. */
function bestPast(m?: ModeStats): SeasonStats | undefined {
  return (m?.previous_seasons ?? []).filter((s) => s.games_count && s.rank_level && s.rank_level !== "unranked").sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
}

/** "90 points avant Or III", with how much of the current division is done. */
function NextRank({ rating }: { rating: number }) {
  const r = rankProgress(rating);
  if (!r.next) return <p className="text-sm text-muted-foreground">Division la plus haute atteinte.</p>;
  return (
    <div className="space-y-1 pt-1">
      <p className="text-sm">
        <span className="font-pixel tabular-nums">{r.missing}</span> point{r.missing > 1 ? "s" : ""} avant {rankLevelLabel(r.next.level)}
      </p>
      <div
        className="h-1.5 w-44 max-w-full bg-muted"
        role="progressbar"
        aria-label={`Progression vers ${rankLevelLabel(r.next.level)}`}
        aria-valuenow={Math.round(100 * r.progress)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full bg-brand" style={{ width: `${Math.round(100 * r.progress)}%` }} />
      </div>
    </div>
  );
}

function LadderCard({ label, m, season }: { label: string; m?: ModeStats; season: number | undefined }) {
  const best = bestPast(m);
  const ranked = !!m && m.games_count > 0 && !!m.rank_level && m.rank_level !== "unranked";
  return (
    <div className="flex items-center gap-5 border-2 border-foreground bg-card p-4 shadow-[4px_4px_0_var(--mustard),8px_8px_0_var(--shadow-hard)] sm:p-5">
      <RankBadge level={ranked ? m!.rank_level : "unranked"} size={88} label={false} />
      <div className="min-w-0 space-y-1">
        <p className="font-pixel text-[11px] uppercase text-muted-foreground">
          {label}
          {season ? ` · saison ${season}` : ""}
        </p>
        <p className="font-pixel text-xl uppercase sm:text-2xl">{ranked ? rankLevelLabel(m!.rank_level) : "Non classé"}</p>
        {ranked ? (
          <>
            <p className="tabular-nums">
              <span className="font-pixel text-3xl">{m!.rating}</span>
              <span className="text-sm text-muted-foreground"> points · {nf.format(m!.rank ?? 0)}ᵉ mondial</span>
            </p>
            <p className="text-sm text-muted-foreground tabular-nums">
              {m!.games_count} parties · {m!.wins_count} V · {m!.losses_count} D · {pct(m!.win_rate)}
            </p>
            <NextRank rating={m!.rating ?? 0} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {m && m.games_count > 0 ? `${m.games_count} parties, placement en cours.` : "Aucune partie classée cette saison."}
          </p>
        )}
        {!ranked && best && (
          <p className="text-sm text-muted-foreground">
            Meilleur rang passé : {rankLevelLabel(best.rank_level)} ({best.rating} points, saison {best.season})
          </p>
        )}
      </div>
    </div>
  );
}

/** Current season of the two ranked ladders, big, then past seasons, small. */
export function SeasonPanel({ player }: { player: Player }) {
  const season = player.modes.rm_solo?.season ?? player.modes.rm_team?.season;
  const past = new Map<number, Partial<Record<"rm_solo" | "rm_team", SeasonStats>>>();
  for (const { key } of LADDERS) {
    for (const s of player.modes[key]?.previous_seasons ?? []) {
      if (!s.games_count) continue;
      past.set(s.season, { ...past.get(s.season), [key]: s });
    }
  }
  const seasons = [...past.entries()].sort((a, b) => b[0] - a[0]);

  return (
    <section aria-labelledby="saison" className="space-y-6">
      <h2 id="saison" className="sr-only">
        Saison en cours
      </h2>
      <div className="grid gap-5 md:grid-cols-2">
        {LADDERS.map((l) => (
          <LadderCard key={l.key} label={l.label} m={player.modes[l.key]} season={season} />
        ))}
      </div>
      {seasons.length > 0 && (
        <div className="space-y-2">
          <p className="font-pixel text-[11px] uppercase text-muted-foreground">Saisons passées</p>
          <ul className="flex gap-2 overflow-x-auto pb-2">
            {seasons.map(([n, s]) => (
              <li key={n} className="min-w-36 shrink-0 rounded-xl border border-border bg-card px-3 py-2">
                <p className="font-pixel text-[10px] uppercase text-muted-foreground">Saison {n}</p>
                {LADDERS.map((l) => {
                  const x = s[l.key];
                  return (
                    <div key={l.key} className="mt-1 flex items-center gap-2 text-xs">
                      <RankBadge level={x?.rank_level ?? "unranked"} size={22} label={false} />
                      <span className="w-12 text-muted-foreground">{l.label === "Solo" ? "Solo" : "Équipe"}</span>
                      <span className="truncate">{x ? `${rankLevelLabel(x.rank_level) ?? "–"} · ${x.rating ?? "–"}` : "–"}</span>
                    </div>
                  );
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
