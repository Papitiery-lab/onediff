import { playerPageMetadata } from "@/games/aoe4/seo";
import { Link } from "@/i18n/navigation";
import { FollowButtons } from "@/games/aoe4/components/follow-buttons";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProfileLivePlan } from "@/games/aoe4/live/profile-live-plan";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Aoe4WorldError, getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import type { Game, GamePlayer } from "@/games/aoe4/aoe4world/types";
import type { GameDigest } from "@/games/aoe4/analysis/game-digest";
import { unitIconMap } from "@/games/aoe4/data/unit-icons";
import { GameRow } from "@/games/aoe4/components/game-row";
import { GameLegend } from "@/games/aoe4/components/game-meta";
import { MmrSteps } from "@/games/aoe4/components/mmr-steps";
import { pointsFromGames } from "@/games/aoe4/aoe4world/rating-history";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { isListedMode, modeLabel, modeOrder } from "@/games/aoe4/aoe4world/labels";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { SeasonPanel } from "@/games/aoe4/components/season-panel";
import { PlayerTabs } from "@/games/aoe4/components/player-tabs";
import { getLocale, getTranslations } from "next-intl/server";
import { pct, type Lang } from "@/i18n/format";
import { proOfProfile } from "@/esport/pros";
import { playerHref } from "@/esport/components/format";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { AccountSwitch } from "@/games/aoe4/components/account-switch";
import { BadgeShowcase } from "@/games/aoe4/components/badge-showcase";

/** When the account belongs to a pro (aoe4world's esports list), a link to their tournament profile. */
async function ProLink({ id }: { id: number }) {
  const name = await proOfProfile(id);
  if (!name) return null;
  const t = await getTranslations("EsportPro");
  return (
    <Link href={playerHref(name)} className="inline-flex items-center gap-1.5 text-sm hover:underline">
      <span className="border border-mustard bg-mustard/15 px-1.5 py-0.5 font-pixel text-[10px] leading-none uppercase">{t("proBadge")}</span>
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

/** On one of the player's own accounts: switch to all their accounts' games, or to another account. */
async function OwnAccounts({ id, mine }: { id: number; mine: number[] }) {
  return (
    <>
      <AccountSwitch accounts={mine} current={id} allHref="/aoe4/moi/parties" accountHref={(x) => `/aoe4/joueurs/${x}`} />
      {/* The badges take a moment: their place is kept so nothing below jumps when they arrive. */}
      <Suspense fallback={<div className="h-[164px] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <BadgeShowcase profileIds={[id]} own href={mine.length > 1 ? `/aoe4/progression?compte=${id}#badges` : "/aoe4/progression#badges"} />
      </Suspense>
    </>
  );
}

type Search = { mode?: string; page?: string };
type Recent = { g: Game; me: GamePlayer | undefined }[];

function GameRows({ id, recent, digests, icons = new Map() }: { id: number; recent: Recent; digests?: (GameDigest | null)[]; icons?: Map<string, string> }) {
  return (
    <div className="flex flex-col gap-1.5">
      {recent.length > 0 && <GameLegend className="mb-1" />}
      {recent.map(({ g, me }, i) => (
        <GameRow key={g.game_id} href={`/aoe4/joueurs/${id}/parties/${g.game_id}`} game={g} me={me} digest={digests?.[i] ?? null} icons={icons} account={id} />
      ))}
    </div>
  );
}

/** Each row's units, title and opening: small digests cached for days once read. */
async function DigestedRows({ id, recent }: { id: number; recent: Recent }) {
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(recent.map(({ g }) => digestOrNull(id, g.game_id)))]);
  return <GameRows id={id} recent={recent} digests={digests} icons={icons} />;
}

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
  const filter = sp.mode && /^(rm|qm)_\w+$/.test(sp.mode) ? sp.mode : undefined;
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 50);

  let player, games, mine;
  try {
    // The signed-in player's accounts are read with the profile (a cookie or one database read), so the
    // blocks that depend on them are in the first display instead of pushing the page down later.
    [player, games, mine] = await Promise.all([getPlayer(id), getPlayerGames(id, { limit: 20, page, leaderboard: filter }), myProfiles()]);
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
  const path = `/aoe4/joueurs/${id}`;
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
            <Link href={`/aoe4/historique?ids=${id}`} className="text-sm text-brand-text hover:underline">
              {t("rankHistory")}
            </Link>
            <Suspense fallback={null}>
              <ProLink id={id} />
            </Suspense>
          </div>
        </div>
      </header>

      <ProfileLivePlan id={id} lang={lang === "en" ? "en" : "fr"} />

      {mine.includes(id) && <OwnAccounts id={id} mine={mine} />}

      <PlayerTabs id={id} current="parties" />

      <div data-reveal>
        <SeasonPanel player={player} />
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

      <Card data-reveal>
        <CardHeader>
          <CardTitle>{t("leaderboards")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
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
                  <TableCell className="text-right tabular-nums text-muted-foreground">{m.max_rating}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.games_count}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.win_rate === undefined ? "–" : pct(m.win_rate, lang)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card data-reveal>
        <CardHeader>
          <CardTitle>{t("history")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <FilterLinks
            label={t("gameMode")}
            current={filter ?? "all"}
            items={[
              { value: "all", label: t("allModes"), href: path },
              ...modes.map(([key]) => ({ value: key, label: modeLabel(key, lang), href: withParams(path, {}, { mode: key }) })),
            ]}
          />
          {recent.length === 0 && <p className="py-4 text-sm text-muted-foreground">{t("noGames")}</p>}
          {/* The rows show at once; units, titles and ratings fill in as the game digests arrive. */}
          <Suspense fallback={<GameRows id={id} recent={recent} />}>
            <DigestedRows id={id} recent={recent} />
          </Suspense>
          <nav aria-label={t("pages")} className="flex items-center justify-between pt-2 text-sm">
            {page > 1 ? (
              <Link className="text-brand-text hover:underline" href={withParams(path, { mode: filter }, { page: String(page - 1) })}>
                {t("newer")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">{t("page", { n: page })}</span>
            {recent.length === 20 ? (
              <Link className="text-brand-text hover:underline" href={withParams(path, { mode: filter }, { page: String(page + 1) })}>
                {t("older")}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </CardContent>
      </Card>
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
