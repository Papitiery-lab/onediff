import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { gameDay, num, pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { seoMetadata } from "@/core/site/seo";
import { LeagueBadge, RaceMark } from "@/games/sc2/components/marks";
import { Sc2FavoriteButton, sc2Favorites } from "@/games/sc2/components/favorite-button";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { getPlayer, seasonNow } from "@/games/sc2/pulse/client";
import { isRegion, matchupRecord, winRate, type MatchLine, type SeasonTeam } from "@/games/sc2/pulse/model";

type RegionKey = "EU" | "US" | "KR" | "CN";
const LINK_LABEL: Record<string, string> = { LIQUIPEDIA: "Liquipedia", TWITCH: "Twitch", YOUTUBE: "YouTube", ALIGULAC: "Aligulac", TWITTER: "X" };

const parseId = (raw: string) => (/^\d{1,12}$/.test(raw) ? Number(raw) : null);

export async function generateMetadata({ params }: PageProps<"/[locale]/sc2/joueurs/[id]">) {
  const { id: raw } = await params;
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  const id = parseId(raw);
  const p = id ? await getPlayer(id) : null;
  const name = p && p !== "missing" ? (p.pro?.nickname ?? p.name) : t("playersTitle");
  return seoMetadata({ path: `/sc2/joueurs/${raw}`, locale, title: `${name} · StarCraft II`, description: t("searchHint"), noindex: !p || p === "missing" });
}

function SeasonCard({ team, best, t, lang }: { team: SeasonTeam | null; best: number; t: Awaited<ReturnType<typeof getTranslations<"Sc2">>>; lang: Lang }) {
  if (!team) {
    return (
      <section className="featured-gold rounded-xl border border-border bg-card p-5">
        <p className="text-sm font-semibold text-muted-foreground">{t("currentSeason")}</p>
        <p className="mt-2 text-sm">{t("noSeason")}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          {t("bestMmr")} <span className="font-mono text-foreground">{num(best, lang)}</span>
        </p>
      </section>
    );
  }
  const wr = winRate(team.wins, team.losses);
  return (
    <section className="featured-gold rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-muted-foreground">
          {t("currentSeason")} · {t("seasonN", { n: team.season })}
        </p>
        {team.league && (
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <LeagueBadge league={team.league} label={t(`leagues.${team.league}`)} className="size-12" />
            {t(`leagues.${team.league}`)}
          </span>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
        <div>
          <p className="font-mono text-5xl font-bold tabular-nums">{num(team.rating, lang)}</p>
          <p className="text-xs text-muted-foreground">{t("mmr")}</p>
        </div>
        <div className="space-y-0.5 text-sm">
          {team.regionRank && team.regionTeams && (
            <p>{t("rankInRegion", { rank: num(team.regionRank, lang), total: num(team.regionTeams, lang), region: t(`regions.${team.region as RegionKey}`) })}</p>
          )}
          <p className="text-muted-foreground">
            {t("record", { wins: team.wins, losses: team.losses })}
            {wr !== null && <> · {t("winRate", { pct: pct(wr, lang, 0) })}</>}
          </p>
          <p className="text-muted-foreground">
            {t("bestMmr")} <span className="font-mono text-foreground">{num(best, lang)}</span>
          </p>
        </div>
      </div>
    </section>
  );
}

function Games({ games, t, lang }: { games: MatchLine[]; t: Awaited<ReturnType<typeof getTranslations<"Sc2">>>; lang: Lang }) {
  if (games.length === 0) return <p className="text-sm text-muted-foreground">{t("noGames")}</p>;
  const wins = games.filter((g) => g.result === "win").length;
  return (
    <>
      <p className="text-sm text-muted-foreground">{t("streak", { n: wins, total: games.length })}</p>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {games.map((g) => (
          <li
            key={g.id}
            className={cn(
              "flex items-center gap-3 border-l-4 px-4 py-2.5 text-sm",
              g.result === "win" ? "border-l-success" : g.result === "loss" ? "border-l-danger" : "border-l-border",
            )}
          >
            <span className={cn("w-16 shrink-0 font-semibold", g.result === "win" ? "text-success" : g.result === "loss" ? "text-danger" : "text-muted-foreground")}>
              {t(g.result)}
            </span>
            <span className="hidden w-24 shrink-0 text-xs text-muted-foreground sm:block">{gameDay(g.date, lang)}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                {g.opponent && (
                  <>
                    <span className="text-xs text-muted-foreground">{t("vs")}</span>
                    <RaceMark race={g.opponent.race} label={g.opponent.race ? t(`races.${g.opponent.race}`) : ""} className="size-5 text-[10px]" />
                    <Link href={`/sc2/joueurs/${g.opponent.id}`} className="truncate font-medium hover:text-info-text">
                      {g.opponent.pro?.nickname ?? g.opponent.name}
                    </Link>
                  </>
                )}
                {g.opponentRating && <span className="font-mono text-xs text-muted-foreground tabular-nums">{num(g.opponentRating, lang)}</span>}
              </span>
              <span className="block truncate text-xs text-muted-foreground">{g.map}</span>
            </span>
            {g.ratingChange !== null && (
              <span className={cn("shrink-0 font-mono text-sm tabular-nums", g.ratingChange >= 0 ? "text-success" : "text-danger")}>
                {g.ratingChange > 0 ? "+" : ""}
                {g.ratingChange}
              </span>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

async function Profile({ id }: { id: number }) {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const [p, fav] = await Promise.all([getPlayer(id), sc2Favorites()]);
  if (p === "missing") notFound();
  if (!p) return <EmptyState>{t("unavailable")}</EmptyState>;
  const now = isRegion(p.region) ? await seasonNow(p.region) : null;
  const current = p.teams.find((s) => s.season === now) ?? null;
  const past = p.teams.filter((s) => s !== current);
  const title = p.pro?.nickname ?? p.name;
  const versus = matchupRecord(p.matches);
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-4 pt-2">
        <RaceMark race={p.race} label={p.race ? t(`races.${p.race}`) : ""} className="size-14 rounded-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-4xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">
            {[
              p.pro && p.name !== title ? p.name : null,
              t(`regions.${p.region as RegionKey}`),
              p.pro ? [t("pro"), p.pro.team].filter(Boolean).join(" · ") : null,
              t("totalGames", { n: num(p.games, lang) }),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <Sc2FavoriteButton id={id} favorite={fav.ids.has(id)} signedIn={fav.signedIn} retour={`/sc2/joueurs/${id}`} />
        {p.pro && p.pro.links.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {p.pro.links.map((l) => (
              <li key={l.type}>
                <a
                  href={l.url}
                  rel="noopener"
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium hover:border-info/60 hover:text-info-text"
                >
                  {LINK_LABEL[l.type] ?? l.type} <ArrowUpRight className="size-3" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>

      <SeasonCard team={current} best={p.ratingMax} t={t} lang={lang} />

      {versus.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight">{t("versusRaces")}</h2>
          <ul className="grid gap-2 sm:grid-cols-3">
            {versus.map((v) => (
              <li key={v.race} className="rounded-xl border border-border bg-card px-4 py-3">
                <div className="flex items-center gap-2">
                  <RaceMark race={v.race} label={t(`races.${v.race}`)} className="size-6" />
                  <span className="text-sm font-semibold">{t(`races.${v.race}`)}</span>
                  <span className={cn("ml-auto font-mono text-lg font-bold tabular-nums", (v.rate ?? 0) >= 50 ? "text-success" : "text-danger")}>{pct(v.rate ?? 0, lang, 0)}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className={cn("h-full rounded-full", (v.rate ?? 0) >= 50 ? "bg-success" : "bg-danger")} style={{ width: `${v.rate ?? 0}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{t("record", { wins: v.wins, losses: v.losses })}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-2xl font-bold tracking-tight">{t("lastGames")}</h2>
        <Games games={p.matches} t={t} lang={lang} />
      </section>

      {past.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("pastSeasons")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {past.slice(0, 12).map((s) => (
              <li key={`${s.season}-${s.race}`} className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <RaceMark race={s.race} label={s.race ? t(`races.${s.race}`) : ""} className="size-5 text-[10px]" />
                <span className="text-muted-foreground">{t("seasonN", { n: s.season })}</span>
                <span className="ml-auto font-mono tabular-nums">{num(s.rating, lang)}</span>
                <LeagueBadge league={s.league} label={s.league ? t(`leagues.${s.league}`) : ""} className="size-7" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

async function ProfileFor({ params }: { params: Promise<{ id: string }> }) {
  const id = parseId((await params).id);
  if (!id) notFound();
  return <Profile id={id} />;
}

export default function Sc2PlayerPage({ params }: PageProps<"/[locale]/sc2/joueurs/[id]">) {
  return (
    <>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/60" />}>
        <ProfileFor params={params} />
      </Suspense>
      <Sc2Sources pulse />
    </>
  );
}
