import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks } from "@/components/common/filter-links";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import { cn } from "@/lib/utils";
import { rateGame } from "@/games/lol/analysis/rating";
import { ChampIcon, kdaText, makeDd, Score } from "@/games/lol/components/game-parts";
import { RankEmblem } from "@/games/lol/components/rank-emblem";
import { getChampions, getRunes, getVersion } from "@/games/lol/data/ddragon";
import { hasRiotKey } from "@/games/lol/riot/client";
import { isPlatform, riotIdSlug, type Platform } from "@/games/lol/riot/regions";
import { ladderGames } from "@/games/lol/watch/ladder";
import { proStreamers } from "@/games/lol/watch/pros";
import type { Lang } from "@/i18n/format";

export const generateMetadata = () => seoPage("lol", "/lol/regarder");

const SERVERS: { id: Platform; label: string }[] = [
  { id: "euw1", label: "EUW" },
  { id: "kr", label: "KR" },
  { id: "na1", label: "NA" },
];

async function Ladder({ platform }: { platform: Platform }) {
  const [t, lang, data] = await Promise.all([getTranslations("LolWatch"), getLocale() as Promise<Lang>, ladderGames(platform)]);
  if ("error" in data) return <EmptyState>{data.error}</EmptyState>;
  if (data.length === 0) return <EmptyState>{t("empty")}</EmptyState>;
  const [version, champions, runes] = await Promise.all([getVersion(), getChampions(lang), getRunes()]);
  const dd = makeDd(version, champions, runes);
  return (
    <ul className="space-y-2">
      {data.map((x) => {
        const base = `/lol/joueurs/${platform}/${riotIdSlug(x.gameName, x.tagLine)}`;
        const rated = x.last ? rateGame(x.last.m) : null;
        const me = rated?.find((r) => r.p.puuid === x.puuid);
        const win = x.last?.me.win;
        return (
          <li
            key={x.puuid}
            className={cn(
              "grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
              win === undefined ? "border-border" : win ? "border-l-4 border-l-success" : "border-l-4 border-l-danger",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="w-6 shrink-0 text-center font-mono text-sm text-muted-foreground">{x.rank}</span>
              <RankEmblem tier="challenger" size={36} />
              <div className="min-w-0">
                <Link href={base} className="block truncate font-semibold hover:underline">
                  {x.gameName}
                  <span className="font-normal text-muted-foreground">#{x.tagLine}</span>
                </Link>
                <p className="text-xs text-muted-foreground">
                  {t("lp", { n: x.lp })} · {t("wl", { w: x.wins, l: x.losses })}
                </p>
              </div>
            </div>
            {x.last && me ? (
              <div className="flex flex-wrap items-center gap-3">
                <ChampIcon dd={dd} p={x.last.me} size={36} />
                <span className="font-mono text-sm tabular-nums">{kdaText(x.last.me)}</span>
                <Score rating={me.rating} lang={lang} />
                <Link href={`${base}/parties/${x.last.m.metadata.matchId}`} className="inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-medium hover:border-brand">
                  {t("analyze")}
                </Link>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">{t("noGame")}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

async function Pros() {
  const [t, lang, pros] = await Promise.all([getTranslations("LolWatch"), getLocale() as Promise<Lang>, proStreamers()]);
  if (pros.length === 0) return null;
  const [version, champions, runes] = await Promise.all([getVersion(), getChampions(lang), getRunes()]);
  const dd = makeDd(version, champions, runes);
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight">{t("proTitle")}</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("proIntro")}</p>
      </div>
      <ul className="space-y-2">
        {pros.map((x) => {
          const base = `/lol/joueurs/${x.platform}/${riotIdSlug(x.gameName, x.tagLine)}`;
          const rated = x.last ? rateGame(x.last.m) : null;
          const me = rated?.find((r) => r.p.puuid === x.last?.me.puuid);
          const win = x.last?.me.win;
          const btn = "inline-flex h-9 items-center rounded-md border border-border px-3 text-sm font-medium hover:border-brand";
          return (
            <li
              key={x.name}
              className={cn(
                "grid gap-3 rounded-xl border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
                win === undefined ? "border-border" : win ? "border-l-4 border-l-success" : "border-l-4 border-l-danger",
              )}
            >
              <div className="min-w-0">
                <Link href={base} className="block truncate font-semibold hover:underline">
                  {x.name}
                </Link>
                <p className="truncate text-xs text-muted-foreground">
                  {x.team} · {x.gameName}#{x.tagLine}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {x.last && me && (
                  <>
                    <ChampIcon dd={dd} p={x.last.me} size={36} />
                    <span className="font-mono text-sm tabular-nums">{kdaText(x.last.me)}</span>
                    <Score rating={me.rating} lang={lang} />
                    <Link href={`${base}/parties/${x.last.m.metadata.matchId}`} className={btn}>
                      {t("analyze")}
                    </Link>
                  </>
                )}
                <a href={x.replay ?? `https://www.twitch.tv/${x.twitch}`} target="_blank" rel="noopener noreferrer" className={btn}>
                  {x.replay ? t("replay") : t("channel")}
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

async function WatchContent({ searchParams }: { searchParams: Promise<{ serveur?: string }> }) {
  const sp = await searchParams;
  const platform: Platform = isPlatform(sp.serveur) && SERVERS.some((s) => s.id === sp.serveur) ? sp.serveur : "euw1";
  const t = await getTranslations("LolWatch");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-muted-foreground">{t("intro")}</p>
      </header>
      <FilterLinks
        label={t("server")}
        current={platform}
        items={SERVERS.map((s) => ({ value: s.id, label: s.label, href: s.id === "euw1" ? "/lol/regarder" : `/lol/regarder?serveur=${s.id}` }))}
      />
      {hasRiotKey() ? (
        <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
          <Ladder platform={platform} />
        </Suspense>
      ) : (
        <EmptyState>{t("noKey")}</EmptyState>
      )}
      {hasRiotKey() && (
        <Suspense fallback={null}>
          <Pros />
        </Suspense>
      )}
    </section>
  );
}

export default function WatchPage({ searchParams }: PageProps<"/[locale]/lol/regarder">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <WatchContent searchParams={searchParams as Promise<{ serveur?: string }>} />
    </Suspense>
  );
}
