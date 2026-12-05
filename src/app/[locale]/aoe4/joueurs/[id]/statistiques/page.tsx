import { PageSources } from "@/components/common/page-sources";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { mergeGames, parseProfileIds, type AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { Aoe4WorldError, getGameSummary, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import {
  ageAdvice,
  ageTimes,
  civTally,
  durationTally,
  frequentTeammates,
  mapTally,
  averagePlace,
  openingTally,
  titleTally,
  recentForm,
  seasonsOf,
  STATS_FILTERS,
  summary,
} from "@/games/aoe4/aoe4world/player-stats";
import type { Player } from "@/games/aoe4/aoe4world/types";
import { digestGame } from "@/games/aoe4/analysis/game-digest";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";
import { StatBlock, TitleTag, WinRow } from "@/games/aoe4/components/stat-blocks";

type Search = { mode?: string; saison?: string; avec?: string; seul?: string };

/** Games read per account and filter: two pages of the aoe4world list. */
const PAGES = 2;
/** Game summaries read for the age times (cached for days once read). */
const SUMMARIES = 20;

const mmss = (s: number | null) => (s === null ? "—" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);

/** Keys of player.modes that hold the games count of a stats filter (all seasons). */
const modeKeys = (key: string) => (key === "rm_solo" ? ["rm_solo", "rm_1v1_elo"] : /^rm_\dv\d$/.test(key) ? [`${key}_elo`] : [key]);

function gamesIn(players: Player[], key: string) {
  return players.reduce((s, p) => s + Math.max(0, ...modeKeys(key).map((k) => p.modes[k]?.games_count ?? 0)), 0);
}

async function gamesOf(account: number, filter: string) {
  const pages = await Promise.all(
    Array.from({ length: PAGES }, (_, i) =>
      getPlayerGames(account, { limit: 50, page: i + 1, leaderboard: filter }).catch(() => ({ games: [] })),
    ),
  );
  return { account, games: pages.flatMap((p) => p.games) };
}

/** Opening, titles, place in the team and age times of the latest games (from their summaries). */
async function digests(games: AccountGame[]) {
  const out = await Promise.all(
    games.slice(0, SUMMARIES).map(async (g) => {
      const s = await getGameSummary(g.account, g.game.game_id).catch(() => null);
      const d = s && digestGame(s, g.account);
      return d && { ...d, result: g.me?.result ?? null };
    }),
  );
  return out.filter((x) => x !== null);
}

async function Stats({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;

  // Several accounts of one person are added up: the ones named in ?avec=, or the
  // signed-in player's own accounts when this profile is one of them.
  const mine = profileIds(await readSession());
  const extra = sp.seul ? [] : sp.avec ? parseProfileIds(sp.avec, 4) : mine.includes(id) ? mine : [];
  const ids = [id, ...extra.filter((x) => x !== id)].slice(0, 5);

  let players: Player[];
  try {
    players = await Promise.all(ids.map((x) => getPlayer(x)));
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }
  const player = players[0];

  const available = STATS_FILTERS.filter((f) => gamesIn(players, f.key) > 0);
  // By default the ladder played most this season (solo or team), else the mode played most.
  const thisSeason = (key: string) => players.reduce((s, p) => s + (p.modes[key]?.games_count ?? 0), 0);
  const ladder = available.filter((f) => f.key === "rm_solo" || f.key === "rm_team").sort((a, b) => thisSeason(b.key) - thisSeason(a.key))[0];
  const byGames = [...available].sort((a, b) => gamesIn(players, b.key) - gamesIn(players, a.key));
  const filter = available.find((f) => f.key === sp.mode) ?? (ladder && thisSeason(ladder.key) > 0 ? ladder : byGames[0]);
  const keep = { avec: sp.avec, seul: sp.seul };
  const path = `/aoe4/joueurs/${id}/statistiques`;
  const tabQuery = withParams("", keep, {});

  const header = (
    <header className="space-y-1">
      <h1 className="text-4xl font-semibold tracking-tight">{player.name}</h1>
      <p className="text-sm text-muted-foreground">
        {ids.length > 1 ? (
          <>
            Comptes cumulés : {players.map((p) => p.name).join(" + ")} ·{" "}
            <Link className="text-brand-text hover:underline" href={withParams(path, { mode: sp.mode, saison: sp.saison }, { seul: "1" })}>
              voir ce compte seul
            </Link>
          </>
        ) : (
          <>Statistiques tirées des parties publiques sur aoe4world</>
        )}
      </p>
    </header>
  );

  if (!filter) {
    return (
      <div className="space-y-6">
        {header}
        <PlayerTabs id={id} current="statistiques" query={tabQuery} />
        <p className="text-muted-foreground">Aucune partie classée ou rapide pour l’instant.</p>
      </div>
    );
  }

  const all = mergeGames(await Promise.all(ids.map((a) => gamesOf(a, filter.filter))));
  const seasons = seasonsOf(all.map((g) => g.game));
  const season = seasons.find((s) => String(s) === sp.saison) ?? seasons[0];
  const games = season === undefined ? all : all.filter((g) => g.game.season === season);

  const s = summary(games);
  const form = recentForm(games, 10);
  const samples = await digests(games);
  const ages = ageTimes(samples);
  const openings = openingTally(samples);
  const titles = titleTally(samples).slice(0, 6);
  const place = averagePlace(samples);
  const advice = ageAdvice(ages);
  const mates = frequentTeammates(games, ids);
  const civs = civTally(games).slice(0, 6);
  const maps = mapTally(games).slice(0, 8);
  const durations = durationTally(games);
  const isTeam = filter.key !== "rm_solo" && filter.key !== "qm_1v1";

  return (
    <div className="space-y-6">
      {header}
      <PlayerTabs id={id} current="statistiques" query={tabQuery} />

      <div className="space-y-2">
        <FilterLinks
          label="Mode de jeu"
          current={filter.key}
          items={available.map((f) => ({ value: f.key, label: f.label, href: withParams(path, keep, { mode: f.key }) }))}
        />
        {seasons.length > 1 && (
          <FilterLinks
            label="Saison"
            current={String(season)}
            items={seasons.slice(0, 4).map((n) => ({
              value: String(n),
              label: `Saison ${n}`,
              href: withParams(path, keep, { mode: filter.key, saison: String(n) }),
            }))}
          />
        )}
        <p className="text-[13px] text-muted-foreground tabular-nums">
          {s.games} parties · {s.wins} V · {s.losses} D · {s.winRate} %
        </p>
      </div>

      {s.games === 0 ? (
        <p className="text-muted-foreground">Aucune partie dans ce mode pour cette saison.</p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4">
            <StatBlock title="Forme récente" hint="Variation de points, la plus récente à gauche">
              <ol className="flex flex-wrap gap-1.5">
                {form.map((f) => (
                  <li key={f.gameId}>
                    <Link
                      href={`/aoe4/joueurs/${f.account}/parties/${f.gameId}`}
                      title={f.map}
                      aria-label={`${f.result === "win" ? "Victoire" : "Défaite"} sur ${f.map}${f.diff !== null ? `, ${f.diff > 0 ? "+" : ""}${f.diff} points` : ""}`}
                      className={`flex size-13 flex-col items-center justify-center text-background transition-transform hover:-translate-y-0.5 ${
                        f.result === "win" ? "bg-success" : f.result === "loss" ? "bg-danger" : "bg-muted text-foreground"
                      }`}
                    >
                      <span className="font-pixel text-base">{f.result === "win" ? "V" : f.result === "loss" ? "D" : "–"}</span>
                      {f.diff !== null && (
                        <span className="text-[11px] font-semibold tabular-nums">
                          {f.diff > 0 ? "+" : f.diff < 0 ? "−" : ""}
                          {Math.abs(f.diff)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            </StatBlock>

            <StatBlock
              title="Âges en victoire et en défaite"
              hint={`Temps médian de passage, sur les ${samples.length} dernières parties${season ? ` de la saison ${season}` : ""}`}
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th scope="col" className="py-1.5 font-medium">Âge</th>
                    <th scope="col" className="py-1.5 text-right font-medium text-success">En victoire</th>
                    <th scope="col" className="py-1.5 text-right font-medium text-danger">En défaite</th>
                  </tr>
                </thead>
                <tbody>
                  {ages.map((r) => (
                    <tr key={r.key} className="border-t border-border">
                      <td className="py-2.5">
                        {r.label}
                        <div className="text-xs text-muted-foreground">
                          {r.games} partie{r.games > 1 ? "s" : ""}
                        </div>
                      </td>
                      <td className="score py-2.5 text-right tabular-nums">{mmss(r.win)}</td>
                      <td className="score py-2.5 text-right tabular-nums">{mmss(r.loss)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {advice && <p className="border-l-[3px] border-mustard bg-muted/60 p-3 text-sm leading-relaxed">{advice}</p>}
            </StatBlock>

            {isTeam && (
              <StatBlock title="Coéquipiers fréquents" hint={mates.length ? undefined : "Aucun coéquipier vu deux fois sur cette période"}>
                {mates.map((m) => (
                  <WinRow
                    key={m.profileId}
                    name={
                      <Link className="hover:underline" href={`/aoe4/joueurs/${m.profileId}`}>
                        {m.name}
                      </Link>
                    }
                    rate={m.winRate}
                    games={m.games}
                    wins={m.wins}
                  />
                ))}
              </StatBlock>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <StatBlock title="Civilisations">
              {civs.map((c) => (
                <WinRow key={c.key} name={civLabel(c.key)} rate={c.winRate} games={c.games} wins={c.wins} />
              ))}
            </StatBlock>

            <StatBlock title="Ouvertures" hint={openings.length ? "Reconnues à partir des build orders" : "Aucune ouverture reconnue avec assez de certitude"}>
              {openings.map((o) => (
                <WinRow key={o.key} name={o.key} rate={o.winRate} games={o.games} wins={o.wins} />
              ))}
            </StatBlock>

            <StatBlock title="Durée des parties">
              <div className="grid grid-cols-4 items-end gap-2">
                {durations.map((d) => {
                  const lit = d.games ? Math.max(1, Math.round(d.winRate / 10)) : 0;
                  return (
                    <div key={d.key} className="flex flex-col items-center gap-1.5">
                      <span className="score text-sm tabular-nums">{d.games ? `${d.winRate} %` : "—"}</span>
                      <div aria-hidden className="flex h-24 w-full flex-col-reverse gap-0.5">
                        {Array.from({ length: 10 }, (_, i) => (
                          <span key={i} className={`h-full ${i < lit ? (d.winRate >= 50 ? "bg-success" : "bg-danger") : "bg-muted"}`} />
                        ))}
                      </div>
                      <span className="text-center text-xs">{d.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {d.games} partie{d.games > 1 ? "s" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </StatBlock>
          </div>

          <div className="flex flex-col gap-4">
            <StatBlock title="Cartes">
              {maps.map((m) => (
                <WinRow key={m.key} name={m.key} rate={m.winRate} games={m.games} wins={m.wins} />
              ))}
            </StatBlock>

            {titles.length > 0 && (
              <StatBlock
                title="Titres"
                hint={place ? `Place moyenne dans l’équipe : ${String(place.place).replace(".", ",")} sur ${String(place.size).replace(".", ",")}` : undefined}
              >
                <ul className="flex flex-col gap-2">
                  {titles.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2">
                      <TitleTag id={t.id} label={t.label} good={t.good} />
                      <span className="text-[13px] text-muted-foreground">
                        {t.games} partie{t.games > 1 ? "s" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </StatBlock>
            )}
          </div>
        </div>
      )}

      <PageSources>
        Statistiques : les {s.games} dernières parties {filter.label.toLowerCase()}
        {season ? ` de la saison ${season}` : ""} sur aoe4world (au plus {PAGES * 50} par compte).
      </PageSources>
    </div>
  );
}

export default function PlayerStatsPage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/statistiques">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Calcul des statistiques…</p>}>
      <Stats params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
