import { Link } from "@/i18n/navigation";
import { PageBand } from "@/components/common/page-band";
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { ClickableRow } from "@/components/common/clickable-row";
import { CountryFlag } from "@/components/common/country-flag";
import { PageSources } from "@/components/common/page-sources";
import { playerHref } from "@/esport/components/format";
import { proLeaderboard } from "@/esport/pros";
import { pct, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ProTier");
  return autoSeo("/aoe4/esport/joueurs", t("playersMeta"));
}

async function Ranking({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams;
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), 20);
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("ProTier");
  const data = await proLeaderboard(page);
  if (!data) return <p className="text-muted-foreground">{t("unavailable")}</p>;
  return (
    <>
      <Card size="sm">
        <CardContent className="relative overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-2 font-normal">{t("rank")}</th>
                <th className="py-2 font-normal">{t("player")}</th>
                <th className="py-2 text-right font-normal">{t("rating")}</th>
                <th className="py-2 text-right font-normal">{t("games")}</th>
                <th className="py-2 text-right font-normal">{t("winRate")}</th>
                <th className="py-2 text-right font-normal">
                  <span className="sr-only">{t("ladderGames")}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.rows.map((r) => (
                <ClickableRow key={`${r.rank}-${r.name}`} href={playerHref(r.liquipediaName ?? r.name)} className={cn("transition-colors hover:bg-info/10", !r.active && "text-muted-foreground")}>
                  <td className="py-2 font-pixel text-xs tabular-nums">{r.rank}</td>
                  <td className="py-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <CountryFlag code={r.country} />
                      <Link href={playerHref(r.liquipediaName ?? r.name)} className="flex min-h-10 min-w-0 items-center truncate font-medium hover:text-brand-text hover:underline">
                        {r.liquipediaName ?? r.name}
                      </Link>
                      {!r.active && <span className="text-xs">({t("inactive")})</span>}
                    </span>
                  </td>
                  <td className="py-2 text-right tabular-nums">{r.rating}</td>
                  <td className="py-2 text-right tabular-nums">{r.games}</td>
                  <td className="py-2 text-right tabular-nums">{r.winRate === null ? "–" : pct(r.winRate, lang)}</td>
                  <td className="py-2 text-right">
                    {r.profileId && (
                      <Link href={`/aoe4/joueurs/${r.profileId}`} className="inline-flex min-h-10 items-center text-xs text-brand-text hover:underline">
                        {t("ladderGames")} →
                      </Link>
                    )}
                  </td>
                </ClickableRow>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <nav className="flex justify-between text-sm">
        {page > 1 ? (
          <Link href={page === 2 ? "/aoe4/esport/joueurs" : `/aoe4/esport/joueurs?page=${page - 1}`} className="text-brand-text hover:underline">
            ← {t("prev")}
          </Link>
        ) : (
          <span />
        )}
        {data.next && (
          <Link href={`/aoe4/esport/joueurs?page=${page + 1}`} className="text-brand-text hover:underline">
            {t("more")} →
          </Link>
        )}
      </nav>
    </>
  );
}

export default async function ProPlayersPage({ searchParams }: PageProps<"/[locale]/aoe4/esport/joueurs">) {
  const t = await getTranslations("ProTier");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("playersTitle")} />
      <p className="max-w-3xl text-sm text-muted-foreground">{t("playersIntro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Ranking searchParams={searchParams as Promise<{ page?: string }>} />
      </Suspense>
      <PageSources summary={<a className="underline underline-offset-2" href="https://aoe4world.com/esports/leaderboards/1">aoe4world</a>}>{t("playersSource")}</PageSources>
    </section>
  );
}
