import { GameAbout } from "@/components/common/game-about";
import { mapName } from "@/games/aoe4/maps/maps";
/* eslint-disable @next/next/no-img-element -- small static flags and unit icons */
import { GameHero } from "@/components/common/game-hero";
import { seoPage } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer, getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { dailyTip } from "@/games/aoe4/analysis/pro-insights";
import { digestOrNull } from "@/games/aoe4/aoe4world/digest-cache";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { digestLabel, titleHelp } from "@/games/aoe4/analysis/digest-labels";
import { civStatsFrom } from "@/games/aoe4/aoe4world/cumulative";
import { modeOptionLabel, plusBadge, rankLevelLabel, STATS_MODES, tierList } from "@/games/aoe4/aoe4world/stats";
import { DEFAULT_CHOICE, tierChoice, widerRank, type TierChoice } from "@/games/aoe4/home/tier-choice";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { TitleTag } from "@/games/aoe4/components/stat-blocks";
import { EloPill, GameLegend, GameWhen, ScoreBox } from "@/games/aoe4/components/game-meta";
import { unitIcon, unitIconMap } from "@/games/aoe4/data/unit-icons";
import { aoe4Tournaments } from "@/esport/liquipedia/client";
import { STARTGG, STARTGG_TIER } from "@/esport/startgg/client";
import { wikiPage } from "@/esport/liquipedia/player";
import { tierRank } from "@/esport/liquipedia/tournaments";
import { dateRange, tournamentHref } from "@/esport/components/format";
import { Autocomplete } from "@/components/common/autocomplete";
import { aoe4Videos } from "@/games/aoe4/youtube/client";
import { latestInLang } from "@/games/aoe4/youtube/feed";
import { VideoCard } from "@/games/aoe4/components/video-card";
import { cn } from "@/lib/utils";
import { getLocale, getTranslations } from "next-intl/server";
import { compact, pct, shortDate, type Lang } from "@/i18n/format";

export const generateMetadata = () => seoPage("aoe4", "/aoe4");

const CARD = "rounded-xl border border-border bg-gradient-to-b from-muted/60 to-card";

function Head({ title, href, more }: { title: string; href: string; more: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-[26px] font-bold tracking-tight">{title}</h2>
      <Link href={href} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-brand-text hover:underline">
        {more} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

async function LastGames() {
  const ids = await myProfiles();
  if (ids.length === 0) return null;
  const lists = await Promise.all(
    ids.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 6 }).catch(() => ({ games: [] }))).games })),
  );
  // Finished games only: one still being played has no result yet.
  const last = mergeGames(lists)
    .filter((g) => g.me?.result === "win" || g.me?.result === "loss")
    .slice(0, 4);
  if (last.length === 0) return null;
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Home");
  const [icons, digests] = await Promise.all([unitIconMap(), Promise.all(last.map((g) => digestOrNull(g.account, g.game.game_id)))]);

  return (
    <section>
      <Head title={t("lastGames")} href="/aoe4/progression" more={t("allHistory")} />
      <GameLegend className="mb-3" />
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {last.map(({ game, account, me }, i) => {
          const win = me?.result === "win";
          const loss = me?.result === "loss";
          const diff = me?.rating_diff ?? me?.mmr_diff ?? null;
          const d = digests[i];
          return (
            <Link
              key={game.game_id}
              href={`/aoe4/joueurs/${account}/parties/${game.game_id}`}
              className={cn(
                CARD,
                // The latest game carries the logo's stacked shadow: the one highlighted block of the screen.
                i === 0 && "logo-stack",
                "relative flex flex-col overflow-hidden p-4 pl-5 transition-[transform,box-shadow] duration-150 hover:-translate-y-1 motion-reduce:hover:translate-y-0",
                "before:absolute before:inset-y-0 before:left-0 before:w-1",
                win && "before:bg-success before:shadow-[0_0_16px_var(--success)] hover:shadow-[0_0_0_1px_rgb(20_196_180/0.4),0_12px_30px_rgb(20_196_180/0.12)]",
                loss && "before:bg-danger before:shadow-[0_0_16px_var(--danger)] hover:shadow-[0_0_0_1px_rgb(255_106_85/0.4),0_12px_30px_rgb(255_106_85/0.12)]",
              )}
            >
              <span className="flex items-center justify-between">
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[13px] font-extrabold",
                    win ? "bg-success/15 text-success" : loss ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground",
                  )}
                >
                  {win ? t("win") : loss ? t("loss") : "—"}
                </span>
                <GameWhen iso={game.started_at} duration={game.duration} />
              </span>
              <span className="mt-3 flex items-center gap-2.5 font-semibold">
                {me && (
                  <img
                    src={flagSrc(me.civilization)}
                    alt={civLabel(me.civilization, lang)}
                    title={civLabel(me.civilization, lang)}
                    width={30}
                    height={20}
                    className="h-5 w-[30px] rounded-[2px] object-cover"
                  />
                )}
                <span className="truncate">{mapName(game.map, lang)}</span>
              </span>
              <span className="block text-[13px] text-muted-foreground">{modeLabel(game.kind, lang)}</span>
              {/* Compact card (UI/UX review, 13/12): no empty rows when a game has no units or titles to show. */}
              {d?.topUnits.length ? (
              <span className="mt-3 flex gap-1.5">
                {d.topUnits.map((u) => {
                  const src = unitIcon(icons, u.key, me?.civilization, u.pbgid);
                  return src ? (
                    <img key={u.key} src={src} alt={u.label} title={`${u.count} × ${u.label}`} width={34} height={34} className="size-[34px] rounded-md border border-border" />
                  ) : null;
                })}
              </span>
              ) : null}
              {/* Titles earned in the game (MVP first), as in the history. */}
              {d?.titles.length ? (
              <span className="mt-2.5 flex flex-wrap gap-1.5">
                {[...d.titles]
                  .sort((a, b) => Number(b.id === "mvp") - Number(a.id === "mvp"))
                  .slice(0, 3)
                  .map((ti) => (
                    <TitleTag key={ti.id} id={ti.id} label={digestLabel(ti.label, lang)} good={ti.good} help={titleHelp(ti.id, lang)} />
                  ))}
              </span>
              ) : null}
              <span className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                {d?.rating != null ? <ScoreBox score={d.rating} axes={d.ratingAxes} tip={{ align: "left", placement: "top", compact: true }} /> : <span />}
                {diff !== null && <EloPill diff={diff} />}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const TIER_BG: Record<string, string> = { S: "bg-brand", A: "bg-mustard", B: "bg-[#cdb597]" };

/** Which tier list this is (Martin, 06/12): mode, level (with the league's logo) and patch, as blue tags under the title. */
function TierContext({ patch, level, mode, badge, widened }: { patch: string; level: string; mode: string; badge: string; widened?: string }) {
  const t = useTranslations("Aoe4Home");
  const tag = "inline-flex items-center gap-1 rounded-md bg-info/12 px-2 py-0.5 text-xs font-semibold text-info-text";
  return (
    <div className="space-y-1.5 px-5 pb-2">
      <div className="flex flex-wrap gap-1.5">
        <span className={tag}>{mode}</span>
        <span className={tag}>
          <RankBadge level={badge} size={16} label={false} />
          {level}
        </span>
        {/* The build number (12465) means nothing to a player: the stats are always the current patch. */}
        {patch ? <span className={tag}>{t("patchCurrent")}</span> : null}
      </div>
      {widened ? <p className="text-xs text-muted-foreground">{widened}</p> : null}
    </div>
  );
}

/** The rating that places a player: solo first (ranked solo, then the 1v1 Elo), the team rating only when there is no solo rating. */
const placingRating = (players: ({ modes: Record<string, { rating?: number | null } | null | undefined> } | null)[]) => {
  const best = (key: string) => Math.max(0, ...players.map((p) => p?.modes[key]?.rating ?? 0));
  return best("rm_solo") || best("rm_1v1_elo") || best("rm_team");
};

/** The tier list of the signed-in player: the mode where they are ranked and their league (see tierChoice); 1v1 Platinum and above otherwise. */
async function homeChoice(): Promise<TierChoice> {
  try {
    const ids = await myProfiles();
    if (ids.length === 0) return DEFAULT_CHOICE;
    return tierChoice(await Promise.all(ids.slice(0, 5).map((id) => getPlayer(id).catch(() => null))));
  } catch {
    return DEFAULT_CHOICE;
  }
}

/** Civilizations a list needs with enough games to be a tier list; under it the league below is added. */
const ENOUGH_CIVS = 15;

/** Days since 1970: read after the player's cookies, so never in the prerendered shell. */
const today = () => Math.floor(Date.now() / 86_400_000);

/** The tip of the day (creator videos), for the civilizations the signed-in player uses and their level. */
async function DailyTip() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Home");
  const ids = (await myProfiles().catch(() => [])).slice(0, 3);
  const players = await Promise.all(ids.map((id) => getPlayer(id).catch(() => null)));
  const rating = ids.length ? placingRating(players) || null : null;
  const lists = await Promise.all(ids.map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 20 }).catch(() => ({ games: [] }))).games })));
  const count = new Map<string, number>();
  for (const g of mergeGames(lists)) {
    const civ = g.me?.civilization;
    if (civ) count.set(civ, (count.get(civ) ?? 0) + 1);
  }
  const civs = [...count].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c);
  const tip = dailyTip({ civs, rating, day: today() });
  if (!tip) return null;
  return (
    <section aria-labelledby="daily-tip" className={cn(CARD, "flex flex-col gap-2 p-5")}>
      <h2 id="daily-tip" className="text-xl font-bold tracking-tight">{t("dailyTip")}</h2>
      {tip.civs.length > 0 && <p className="text-xs font-medium text-muted-foreground">{tip.civs.map((c) => civLabel(c, lang)).join(", ")}</p>}
      {(() => {
        // A wall of text cut on its arrows: the lead, then three points at most (UI/UX review, 13/12).
        const [lead, ...points] = (lang === "en" ? (tip.en ?? tip.fr) : tip.fr).split(/\s*→\s*/);
        return (
          <>
            <p className="leading-relaxed">{lead}</p>
            {points.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {points.slice(0, 3).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
          </>
        );
      })()}
      <a href={tip.link} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand-text hover:underline">
        {t("dailyWatch", { who: tip.who })}
      </a>
    </section>
  );
}

async function TierPreview() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Civs");
  // "This league and above", in the mode where the signed-in player is ranked (Martin, 06/12 and 23/12).
  const choice = await homeChoice();
  let rank = choice.rank;
  let stats = await civStatsFrom(choice.mode, rank);
  // Few people play at the top of the team ladders: the league below joins until enough civilizations have their games.
  for (let i = 0; i < 2 && tierList(stats.data).tiers.reduce((n, x) => n + x.civs.length, 0) < ENOUGH_CIVS; i++) {
    const wider = widerRank(rank);
    if (!wider) break;
    rank = wider;
    stats = await civStatsFrom(choice.mode, rank);
  }
  const { tiers } = tierList(stats.data);
  const th = await getTranslations("Aoe4Home");
  const mode = STATS_MODES.find((m) => m.id === choice.mode);
  return (
    <>
    <TierContext
      patch={stats.patch.split(",").pop()?.trim() ?? ""}
      mode={mode && choice.mode !== "rm_solo" ? modeOptionLabel(mode, lang) : th("ranked1v1")}
      badge={plusBadge(rank)}
      level={t("plus", { rank: rankLevelLabel(rank, lang) ?? "" })}
      widened={rank !== choice.rank ? th("tierWidened", { rank: rankLevelLabel(choice.rank, lang) ?? "" }) : undefined}
    />
    <div className="divide-y divide-border px-5 pb-3.5">
      {tiers
        .filter((t) => ["S", "A", "B"].includes(t.tier) && t.civs.length > 0)
        .map((t) => (
          <div key={t.tier} className="grid grid-cols-[44px_1fr] items-center gap-3.5 py-3">
            <span className={cn("grid size-11 place-items-center rounded-lg text-xl font-black text-[#120904]", TIER_BG[t.tier])}>{t.tier}</span>
            <div className="flex flex-wrap gap-2.5">
              {t.civs.slice(0, 5).map((c) => (
                <Link
                  key={c.civilization}
                  href={`/aoe4/encyclopedie/civilisations/${c.civilization}`}
                  className="flex items-center gap-2 rounded-lg bg-muted py-1.5 pr-2.5 pl-1.5 text-[13px] transition-transform hover:-translate-y-0.5"
                >
                  <img
                    src={flagSrc(c.civilization)}
                    alt={civLabel(c.civilization, lang)}
                    title={civLabel(c.civilization, lang)}
                    width={36}
                    height={24}
                    className="h-6 w-9 rounded-[2px] object-cover"
                  />
                  {/* The name under the flag: nobody knows 22 flags by heart (UI/UX review, 13/12). */}
                  <span className="grid leading-tight">
                    <span className="max-w-28 truncate text-xs">{civLabel(c.civilization, lang)}</span>
                    <span className="font-mono tabular-nums">{pct(c.win_rate, lang)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))}
    </div>
    </>
  );
}

async function TournamentsBox() {
  const data = await aoe4Tournaments();
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4Home");
  if (!data) return <p className="text-sm text-muted-foreground">{t("liquipediaDown")}</p>;
  const major = (t: { tier: string }) => tierRank(t.tier) < 3;
  const live = [...data.ongoing.filter(major), ...data.ongoing.filter((t) => !major(t))][0];
  const next = data.upcoming.slice(0, 3);
  const letter = (tier: string) => tier === STARTGG_TIER ? "SG" : (tier.match(/^([SABCD])-Tier$/) ?? tier.match(/\(\s*([SABCD])\s*\)/))?.[1] ?? tier.slice(0, 1);
  return (
    <>
      {live && (
        <Link
          href={live.url.startsWith(STARTGG) ? live.url : tournamentHref(wikiPage(live.url) ?? "")}
          {...(live.url.startsWith(STARTGG) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="block rounded-[10px] border border-pink/35 bg-gradient-to-br from-pink/20 to-brand/10 p-[18px]"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-pink-text">
            <i aria-hidden className="size-2 animate-pulse rounded-full bg-pink shadow-[0_0_10px_var(--pink)]" />
            {t("live")}
          </span>
          <b className="mt-1.5 mb-0.5 block text-[19px]">{live.name}</b>
          <span className="text-[13px] text-muted-foreground">{[dateRange(live.start, live.end, lang), live.prize].filter(Boolean).join(" · ")}</span>
        </Link>
      )}
      {next.map((tour) => (
        <Link
          key={tour.url}
          // A start.gg cup opens on start.gg (Martin, 16/12); the wiki ones on our tournament page.
          href={tour.url.startsWith(STARTGG) ? tour.url : tournamentHref(wikiPage(tour.url) ?? "")}
          {...(tour.url.startsWith(STARTGG) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="grid grid-cols-[92px_1fr_auto] items-center gap-3 border-t border-border py-2.5 text-sm hover:text-brand-text"
        >
          <span className="text-[13px] text-muted-foreground">{dateRange(tour.start, tour.start, lang) ?? tour.dates}</span>
          <span className="truncate">{tour.name}</span>
          <span title={t("tierHelp")} className={cn("rounded-[5px] bg-muted px-1.5 py-0.5 text-xs font-extrabold", letter(tour.tier) === "S" ? "text-brand-text" : "text-mustard-text")}>
            {letter(tour.tier)}
          </span>
        </Link>
      ))}
      {!live && next.length === 0 && <p className="text-sm text-muted-foreground">{t("noTournament")}</p>}
      {next.length > 0 && <p className="text-xs text-muted-foreground">{t("tierHelp")}</p>}
    </>
  );
}

/** The 4 latest videos of the followed creators. Nothing when YouTube does not answer. */
async function LatestVideos() {
  const lang = (await getLocale()) as Lang;
  const videos = latestInLang(await aoe4Videos(), 4, lang === "en" ? "en" : "fr");
  if (videos.length === 0) return null;
  const [t, tv] = await Promise.all([getTranslations("Aoe4Home"), getTranslations("Aoe4Videos")]);
  return (
    <section>
      <Head title={tv("latest")} href="/aoe4/videos" more={t("allVideos")} />
      <div className="grid grid-cols-2 gap-x-2 gap-y-4 sm:gap-x-3 sm:gap-y-5 lg:grid-cols-4">
        {videos.map((v) => (
          <VideoCard
            key={v.id}
            video={v}
            meta={[v.channel, v.published && shortDate(v.published, lang), v.views != null && tv("views", { n: compact(v.views, lang) })].filter(Boolean).join(" · ")}
          />
        ))}
      </div>
    </section>
  );
}

/** Blank block of the tier list's height while it loads: no text appearing then vanishing, nothing below jumps. */
function Loading() {
  return <div aria-busy className="min-h-[18rem]" />;
}

export default async function Aoe4Home() {
  const t = await getTranslations("Aoe4Home");
  return (
    <div className="space-y-14">
      <GameHero game="/aoe4" title={t("title")}>
        <form action="/aoe4/recherche" role="search" className="mx-auto flex max-w-[1040px] flex-col items-stretch gap-2.5 sm:flex-row sm:items-center">
          <Autocomplete
            source="joueurs-aoe4"
            label={t("searchLabel")}
            placeholder={t("searchLabel")}
            className="flex-1"
            inputClassName="h-14 rounded-[14px] border border-info bg-info-surface px-5 text-lg sm:h-[72px] sm:px-6 sm:text-xl shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_12%,transparent),0_20px_60px_rgb(0_0_0/0.3)] placeholder:text-muted-foreground focus:shadow-[0_0_0_6px_color-mix(in_srgb,var(--info)_28%,transparent),0_20px_60px_rgb(0_0_0/0.3)] focus:outline-none"
          />
          <button className="btn-press h-12 shrink-0 bg-brand px-6 font-bold text-on-brand sm:h-[52px]">{t("search")}</button>
        </form>
      </GameHero>

      <Suspense fallback={null}>
        <LastGames />
      </Suspense>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className={CARD}>
          <div className="px-5 pt-5">
            <Head title={t("tierList")} href="/aoe4/civilisations" more={t("fullTierList")} />
          </div>
          <Suspense fallback={<Loading />}>
            <TierPreview />
          </Suspense>
        </div>
        <div className={cn(CARD, "flex flex-col gap-3 p-5")}>
          <Head title={t("tournaments")} href="/aoe4/esport" more={t("esport")} />
          <Suspense fallback={<p className="text-sm text-muted-foreground">{t("loading")}</p>}>
            <TournamentsBox />
          </Suspense>
        </div>
      </section>

      {/* Key data first, the tip after (UI/UX review, 13/12). */}
      <Suspense fallback={null}>
        <DailyTip />
      </Suspense>

      <Suspense fallback={null}>
        <LatestVideos />
      </Suspense>
      <GameAbout game="aoe4" path="/aoe4" />
    </div>
  );
}
