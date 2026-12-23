import { mapName } from "@/games/aoe4/maps/maps";
import { PageBand } from "@/components/common/page-band";
import { VideosTabs } from "@/games/aoe4/components/videos-tabs";
import { autoSeo } from "@/core/site/seo";
import { LevelFilter } from "@/games/aoe4/components/level-filter";
import { PLUS_FLOOR, plusLevel } from "@/games/aoe4/aoe4world/stats";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { PageSources } from "@/components/common/page-sources";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { CIV_IDS, civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { watchGames, type WatchGame } from "@/games/aoe4/watch/watch";
import { twitchEnabled } from "@/games/aoe4/watch/twitch";
import { shortDate, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { TwitchLogo, YouTubeLogo } from "@/components/common/platform-icons";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Aoe4Watch");
  return autoSeo("/aoe4/regarder", t("title"));
}

const PATH = "/aoe4/regarder";
type Search = { civ?: string; rang?: string; tri?: string; n?: string };
/** Games shown at first, and added by each "show more": hundreds of rows at once made the page heavy (10/12). */
const STEP = 40;

function Row({ g, lang, t }: { g: WatchGame; lang: Lang; t: Awaited<ReturnType<typeof getTranslations<"Aoe4Watch">>> }) {
  const flag = (civ: string, i?: number) => (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static flag
    <img key={i} src={flagSrc(civ)} alt={civLabel(civ, lang)} title={civLabel(civ, lang)} width={30} height={16} loading="lazy" className="h-4 w-auto rounded-[2px]" />
  );
  const btn = "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium";
  return (
    <li className={cn("grid grid-cols-[minmax(0,1fr)] gap-3 rounded-xl border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center", g.result === "win" ? "border-l-4 border-l-success" : g.result === "loss" ? "border-l-4 border-l-danger" : "border-border")}>
      <div className="min-w-0 space-y-1.5 [overflow-wrap:anywhere]">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {g.result && (
            <span className={cn("rounded px-2 py-0.5 text-xs font-bold uppercase", g.result === "win" ? "bg-success text-white" : "bg-danger text-white")}>
              {g.result === "win" ? t("win") : t("loss")}
            </span>
          )}
          <Link href={`/aoe4/joueurs/${g.profileId}`} className="hit font-semibold hover:text-info-text hover:underline">{g.creator}</Link>
          {g.level && <RankBadge level={g.level} size={20} label={false} />}
          {g.rating != null && <span className="font-mono text-xs text-muted-foreground tabular-nums">{g.rating}</span>}
          <span className="text-xs text-muted-foreground">
            {modeLabel(g.kind, lang)} · {mapName(g.map, lang)} · {shortDate(g.startedAt, lang)}
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          {flag(g.civ)}
          <span className="font-medium">{civLabel(g.civ, lang)}</span>
          <span className="text-xs text-muted-foreground">{t("vs")}</span>
          <span className="flex gap-1">{g.against.map(flag)}</span>
          <span className="text-muted-foreground">
            {g.opponents.map((name, i) => (
              <span key={i}>
                {i > 0 && ", "}
                {g.opponentIds[i] > 0 ? (
                  <Link href={`/aoe4/joueurs/${g.opponentIds[i]}`} className="hit hover:text-info-text hover:underline">{name}</Link>
                ) : (
                  name
                )}
              </span>
            ))}
          </span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {g.replay ? (
          <a
            href={g.replay.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={g.replay.platform === "twitch" ? t("watchTwitch") : t("watchYoutube")}
            title={g.replay.platform === "twitch" ? t("watchTwitch") : t("watchYoutube")}
            className={cn(btn, "gap-2 border border-border bg-card hover:border-brand")}
          >
            {g.replay.platform === "twitch" ? <TwitchLogo className="size-5" /> : <YouTubeLogo className="size-5" />}
            {t("replay")}
          </a>
        ) : (
          <>
            {g.channels.twitch && (
              <a href={`https://www.twitch.tv/${g.channels.twitch}/videos`} target="_blank" rel="noopener noreferrer" aria-label={t("channelTwitch")} title={t("channelTwitch")} className={cn(btn, "gap-2 border border-border hover:border-brand")}>
                <TwitchLogo className="size-5" />
                <span className="text-muted-foreground">{t("channel")}</span>
              </a>
            )}
            {g.channels.youtube && (
              <a href={`https://www.youtube.com/${g.channels.youtube}/streams`} target="_blank" rel="noopener noreferrer" aria-label={t("channelYoutube")} title={t("channelYoutube")} className={cn(btn, "gap-2 border border-border hover:border-brand")}>
                <YouTubeLogo className="size-5" />
                <span className="text-muted-foreground">{t("channel")}</span>
              </a>
            )}
          </>
        )}
        <Link href={`/aoe4/joueurs/${g.profileId}/parties/${g.gameId}`} className={cn(btn, "border border-border hover:border-info")}>
          {t("analysis")}
        </Link>
      </div>
    </li>
  );
}

async function Games({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [lang, t, all] = await Promise.all([getLocale() as Promise<Lang>, getTranslations("Aoe4Watch"), watchGames()]);
  const civ = CIV_IDS.includes(sp.civ ?? "") ? sp.civ : undefined;
  // "This league and above", Conqueror IV alone (Martin, 14/12), as everywhere on the AoE IV pages.
  const level = plusLevel(sp.rang);
  const league = level === "bronze" ? undefined : level;
  const oldest = sp.tri === "ancien";
  const games = all.filter((g) => (!civ || g.civ === civ) && (!league || (g.rating != null && g.rating >= PLUS_FLOOR[level])));
  if (oldest) games.reverse();
  const keep = { civ, rang: league, tri: oldest ? "ancien" : undefined };
  const shown = Math.min(Math.max(Number(sp.n) || STEP, STEP), 400);
  const civs = [...new Set(all.map((g) => g.civ))].sort((a, b) => civLabel(a, lang).localeCompare(civLabel(b, lang), lang));
  return (
    <div className="space-y-4">
      <CivPicker
        label={t("civ")}
        all={{ label: t("allCivs"), href: withParams(PATH, { rang: league, tri: keep.tri }, {}), active: !civ }}
        choices={civs.map((c) => ({ key: c, slug: c, label: civLabel(c, lang), href: withParams(PATH, { rang: league, tri: keep.tri }, { civ: c }), active: c === civ }))}
      />
      <LevelFilter level={level} lang={lang} label={t("level")} href={(v) => withParams(PATH, { civ, tri: keep.tri }, { rang: v })} />
      <FilterLinks
        label={t("sort")}
        current={oldest ? "ancien" : "recent"}
        items={[
          { value: "recent", label: t("sortRecent"), href: withParams(PATH, { civ, rang: league }, {}) },
          { value: "ancien", label: t("sortOldest"), href: withParams(PATH, { civ, rang: league }, { tri: "ancien" }) },
        ]}
      />
      {games.length === 0 ? (
        <EmptyState>{t("none")}</EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {games.slice(0, shown).map((g) => (
            <Row key={`${g.profileId}-${g.gameId}`} g={g} lang={lang} t={t} />
          ))}
        </ul>
      )}
      {games.length > shown && (
        <Link
          href={withParams(PATH, keep, { n: String(shown + STEP) })}
          scroll={false}
          className="inline-flex h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:border-info"
        >
          {t("more", { count: games.length - shown })}
        </Link>
      )}
    </div>
  );
}

export default async function WatchPage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = await getTranslations("Aoe4Watch");
  return (
    <section className="space-y-5">
      <VideosTabs current="regarder" />
      <PageBand tone="aoe4" title={t("title")} />
      <p className="max-w-2xl text-muted-foreground">{t("intro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Games searchParams={searchParams} />
      </Suspense>
      <p className="max-w-2xl text-xs text-muted-foreground">{twitchEnabled ? t("noteApp") : t("noteNoTwitch")}</p>
      <PageSources summary={<>aoe4world, YouTube, Twitch</>}>{t("sources")}</PageSources>
    </section>
  );
}
