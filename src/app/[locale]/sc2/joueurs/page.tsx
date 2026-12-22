import { Suspense } from "react";
import { Star } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { num, type Lang } from "@/i18n/format";
import { Sc2PlayerSearch } from "@/games/sc2/components/player-search";
import { LeagueBadge, RaceMark } from "@/games/sc2/components/marks";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { Sc2FavoriteButton, sc2Favorites } from "@/games/sc2/components/favorite-button";
import { searchPlayers } from "@/games/sc2/pulse/client";
import { currentAccount } from "@/core/account/current";
import { mySc2Characters } from "@/games/sc2/my-characters";
import { seoMetadata } from "@/core/site/seo";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/joueurs", locale, title: t("playersTitle"), description: t("searchHint") });
}

async function favoriteList() {
  const a = await currentAccount().catch(() => null);
  return (a?.favorites ?? []).filter((g) => g.game === "sc2");
}

async function Results({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim() ?? "";
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const fav = await sc2Favorites();
  if (q.length < 2) {
    const [mine, me] = await Promise.all([favoriteList(), mySc2Characters()]);
    return (
      <div className="space-y-6">
        <p className="text-sm text-muted-foreground">{t("searchHint")}</p>
        {me.signedIn && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("myCharacters")}</h2>
            {me.tags.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t("notLinked")}{" "}
                <Link href="/compte" className="font-semibold text-info-text underline">
                  {t("linkBattlenet")}
                </Link>
              </p>
            ) : me.characters.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noCharacter", { tag: me.tags.join(", ") })}</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {me.characters.map((h) => (
                  <li key={h.id}>
                    <Link href={`/sc2/joueurs/${h.id}`} className="flex items-center gap-3 rounded-xl border border-info/40 bg-card py-3 pr-4 pl-4 transition-colors hover:border-info">
                      <RaceMark race={h.race} label={h.race ? t(`races.${h.race}`) : ""} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{h.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {t(`regions.${h.region as "EU" | "US" | "KR" | "CN"}`)} · {t("totalGames", { n: num(h.games, lang) })}
                        </span>
                      </span>
                      <LeagueBadge league={h.league} label={h.league ? t(`leagues.${h.league}`) : ""} className="size-9" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {mine.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("myFavorites")}</h2>
            <ul className="flex flex-wrap gap-2">
              {mine.map((g) => (
                <li key={g.profileId}>
                  <Link href={`/sc2/joueurs/${g.profileId}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-mustard/60">
                    <Star className="size-3.5 fill-current text-mustard-text" aria-hidden /> {g.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    );
  }
  const hits = await searchPlayers(q);
  if (hits === null) return <EmptyState>{t("unavailable")}</EmptyState>;
  if (hits.length === 0) return <EmptyState>{t("noResult", { q })}</EmptyState>;
  return (
    <section className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("resultsFor", { count: hits.length, q })}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {hits.map((h) => (
          <li key={h.id} className="relative">
            <Link
              href={`/sc2/joueurs/${h.id}`}
              className="flex items-center gap-3 rounded-xl border border-border bg-card py-3 pr-16 pl-4 transition-colors hover:border-info/60"
            >
              <RaceMark race={h.race} label={h.race ? t(`races.${h.race}`) : ""} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {h.pro ? h.pro.nickname : h.name}
                  {h.pro && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{h.name}</span>}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {t(`regions.${h.region as "EU" | "US" | "KR" | "CN"}`)} · {t("totalGames", { n: num(h.games, lang) })}
                </span>
              </span>
              <span className="flex flex-col items-end gap-1">
                <LeagueBadge league={h.league} label={h.league ? t(`leagues.${h.league}`) : ""} className="size-9" />
                <span className="font-mono text-xs tabular-nums text-muted-foreground">{num(h.rating ?? h.ratingMax, lang)}</span>
              </span>
            </Link>
            <Sc2FavoriteButton id={h.id} favorite={fav.ids.has(h.id)} signedIn={fav.signedIn} retour={`/sc2/joueurs?q=${encodeURIComponent(q)}`} className="absolute top-1/2 right-3 -translate-y-1/2" />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function SearchBox({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q;
  return <Sc2PlayerSearch defaultValue={typeof q === "string" ? q : undefined} />;
}

export default async function Sc2Players({ searchParams }: PageProps<"/[locale]/sc2/joueurs">) {
  const t = await getTranslations("Sc2");
  const sp = searchParams as Promise<{ q?: string }>;
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-semibold tracking-tight">{t("playersTitle")}</h1>
      <Suspense fallback={<div className="h-11" />}>
        <SearchBox searchParams={sp} />
      </Suspense>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/60" />}>
        <Results searchParams={sp} />
      </Suspense>
      <Sc2Sources pulse />
    </div>
  );
}
