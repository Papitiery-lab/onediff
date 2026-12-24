import { playerPageMetadata } from "@/games/aoe4/seo";
import { PageBand } from "@/components/common/page-band";
import { PageSources } from "@/components/common/page-sources";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { AccountSwitch } from "@/games/aoe4/components/account-switch";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { mergeGames, parseProfileIds, type AccountGame } from "@/games/aoe4/aoe4world/accounts";
import { Aoe4WorldError, getAllPlayerGames, getPlayer } from "@/games/aoe4/aoe4world/client";
import { recap } from "@/games/aoe4/analysis/recap";
import { RecapBlock } from "@/games/aoe4/components/recap-block";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import {
  ageAdvice,
  ageTimes,
  civTally,
  durationTally,
  frequentRivals,
  frequentTeammates,
  teamStacks,
  mapTally,
  averagePlace,
  bestAndWorst,
  topAndBottom,
  byWinRate,
  enemyCivTally,
  enemyOpeningTally,
  matchupTally,
  openingTally,
  titleTally,
  recentForm,
  seasonsOf,
  STATS_FILTERS,
  summary,
} from "@/games/aoe4/aoe4world/player-stats";
import type { Player } from "@/games/aoe4/aoe4world/types";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";
import { CivSlugFlag, flagSrc } from "@/games/aoe4/components/civ-flag";
import { StatBlock, TitleTag, WinRow } from "@/games/aoe4/components/stat-blocks";
import { getLocale, getTranslations } from "next-intl/server";
import type { Lang } from "@/i18n/format";
import { digestLabel, titleHelp } from "@/games/aoe4/analysis/digest-labels";

type Search = { mode?: string; saison?: string; avec?: string; seul?: string };

/** Game summaries read for the age times (cached for days once read). */
const SUMMARIES = 25;
/** Games a map needs to enter the best and worst tops: enough for its win rate to mean something, less on a short list. */
const mapMinGames = (games: number) => (games >= 100 ? 10 : games >= 30 ? 5 : 3);
/** Summaries read for the strategies, across seasons (most overlap with the ones above). */
const STRATEGY_SUMMARIES = 30;

/** Past this, a game not read yet is left out (it fills the cache for the next visit): filters stay quick. */
const DIGEST_WAIT_MS = 1500;

const mmss = (s: number | null) => (s === null ? "—" : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`);

/** Keys of player.modes that hold the games count of a stats filter (all seasons). */
const modeKeys = (key: string) => (key === "rm_solo" ? ["rm_solo", "rm_1v1_elo"] : /^rm_\dv\d$/.test(key) ? [`${key}_elo`] : [key]);

function gamesIn(players: Player[], key: string) {
  return players.reduce((s, p) => s + Math.max(0, ...modeKeys(key).map((k) => p.modes[k]?.games_count ?? 0)), 0);
}

async function gamesOf(account: number, filter: string) {
  return { account, games: await getAllPlayerGames(account, filter) };
}

/** Opening, titles, place in the team and age times of the latest games (from their summaries). */
async function digests(games: AccountGame[]) {
  const out = await Promise.all(
    games.map(async (g) => {
      const d = await digestOrNull(g.account, g.game.game_id, DIGEST_WAIT_MS);
      return d && { ...d, gameId: g.game.game_id, result: g.me?.result ?? null };
    }),
  );
  return out.filter((x) => x !== null);
}


type Digest = Awaited<ReturnType<typeof digests>>[number];
type Read = Promise<Map<number, Digest>>;
const pick = (read: Map<number, Digest>, games: AccountGame[]) => games.flatMap((g) => read.get(g.game.game_id) ?? []);

/** Place kept for a block that waits on the game summaries, so the page doesn't jump when it arrives. */
function BlockSkeleton({ title, h }: { title: string; h: string }) {
  return (
    <StatBlock title={title}>
      <div className={`${h} animate-pulse rounded-md bg-muted/40`} aria-hidden />
    </StatBlock>
  );
}

/** The recap of the latest games, from the ratings the summaries gave (a game with no rating is left out). */
async function RecapSection({ read, games, id }: { read: Read; games: AccountGame[]; id: number }) {
  const samples = pick(await read, games).map((d) => ({ rating: d.rating, axes: d.ratingAxes, result: d.result === "win" ? ("win" as const) : d.result === "loss" ? ("loss" as const) : null }));
  const r = recap(samples);
  return r ? <RecapBlock recap={r} count={games.length} href={`/aoe4/joueurs/${id}/progression#bilan`} /> : null;
}

async function StrategiesBlock({ read, games }: { read: Read; games: AccountGame[] }) {
  const t = await getTranslations("Aoe4Stats");
  const lang = (await getLocale()) as Lang;
  const strategySamples = pick(await read, games);
  const myOpenings = bestAndWorst(openingTally(strategySamples));
  const theirs = bestAndWorst(enemyOpeningTally(strategySamples));
  return (
          <StatBlock fold title={t("strategies")} hint={t("strategiesHint", { count: strategySamples.length })}>
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <div className="flex flex-col gap-3">
                <p className="font-pixel text-xs uppercase text-success">{t("myWinning")}</p>
                {myOpenings.good.length === 0 && <p className="text-[13px] text-muted-foreground">{t("notEnough")}</p>}
                {myOpenings.good.map((o) => (
                  <WinRow key={o.key} name={digestLabel(o.key, lang)} rate={o.winRate} games={o.games} wins={o.wins} />
                ))}
              </div>
              <div className="flex flex-col gap-3">
                <p className="font-pixel text-xs uppercase text-danger">{t("theirWinning")}</p>
                {theirs.bad.length === 0 && <p className="text-[13px] text-muted-foreground">{t("notEnough")}</p>}
                {theirs.bad.map((o) => (
                  <WinRow key={o.key} name={digestLabel(o.key, lang)} rate={o.winRate} games={o.games} wins={o.wins} />
                ))}
              </div>
            </div>
          </StatBlock>
  );
}

async function AgesBlock({ read, games, season, lang }: { read: Read; games: AccountGame[]; season: number | undefined; lang: Lang }) {
  const t = await getTranslations("Aoe4Stats");
  const samples = pick(await read, games);
  const ages = ageTimes(samples);
  const advice = ageAdvice(ages, lang);
  return (
            <StatBlock fold
              title={t("ages")}
              hint={season ? t("agesHintSeason", { count: samples.length, season }) : t("agesHint", { count: samples.length })}
            >
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th scope="col" className="py-1.5 font-medium">{t("ageCol")}</th>
                    <th scope="col" className="py-1.5 text-right font-medium text-success">{t("inWin")}</th>
                    <th scope="col" className="py-1.5 text-right font-medium text-danger">{t("inLoss")}</th>
                  </tr>
                </thead>
                <tbody>
                  {ages.map((r) => (
                    <tr key={r.key} className="border-t border-border">
                      <td className="py-2.5">
                        {t("age", { key: r.key })}
                        <div className="text-xs text-muted-foreground">
                          {t("games", { count: r.games })}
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
  );
}

async function OpeningsBlock({ read, games }: { read: Read; games: AccountGame[] }) {
  const t = await getTranslations("Aoe4Stats");
  const lang = (await getLocale()) as Lang;
  const openings = openingTally(pick(await read, games));
  return (
            <StatBlock fold title={t("openings")} hint={openings.length ? t("openingsHint") : t("noOpenings")}>
              {openings.map((o) => (
                <WinRow key={o.key} name={digestLabel(o.key, lang)} rate={o.winRate} games={o.games} wins={o.wins} />
              ))}
            </StatBlock>
  );
}

async function TitlesBlock({ read, games, lang }: { read: Read; games: AccountGame[]; lang: Lang }) {
  const t = await getTranslations("Aoe4Stats");
  const samples = pick(await read, games);
  const titles = titleTally(samples).slice(0, 6);
  const place = averagePlace(samples);
  return (
    <>
            {titles.length > 0 && (
              <StatBlock fold
                title={t("titles")}
                hint={place ? t("avgPlace", { place: lang === "en" ? String(place.place) : String(place.place).replace(".", ","), size: lang === "en" ? String(place.size) : String(place.size).replace(".", ",") }) : undefined}
              >
                <ul className="flex flex-col gap-2">
                  {titles.map((ti) => (
                    <li key={ti.id} className="flex items-center justify-between gap-2">
                      <TitleTag id={ti.id} label={digestLabel(ti.label, lang)} good={ti.good} help={titleHelp(ti.id, lang)} />
                      <span className="text-[13px] text-muted-foreground">
                        {t("games", { count: ti.games })}
                      </span>
                    </li>
                  ))}
                </ul>
              </StatBlock>
            )}
    </>
  );
}

async function Stats({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Stats");
  const pc = (n: number) => (lang === "en" ? `${n}%` : `${n} %`);

  // Several accounts of one person are added up: the ones named in ?avec=, or the
  // signed-in player's own accounts when this profile is one of them.
  const mine = await myProfiles();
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

  // The player's own accounts: all added up, or each one on its own.
  const own = !sp.avec && mine.length > 1 && mine.includes(id);
  const filters = { mode: sp.mode, saison: sp.saison };
  const switcher = own && (
    <Suspense fallback={null}>
      <AccountSwitch
        accounts={mine}
        current={ids.length > 1 ? "all" : id}
        allHref={withParams(`/aoe4/joueurs/${mine[0]}/statistiques`, filters, {})}
        accountHref={(x) => withParams(`/aoe4/joueurs/${x}/statistiques`, filters, { seul: "1" })}
      />
    </Suspense>
  );

  const header = (
    <header className="space-y-1">
      <PageBand tone="aoe4" title={player.name} />
      <p className="text-sm text-muted-foreground">
        {ids.length > 1 ? (
          <>
            {t("combined", { names: players.map((p) => p.name).join(" + ") })}
            {!own && (
              <>
                {" "}·{" "}
                <Link className="text-brand-text hover:underline" href={withParams(path, { mode: sp.mode, saison: sp.saison }, { seul: "1" })}>
                  {t("thisOnly")}
                </Link>
              </>
            )}
          </>
        ) : (
          <>{t("fromPublic")}</>
        )}
      </p>
    </header>
  );

  if (!filter) {
    return (
      <div className="space-y-6">
        {header}
        {switcher}
        <PlayerTabs id={id} current="statistiques" query={tabQuery} own={mine.includes(id)} />
        <p className="text-muted-foreground">{t("noGames")}</p>
      </div>
    );
  }

  const all = mergeGames(await Promise.all(ids.map((a) => gamesOf(a, filter.filter))));
  const seasons = seasonsOf(all.map((g) => g.game));
  // Every season by default (Martin, 06/12), then one season at a time.
  const season = seasons.find((s) => String(s) === sp.saison);
  const games = season === undefined ? all : all.filter((g) => g.game.season === season);

  const s = summary(games);
  const form = recentForm(games, 10);
  // One read per game: the season's latest games and the latest games of every season.
  const wanted = [...new Map([...games.slice(0, SUMMARIES), ...all.slice(0, STRATEGY_SUMMARIES)].map((g) => [g.game.game_id, g])).values()];
  // Not awaited: the blocks read from the summaries stream in, the rest of the page shows at once.
  const read: Read = digests(wanted).then((list) => new Map(list.map((d) => [d.gameId, d])));
  const mates = frequentTeammates(games, ids);
  const stacks = teamStacks(games, ids);
  const rivals = frequentRivals(games, ids);
  const civs = civTally(games).sort((a, b) => b.games - a.games || b.winRate - a.winRate).slice(0, 10);
  const civTotal = Math.max(1, civTally(games).reduce((n, c) => n + c.games, 0));
  const enemyCivs = byWinRate(enemyCivTally(games), 2).reverse().slice(0, 10);
  // Two tops by win rate (Martin, 23/12), over maps played enough for the rate to mean something.
  const mapMin = mapMinGames(games.length);
  const maps = topAndBottom(mapTally(games), mapMin);
  const durations = durationTally(games);
  const isTeam = filter.key !== "rm_solo" && filter.key !== "qm_1v1";
  // Matchups need many games: every season read, ranked only (Martin, 07/12), 1v1 apart from team games.
  const rankedSolo = all.filter((g) => g.game.kind === "rm_solo" || g.game.kind === "rm_1v1");
  const rankedTeam = all.filter((g) => /^rm_(team|[2-4]v[2-4])/.test(g.game.kind));
  const matchupBlocks = [
    { id: "solo", title: t("matchupsSolo"), hint: t("matchupsSoloHint", { count: rankedSolo.length }), team: false, list: bestAndWorst(matchupTally(rankedSolo, false)), count: rankedSolo.length },
    { id: "team", title: t("matchupsTeam"), hint: t("matchupsTeamHint", { count: rankedTeam.length }), team: true, list: bestAndWorst(matchupTally(rankedTeam, true)), count: rankedTeam.length },
  ].filter((m) => m.count > 0);
  const matchupName = (key: string) => {
    const [a, b] = key.split(">");
    return b ? (
      <span className="flex items-center gap-1.5">
        <CivSlugFlag civ={a} lang={lang} className="h-5" />
        <span aria-hidden className="text-muted-foreground">›</span>
        <CivSlugFlag civ={b} lang={lang} className="h-5" />
      </span>
    ) : (
      <CivSlugFlag civ={a} lang={lang} className="h-5" />
    );
  };

  return (
    <div className="space-y-6">
      {header}
      {switcher}
      <PlayerTabs id={id} current="statistiques" query={tabQuery} own={mine.includes(id)} />

      <div className="space-y-2">
        <FilterLinks
          label={t("gameMode")}
          current={filter.key}
          items={available.map((f) => ({ value: f.key, label: t("filter", { key: f.key }), href: withParams(path, keep, { mode: f.key }) }))}
        />
        {seasons.length > 1 && (
          <FilterLinks
            label={t("season")}
            current={season === undefined ? "all" : String(season)}
            items={[
              { value: "all", label: t("allSeasons"), href: withParams(path, keep, { mode: filter.key }) },
              ...seasons.map((n) => ({
                value: String(n),
                label: t("seasonN", { n }),
                href: withParams(path, keep, { mode: filter.key, saison: String(n) }),
              })),
            ]}
          />
        )}
        <p className="text-[13px] text-muted-foreground tabular-nums">
          {t("record", { games: s.games, wins: s.wins, losses: s.losses, rate: s.winRate })}
        </p>
      </div>

      {s.games > 0 && (
        <Suspense fallback={<BlockSkeleton title={t("recapSoon")} h="h-28" />}>
          <RecapSection read={read} games={games.slice(0, SUMMARIES)} id={id} />
        </Suspense>
      )}

      {s.games > 0 && (
        <StatBlock title={t("civsTitle")} hint={t("civsHint")}>
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p className="font-pixel text-xs uppercase text-success">{t("myCivs")}</p>
              {civs.map((c) => (
                <WinRow
                  key={c.key}
                  name={
                    <span className="flex items-center gap-2">
                      <CivName civ={c.key} lang={lang} />
                      <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">{Math.round((100 * c.games) / civTotal)} %</span>
                    </span>
                  }
                  rate={c.winRate}
                  games={c.games}
                  wins={c.wins}
                />
              ))}
            </div>
            <div className="flex flex-col gap-3">
              <p className="font-pixel text-xs uppercase text-danger">{t("enemyCivs")}</p>
              {enemyCivs.length === 0 && <p className="text-[13px] text-muted-foreground">{t("notEnough")}</p>}
              {enemyCivs.map((c) => (
                <WinRow key={c.key} name={<CivName civ={c.key} lang={lang} />} rate={c.winRate} games={c.games} wins={c.wins} />
              ))}
            </div>
          </div>
        </StatBlock>
      )}

      {all.length > 0 && (
        <div className="grid items-start gap-4">
          {matchupBlocks.map((m) => (
            <StatBlock fold key={m.id} title={m.title} hint={m.hint}>
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {(["good", "bad"] as const).map((side) => (
                  <div key={side} className="flex flex-col gap-3">
                    <p className={`font-pixel text-xs uppercase ${side === "good" ? "text-success" : "text-danger"}`}>{t(side === "good" ? "favourable" : "unfavourable")}</p>
                    {m.list[side].length === 0 && <p className="text-[13px] text-muted-foreground">{t("notEnough")}</p>}
                    {m.list[side].map((x) => (
                      <WinRow key={x.key} name={matchupName(x.key)} rate={x.winRate} games={x.games} wins={x.wins} />
                    ))}
                  </div>
                ))}
              </div>
            </StatBlock>
          ))}

          <Suspense fallback={<BlockSkeleton title={t("strategies")} h="h-40" />}>
            <StrategiesBlock read={read} games={all.slice(0, STRATEGY_SUMMARIES)} />
          </Suspense>
        </div>
      )}

      {s.games === 0 ? (
        <p className="text-muted-foreground">{t("noneSeason")}</p>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-4">
            <StatBlock fold title={t("form")} hint={t("formHint")}>
              <ol className="flex flex-wrap gap-1.5">
                {form.map((f) => (
                  <li key={f.gameId}>
                    <Link
                      href={`/aoe4/joueurs/${f.account}/parties/${f.gameId}`}
                      title={f.map}
                      aria-label={`${t("formAria", { result: f.result === "win" ? "win" : "loss", map: f.map })}${f.diff !== null ? t("formPoints", { diff: `${f.diff > 0 ? "+" : ""}${f.diff}` }) : ""}`}
                      className={`flex size-13 flex-col items-center justify-center text-background transition-transform hover:-translate-y-0.5 ${
                        f.result === "win" ? "bg-success" : f.result === "loss" ? "bg-danger" : "bg-muted text-foreground"
                      }`}
                    >
                      <span className="font-pixel text-base">{f.result === "win" ? t("winShort") : f.result === "loss" ? t("lossShort") : "–"}</span>
                      {f.diff !== null && (
                        <span className="text-xs font-semibold tabular-nums">
                          {f.diff > 0 ? "+" : f.diff < 0 ? "−" : ""}
                          {Math.abs(f.diff)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            </StatBlock>

            <Suspense fallback={<BlockSkeleton title={t("ages")} h="h-64" />}>
              <AgesBlock read={read} games={games.slice(0, SUMMARIES)} season={season} lang={lang} />
            </Suspense>

            {rivals.length > 0 && (
              <StatBlock fold title={t("rivals")} hint={t("rivalsHint")}>
                {rivals.map((r) => (
                  <WinRow
                    key={r.profileId}
                    name={
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <Link className="hover:underline" href={`/aoe4/joueurs/${r.profileId}`}>
                          {r.name}
                        </Link>
                        <span className="text-xs font-normal text-muted-foreground">{r.civs.map((c) => civLabel(c, lang)).join(", ")}</span>
                        <Link className="text-xs font-normal text-brand-text hover:underline" href={`/aoe4/joueurs/${id}/comparer?b=${r.profileId}`}>
                          {t("compareWith")}
                        </Link>
                      </span>
                    }
                    rate={r.winRate}
                    games={r.games}
                    wins={r.wins}
                  />
                ))}
              </StatBlock>
            )}

            {isTeam && (
              <StatBlock fold title={t("mates")} hint={mates.length ? undefined : t("noMates")}>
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

            {/* Pages d'équipe (Martin, 17/12): the same usual teammates together, best line-ups and maps. */}
            {isTeam &&
              stacks.map((st) => (
                <StatBlock fold
                  key={st.mates.map((m) => m.profileId).join("+")}
                  title={t("stackTitle", { names: st.mates.map((m) => m.name).join(" + ") })}
                  hint={t("stackHint", { games: st.games, rate: st.winRate })}
                >
                  {st.comps.length > 0 && <p className="text-xs text-muted-foreground">{t("stackComps")}</p>}
                  {st.comps.map((c) => (
                    <WinRow
                      key={c.key}
                      name={
                        <span className="flex items-center gap-1">
                          {c.key.split("+").map((civ, i) => (
                            <CivSlugFlag key={i} civ={civ} lang={lang} className="h-5" />
                          ))}
                        </span>
                      }
                      rate={c.winRate}
                      games={c.games}
                      wins={c.wins}
                    />
                  ))}
                  {st.maps.length > 0 && <p className="pt-1 text-xs text-muted-foreground">{t("stackMaps")}</p>}
                  {st.maps.map((m) => (
                    <WinRow key={m.key} name={m.key} rate={m.winRate} games={m.games} wins={m.wins} />
                  ))}
                </StatBlock>
              ))}
          </div>

          <div className="flex flex-col gap-4">
            <Suspense fallback={<BlockSkeleton title={t("openings")} h="h-32" />}>
              <OpeningsBlock read={read} games={games.slice(0, SUMMARIES)} />
            </Suspense>

            <StatBlock fold title={t("durations")}>
              <div className="grid grid-cols-4 items-end gap-2">
                {durations.map((d) => {
                  const lit = d.games ? Math.max(1, Math.round(d.winRate / 10)) : 0;
                  return (
                    <div key={d.key} className="flex flex-col items-center gap-1.5">
                      <span className="score text-sm tabular-nums">{d.games ? pc(d.winRate) : "—"}</span>
                      <div aria-hidden className="flex h-24 w-full flex-col-reverse gap-0.5">
                        {Array.from({ length: 10 }, (_, i) => (
                          <span key={i} className={`h-full ${i < lit ? (d.winRate >= 50 ? "bg-success" : "bg-danger") : "bg-muted"}`} />
                        ))}
                      </div>
                      <span className="text-center text-xs">{t("duration", { key: d.key })}</span>
                      <span className="text-xs text-muted-foreground">
                        {t("games", { count: d.games })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </StatBlock>
          </div>

          <div className="flex flex-col gap-4">
            <StatBlock fold title={t("maps")} hint={t("mapsHint", { min: mapMin })}>
              {maps.best.length === 0 && <p className="text-[13px] text-muted-foreground">{t("notEnough")}</p>}
              {maps.best.length > 0 && <p className="text-xs text-muted-foreground">{t("mapsBest")}</p>}
              {maps.best.map((m) => (
                <WinRow key={m.key} name={m.key} rate={m.winRate} games={m.games} wins={m.wins} />
              ))}
              {maps.worst.length > 0 && <p className="pt-1 text-xs text-muted-foreground">{t("mapsWorst")}</p>}
              {maps.worst.map((m) => (
                <WinRow key={m.key} name={m.key} rate={m.winRate} games={m.games} wins={m.wins} />
              ))}
            </StatBlock>

            <Suspense fallback={null}>
              <TitlesBlock read={read} games={games.slice(0, SUMMARIES)} lang={lang} />
            </Suspense>
          </div>
        </div>
      )}

      <PageSources>
        {season
          ? t("sourcesSeason", { count: s.games, filter: t("filterLower", { key: filter.key }), season, max: 1200 })
          : t("sources", { count: s.games, filter: t("filterLower", { key: filter.key }), max: 1200 })}
      </PageSources>
    </div>
  );
}

/** A civilization with its flag. */
function CivName({ civ, lang }: { civ: string; lang: Lang }) {
  return (
    <span className="flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- small local flag */}
      <img src={flagSrc(civ)} alt="" width={30} height={16} className="h-4 w-auto rounded-[2px]" />
      {civLabel(civ, lang)}
    </span>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/statistiques">) {
  return playerPageMetadata("playerStats", (await params).id, "/statistiques");
}

export default async function PlayerStatsPage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/statistiques">) {
  const t = await getTranslations("Aoe4Stats");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Stats params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
