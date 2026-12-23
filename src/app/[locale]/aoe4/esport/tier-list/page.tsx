import { Link } from "@/i18n/navigation";
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageSources } from "@/components/common/page-sources";
import { proMetaData } from "@/esport/pro-meta-data";
import type { ProCivRow } from "@/esport/pro-meta";
import { tournamentHref } from "@/esport/components/format";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { PageBand } from "@/components/common/page-band";
import { TierSourceTabs } from "@/games/aoe4/components/tier-source-tabs";
import { pct, type Lang } from "@/i18n/format";
import { FilterLinks } from "@/components/common/filter-links";
import type { MapKind } from "@/games/aoe4/maps/maps";
import { cn } from "@/lib/utils";

const KINDS = ["all", "land", "hybrid", "water"] as const;
type Kind = (typeof KINDS)[number];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ProTier");
  return autoSeo("/aoe4/esport/tier-list", t("metaTitle"));
}

const TIER_STYLE: Record<ProCivRow["tier"], string> = {
  S: "bg-brand text-on-brand",
  A: "bg-mustard text-on-brand",
  B: "bg-teal text-on-brand",
  C: "bg-secondary text-foreground",
  D: "bg-muted text-muted-foreground",
};

async function ProTiers({ searchParams }: { searchParams: Promise<{ carte?: string }> }) {
  const sp = await searchParams;
  const kind: Kind = (KINDS as readonly string[]).includes(sp.carte ?? "") ? (sp.carte as Kind) : "all";
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("ProTier");
  const data = await proMetaData();
  if (!data) return <p className="text-muted-foreground">{t("unavailable")}</p>;
  const view = kind === "all" ? data : data.byKind[kind as MapKind];
  const tiers = (["S", "A", "B", "C", "D"] as const).map((tier) => ({ tier, rows: view.rows.filter((r) => r.tier === tier) }));
  return (
    <>
      <FilterLinks
        label={t("mapKind")}
        current={kind}
        items={KINDS.map((k) => ({ value: k, label: t(`kind.${k}`), href: k === "all" ? "/aoe4/esport/tier-list" : `/aoe4/esport/tier-list?carte=${k}` }))}
      />
      <p className="text-sm text-muted-foreground">
        {kind === "all" ? t("from", { games: data.games, drafts: data.drafts }) : t("fromKind", { games: view.games, n: data.kindTournaments })}{" "}
        {data.tournaments.map((x, i) => (
          <span key={x.page}>
            {i > 0 && ", "}
            <Link href={`${tournamentHref(x.page)}?vue=stats`} className="text-brand-text hover:underline">
              {x.name}
            </Link>
          </span>
        ))}
        .
      </p>
      {kind !== "all" && (
        <div className="space-y-1.5 text-sm">
          <p className="text-muted-foreground">{t("mapsPlayed")}</p>
          {data.mapsByKind[kind as MapKind].length === 0 ? (
            <p className="text-muted-foreground">{t("noMapOfKind")}</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {data.mapsByKind[kind as MapKind].map((m) => (
                <li key={m.name} className="rounded-md border border-border px-2 py-0.5 text-xs">
                  {m.name} <span className="text-muted-foreground tabular-nums">· {m.games}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="space-y-3">
        {tiers.map(({ tier, rows }, i) => (
          <Card key={tier} size="sm" className={i === 0 ? "shadow-stack mr-2.5 mb-5" : undefined}>
            <CardContent className="flex gap-4">
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md text-lg font-bold", TIER_STYLE[tier])}>{tier}</span>
              {rows.length === 0 ? (
                <p className="self-center text-sm text-muted-foreground">–</p>
              ) : (
                <ul className="grid flex-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                  {rows.map((r) => (
                    <li key={r.civ} className="flex items-center justify-between gap-3 py-1 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static flag */}
                        <img src={flagSrc(r.civ)} alt="" width={30} height={20} loading="lazy" className="h-5 w-[30px] shrink-0 rounded-[2px] object-cover" />
                        <span className="truncate font-medium">{civLabel(r.civ, lang)}</span>
                      </span>
                      <span className="flex shrink-0 gap-3 text-xs text-muted-foreground tabular-nums">
                        <span className="font-medium text-foreground" title={t("winRateHelp")}>
                          {r.played ? pct((r.wins / r.played) * 100, lang) : "–"}
                        </span>
                        <span>{t("played", { count: r.played })}</span>
                        {view.drafts > 0 && <span className={cn(r.banned > 0 && "text-danger")}>{t("banned", { count: r.banned })}</span>}
                        {view.drafts > 0 && <span className="hidden sm:inline">{t("picked", { count: r.picked })}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="max-w-3xl text-xs text-muted-foreground">{view.drafts > 0 ? t("method") : t("methodNoDrafts")}</p>
    </>
  );
}

export default async function ProTierListPage({ searchParams }: { searchParams: Promise<{ carte?: string }> }) {
  const t = await getTranslations("ProTier");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <TierSourceTabs current="pro" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <ProTiers searchParams={searchParams} />
      </Suspense>
      <PageSources summary={<>Liquipedia (CC BY-SA), aoe2cm.net</>}>{t("sources")}</PageSources>
    </section>
  );
}
