import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { num, pct, type Lang } from "@/i18n/format";
import { seoMetadata } from "@/core/site/seo";
import { RaceMark } from "@/games/sc2/components/marks";
import { Sc2Sources } from "@/games/sc2/components/sources";
import { getLadder } from "@/games/sc2/pulse/client";
import { isRace, isRegion, REGIONS, winRate, type Race, type Region } from "@/games/sc2/pulse/model";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Sc2"), getLocale()]);
  return seoMetadata({ path: "/sc2/classements", locale, title: `${t("ladderTitle")} · StarCraft II`, description: t("raceShareHint") });
}

type Filters = { region: Region; race: Race | null; pros: boolean };

async function Table({ filters }: { filters: Filters }) {
  const [t, lang] = await Promise.all([getTranslations("Sc2"), getLocale() as Promise<Lang>]);
  const ladder = await getLadder(filters.region);
  if (!ladder) return <EmptyState>{t("unavailable")}</EmptyState>;
  const rows = ladder.rows.filter((r) => (!filters.race || r.race === filters.race) && (!filters.pros || r.pro));
  return (
    <section className="space-y-3">
      <p className="text-sm text-muted-foreground">{filters.pros ? t("prosHint") : t("ladderIntro", { season: ladder.season })}</p>
      {rows.length === 0 ? (
        <EmptyState>{t("noLadderRows")}</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">{t("rank")}</th>
                <th className="px-2 py-2.5 font-medium">{t("player")}</th>
                <th className="px-2 py-2.5 text-right font-medium">{t("rating")}</th>
                <th className="hidden px-2 py-2.5 text-right font-medium sm:table-cell">{t("recordShort")}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t("winRateShort")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => {
                const wr = winRate(r.wins, r.losses);
                return (
                  <tr key={r.id} className="hover:bg-muted/50">
                    <td className="px-4 py-2 font-mono text-muted-foreground tabular-nums">{r.rank}</td>
                    <td className="px-2 py-2">
                      <Link href={`/sc2/joueurs/${r.id}`} className="hit flex items-center gap-2 font-medium hover:text-info-text">
                        <RaceMark race={r.race} label={r.race ? t(`races.${r.race}`) : ""} className="size-5 text-xs" />
                        <span className="truncate">{r.pro?.nickname ?? r.name}</span>
                        {r.pro?.team && <span className="hidden text-xs font-normal text-muted-foreground md:inline">{r.pro.team}</span>}
                      </Link>
                    </td>
                    <td className="px-2 py-2 text-right font-mono tabular-nums">{num(r.rating, lang)}</td>
                    <td className="hidden px-2 py-2 text-right font-mono text-muted-foreground tabular-nums sm:table-cell">
                      {r.wins} – {r.losses}
                    </td>
                    <td className="px-4 py-2 text-right font-mono tabular-nums">{wr === null ? "–" : pct(wr, lang, 0)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default function Sc2Ladder({ searchParams }: PageProps<"/[locale]/sc2/classements">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/[locale]/sc2/classements">["searchParams"] }) {
  const sp = await searchParams;
  const t = await getTranslations("Sc2");
  const filters: Filters = {
    region: isRegion(sp.region) ? sp.region : "EU",
    race: isRace(sp.race) && sp.race !== "random" ? sp.race : null,
    pros: sp.pros === "1",
  };
  const base = { region: filters.region === "EU" ? undefined : filters.region, race: filters.race ?? undefined, pros: filters.pros ? "1" : undefined };
  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">{t("ladderTitle")}</h1>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <FilterLinks
          label={t("region")}
          current={filters.region}
          items={REGIONS.map((r) => ({ value: r, label: t(`regions.${r}`), href: withParams("/sc2/classements", base, { region: r === "EU" ? undefined : r }) }))}
        />
        <FilterLinks
          label={t("playerType")}
          current={filters.pros ? "pros" : "all"}
          items={[
            { value: "all", label: t("all"), href: withParams("/sc2/classements", base, { pros: undefined }) },
            { value: "pros", label: t("prosOnly"), href: withParams("/sc2/classements", base, { pros: "1" }) },
          ]}
        />
        <FilterLinks
          label={t("race")}
          current={filters.race ?? "all"}
          items={[
            { value: "all", label: t("all"), href: withParams("/sc2/classements", base, { race: undefined }) },
            ...(["terran", "protoss", "zerg"] as const).map((r) => ({
              value: r,
              label: t(`races.${r}`),
              href: withParams("/sc2/classements", base, { race: r }),
              icon: <RaceMark race={r} label="" className="size-4 text-xs" />,
            })),
          ]}
        />
      </div>
      <Suspense key={`${filters.region}-${filters.race}-${filters.pros}`} fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <Table filters={filters} />
      </Suspense>
      <Sc2Sources pulse />
    </div>
  );
}
