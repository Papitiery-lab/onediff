import { FoldSection } from "@/components/common/fold-section";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { Link, redirect } from "@/i18n/navigation";
import { FollowButtons } from "@/games/aoe4/components/follow-buttons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DraftSeriesSection } from "@/games/aoe4/components/draft-series";
import { ProfileLivePlan } from "@/games/aoe4/live/profile-live-plan";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Aoe4WorldError, getPlayer, getPlayerGames, getSeasonPeaks } from "@/games/aoe4/aoe4world/client";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { LastGameCards } from "@/games/aoe4/components/last-game-cards";
import { ScoutSection } from "@/games/aoe4/components/scout-section";
import { MmrSteps } from "@/games/aoe4/components/mmr-steps";
import { pointsFromGames } from "@/games/aoe4/aoe4world/rating-history";
import { isListedMode, modeLabel, modeOrder } from "@/games/aoe4/aoe4world/labels";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { Peak, SeasonPanel } from "@/games/aoe4/components/season-panel";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";
import { getLocale, getTranslations } from "next-intl/server";
import { pct, type Lang } from "@/i18n/format";
import { proOfProfile } from "@/esport/pros";
import { playerHref } from "@/esport/components/format";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { AccountSwitch } from "@/games/aoe4/components/account-switch";

/** When the account belongs to a pro (aoe4world's esports list), a link to their tournament profile. */
async function ProLink({ id }: { id: number }) {
  const name = await proOfProfile(id);
  if (!name) return null;
  const t = await getTranslations("EsportPro");
  return (
    <Link href={playerHref(name)} className="inline-flex items-center gap-1.5 text-sm hover:underline">
      <span className="border border-mustard bg-mustard/15 px-1.5 py-0.5 font-pixel text-xs leading-none uppercase">{t("proBadge")}</span>
      <span className="text-brand-text">{t("proSheet")}</span>
    </Link>
  );
}

/** Someone else's profile: a small trail above the name, since the "Moi" tab stays off (Martin, 06/12). */
async function PlayerCrumb({ name }: { name: string }) {
  const t = await getTranslations("Nav");
  return (
    <p className="mb-1 flex items-center gap-1 text-sm text-muted-foreground">
      <Link href="/aoe4/recherche" className="hover:text-foreground">
        {t("player")}
      </Link>
      <ChevronRight className="size-3.5" aria-hidden />
      <span className="truncate text-foreground/80">{name}</span>
    </p>
  );
}

/** On one of the player's own accounts: switch to all their accounts' games, or to another account. The badges live in the overview, not here (Martin, 06/12). */
async function OwnAccounts({ id, mine }: { id: number; mine: number[] }) {
  return <AccountSwitch accounts={mine} current={id} allHref="/aoe4/moi/parties" accountHref={(x) => `/aoe4/joueurs/${x}`} />;
}

type Search = { mode?: string; page?: string };
/** MMR staircase of the ladder played most this season, on its latest 50 games. */
async function MmrSection({ id, ladder, label }: { id: number; ladder: { key: "rm_team" | "rm_solo"; games: number }; label: string }) {
  const ladderGames = ladder.games > 0 ? (await getPlayerGames(id, { limit: 50, leaderboard: ladder.key }).catch(() => ({ games: [] }))).games : [];
  // MMR of every game (placement games have no ladder points yet), on one scale.
  const withMmr = ladderGames.map((g) => ({
    ...g,
    teams: g.teams.map((team) => team.map((x) => ({ player: { ...x.player, rating: x.player.mmr ?? null, rating_diff: x.player.mmr_diff ?? null } }))),
  }));
  return <MmrSteps points={pointsFromGames(withMmr, id).slice(-30)} label={label} />;
}

async function Profile({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const sp = await searchParams;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Player");
  // The full history now lives on the Games tab: old links with a mode or a page go there.
  if (sp.mode || sp.page) redirect({ href: `/aoe4/joueurs/${id}/parties?${new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][])}`, locale: lang });

  let player, games, mine, peaks;
  try {
    // The signed-in player's accounts are read with the profile (a cookie or one database read), so the
    // blocks that depend on them are in the first display instead of pushing the page down later.
    [player, games, mine, peaks] = await Promise.all([getPlayer(id), getPlayerGames(id, { limit: 20 }), myProfiles(), getSeasonPeaks(id)]);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }

  const modes = Object.entries(player.modes)
    .filter(([key, m]) => m.games_count > 0 && m.rating !== undefined && key !== "rm_1v1" && isListedMode(key))
    .sort((a, b) => modeOrder(a[0]) - modeOrder(b[0]));
  const main = [...modes].sort((a, b) => b[1].games_count - a[1].games_count)[0];

  // Staircase of the ladder played most this season (team or solo), on its latest games.
  const ladder = (["rm_team", "rm_solo"] as const)
    .map((key) => ({ key, games: player.modes[key]?.games_count ?? 0, season: player.modes[key]?.season }))
    .sort((a, b) => b.games - a.games)[0];

  const recent = games.games.map((g) => ({ g, me: g.teams.flat().find((t) => t.player.profile_id === id)?.player }));
  // On their own profile, a player with several accounts sees the latest games of all of them, as on the AoE IV home
  // (Martin, 29/12). Read per request for the signed-in owner only: any other visitor gets this account's games alone.
  const siblings = mine.includes(id) ? mine.filter((x) => x !== id).slice(0, 4) : [];
  const siblingGames = await Promise.all(siblings.map(async (account) => ({ account, games: (await getPlayerGames(account, { limit: 6 }).catch(() => ({ games: [] }))).games })));
  const last = mergeGames([{ account: id, games: games.games }, ...siblingGames])
    .filter((g) => g.me?.result === "win" || g.me?.result === "loss")
    .slice(0, 4);
  const wins = recent.filter((r) => r.me?.result === "win").length;

  return (
    <Reveal className="space-y-8">
      <header data-reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!mine.includes(id) && <PlayerCrumb name={player.name} />}
          <h1 className="text-4xl font-semibold tracking-tight">{player.name}</h1>
          <a
            className="mt-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            href={player.site_url}
          >
            {player.country?.toUpperCase()} · {t("seeOnAoe4world")} <ExternalLink className="size-3" />
          </a>
          {/* min-h: the follow buttons stream in without moving the page. */}
          <div className="mt-3 flex min-h-9 flex-wrap items-center gap-3">
            <Suspense fallback={null}>
              <FollowButtons id={id} />
            </Suspense>
            <Suspense fallback={null}>
              <ProLink id={id} />
            </Suspense>
          </div>
        </div>
      </header>

      <ProfileLivePlan id={id} lang={lang === "en" ? "en" : "fr"} />

      {mine.includes(id) && <OwnAccounts id={id} mine={mine} />}

      <PlayerTabs id={id} current="profil" own={mine.includes(id)} />

      {/* First thing on the profile (Martin, 25/12): the 4 latest finished games, as on the AoE IV home. */}
      <section id="dernieres-parties" className="scroll-mt-24">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold">
            {t("recentGames")}
            {siblings.length > 0 && <span className="block text-sm font-normal text-muted-foreground">{t("recentAllAccounts")}</span>}
          </h2>
          <Link className="inline-flex min-h-10 shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium text-brand-text hover:underline" href={siblings.length > 0 ? "/aoe4/moi/parties" : `/aoe4/joueurs/${id}/parties`}>
            {t("allGames")}
          </Link>
        </div>
        {last.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{t("noGames")}</p>
        ) : (
          <Suspense fallback={<div className="h-44 animate-pulse rounded-xl bg-muted/40" aria-hidden />}>
            <LastGameCards last={last} />
          </Suspense>
        )}
      </section>

      <div data-reveal>
        <SeasonPanel player={player} peaks={peaks} />
      </div>

      {/* Streams in after the profile: one more cached request for the ladder's latest games. */}
      <Suspense
        fallback={
          // Same box as MmrSteps (caption, then a 720 × 150 chart), so the page doesn't jump when it arrives.
          <div className="space-y-2 rounded-xl border border-border bg-card p-4" aria-hidden>
            <div className="h-5" />
            <div className="aspect-[720/150] w-full animate-pulse rounded bg-muted/40" />
          </div>
        }
      >
        <MmrSection id={id} ladder={ladder} label={t("mmrIn", { ladder: ladder.key === "rm_team" ? "team" : "solo" })} />
      </Suspense>

      <section className="grid gap-3 sm:grid-cols-3">
        {main && (
          <Card data-reveal>
            <CardHeader>
              <p className="text-xs text-muted-foreground">{modeLabel(main[0], lang)}</p>
              <CardTitle className="score text-3xl tabular-nums">
                <CountUp value={main[1].rating ?? 0} />
              </CardTitle>
              <p className="text-xs text-muted-foreground">{t("max", { n: main[1].max_rating ?? 0 })}</p>
            </CardHeader>
          </Card>
        )}
        <Card data-reveal>
          <CardHeader>
            <p className="text-xs text-muted-foreground">{t("formOver", { count: recent.length })}</p>
            <CardTitle className="score text-3xl tabular-nums">
              <CountUp value={wins} /> <span className="text-base text-muted-foreground">{t("wins")}</span>
            </CardTitle>
            <div className="flex gap-0.5 pt-1">
              {recent.map(({ g, me }) => (
                <span
                  key={g.game_id}
                  className={`h-2 flex-1 rounded-full ${me?.result === "win" ? "bg-success" : "bg-danger/70"}`}
                />
              ))}
            </div>
          </CardHeader>
        </Card>
        <Card data-reveal>
          <CardHeader>
            <p className="text-xs text-muted-foreground">{t("rankedAndQuick")}</p>
            <CardTitle className="score text-3xl tabular-nums">
              <CountUp value={modes.reduce((s, [, m]) => s + m.games_count, 0)} />
            </CardTitle>
          </CardHeader>
        </Card>
      </section>

      {!mine.includes(id) && (
        <Suspense fallback={null}>
          <ScoutSection id={id} recent={recent.map(({ g, me }) => ({ g, me: me ?? undefined }))} lang={lang} />
        </Suspense>
      )}

      <FoldSection id="classements" title={<>{t("leaderboards")} <span className="text-sm font-normal text-muted-foreground">· {modes.length}</span></>}>
      <Card data-reveal>
        <CardContent className="pt-4">
          {/* Phones: one row per mode, everything visible without sideways scrolling (the 5-column table was cut at 390 px). */}
          <ul className="divide-y divide-border sm:hidden">
            {modes.map(([key, m]) => (
              <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{modeLabel(key, lang)}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {m.games_count} {t("games").toLowerCase()}
                    {m.win_rate === undefined ? "" : ` · ${pct(m.win_rate, lang)}`}
                  </span>
                </span>
                <span className="text-right">
                  <span className="score block text-lg font-semibold tabular-nums">{m.rating}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    <Peak m={m} align="end">{t("max", { n: m.max_rating ?? 0 })}</Peak>
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <Table className="hidden sm:table">
            <TableHeader>
              <TableRow>
                <TableHead>{t("mode")}</TableHead>
                <TableHead className="text-right">Elo</TableHead>
                <TableHead className="text-right">Max</TableHead>
                <TableHead className="text-right">{t("games")}</TableHead>
                <TableHead className="text-right">{t("winsCol")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {modes.map(([key, m]) => (
                <TableRow key={key}>
                  <TableCell>{modeLabel(key, lang)}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.rating}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">
                    <Peak m={m} align="end">{m.max_rating}</Peak>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{m.games_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.win_rate === undefined ? "–" : pct(m.win_rate, lang)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      </FoldSection>

      {/* Tournaments come last (Martin, 25/12). */}
      <Suspense fallback={null}>
        <DraftSeriesSection id={id} summary />
      </Suspense>
    </Reveal>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]">) {
  return playerPageMetadata("player", (await params).id);
}

export default async function PlayerPage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]">) {
  const t = await getTranslations("Aoe4Player");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Profile params={params} searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
