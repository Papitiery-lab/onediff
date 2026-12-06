import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { PageSources } from "@/components/common/page-sources";
import { AutoSubmitSelect } from "@/components/common/auto-submit-select";
import { CIV_IDS, civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { RANKS, rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { RankBadge } from "@/games/aoe4/components/rank-badge";
import { watchGames, type WatchGame } from "@/games/aoe4/watch/watch";
import { twitchEnabled } from "@/games/aoe4/watch/twitch";
import { shortDate, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Aoe4Watch");
  return { title: t("title") };
}

const PATH = "/aoe4/regarder";
type Search = { civ?: string; rang?: string };
const field = "h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm";

function Row({ g, lang, t }: { g: WatchGame; lang: Lang; t: Awaited<ReturnType<typeof getTranslations<"Aoe4Watch">>> }) {
  const flag = (civ: string, i?: number) => (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static flag
    <img key={i} src={flagSrc(civ)} alt={civLabel(civ, lang)} title={civLabel(civ, lang)} width={30} height={16} loading="lazy" className="h-4 w-auto rounded-[2px]" />
  );
  const btn = "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium";
  return (
    <li className={cn("grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-[1fr_auto] sm:items-center", g.result === "win" ? "border-l-4 border-l-success" : g.result === "loss" ? "border-l-4 border-l-danger" : "border-border")}>
      <div className="min-w-0 space-y-1.5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold">{g.creator}</span>
          {g.league && <RankBadge level={`${g.league}_1`} size={20} label={false} />}
          {g.rating != null && <span className="font-mono text-xs text-muted-foreground tabular-nums">{g.rating}</span>}
          <span className="text-xs text-muted-foreground">
            {modeLabel(g.kind, lang)} · {g.map} · {shortDate(g.startedAt, lang)}
          </span>
        </p>
        <p className="flex flex-wrap items-center gap-2 text-sm">
          {flag(g.civ)}
          <span className="font-medium">{civLabel(g.civ, lang)}</span>
          <span className="text-xs text-muted-foreground">{t("vs")}</span>
          <span className="flex gap-1">{g.against.map(flag)}</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {g.replay ? (
          <a href={g.replay.url} className={cn(btn, "bg-brand text-on-brand btn-press")}>
            {g.replay.platform === "twitch" ? t("watchTwitch") : t("watchYoutube")}
          </a>
        ) : (
          <>
            {g.channels.twitch && (
              <a href={`https://www.twitch.tv/${g.channels.twitch}/videos`} className={cn(btn, "border border-border hover:border-brand")}>
                {t("channelTwitch")}
              </a>
            )}
            {g.channels.youtube && (
              <a href={`https://www.youtube.com/${g.channels.youtube}/streams`} className={cn(btn, "border border-border hover:border-brand")}>
                {t("channelYoutube")}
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
  const league = (RANKS as readonly string[]).includes(sp.rang ?? "") ? sp.rang : undefined;
  const games = all.filter((g) => (!civ || g.civ === civ) && (!league || g.league === league));
  const civs = [...new Set(all.map((g) => g.civ))].sort((a, b) => civLabel(a, lang).localeCompare(civLabel(b, lang), lang));
  return (
    <div className="space-y-4">
      <form action={PATH} className="flex flex-wrap items-center gap-3">
        {league && <input type="hidden" name="rang" value={league} />}
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {t("civ")}
          <AutoSubmitSelect name="civ" defaultValue={civ ?? ""} className={field}>
            <option value="">{t("allCivs")}</option>
            {civs.map((c) => (
              <option key={c} value={c}>
                {civLabel(c, lang)}
              </option>
            ))}
          </AutoSubmitSelect>
        </label>
      </form>
      <FilterLinks
        label={t("level")}
        current={league ?? "all"}
        items={[
          { value: "all", label: t("allLevels"), href: withParams(PATH, { civ }, {}) },
          ...RANKS.map((r) => ({ value: r, label: rankLevelLabel(`${r}_1`, lang)?.replace(/ I+$/, "") ?? r, href: withParams(PATH, { civ }, { rang: r }) })),
        ]}
      />
      {games.length === 0 ? (
        <EmptyState>{t("none")}</EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {games.map((g) => (
            <Row key={`${g.profileId}-${g.gameId}`} g={g} lang={lang} t={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function WatchPage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = await getTranslations("Aoe4Watch");
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-2xl text-muted-foreground">{t("intro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Games searchParams={searchParams} />
      </Suspense>
      <p className="max-w-2xl text-xs text-muted-foreground">{twitchEnabled ? t("noteApp") : t("noteNoTwitch")}</p>
      <PageSources summary={<>aoe4world, YouTube, Twitch</>}>{t("sources")}</PageSources>
    </section>
  );
}
