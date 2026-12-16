/* eslint-disable @next/next/no-img-element -- Raider.io dungeon icons */
import { autoSeo } from "@/core/site/seo";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { getSeason } from "@/games/wow/raiderio";
import { WowSources } from "@/games/wow/components/wow-parts";
import { RouteEmbeds } from "@/games/wow/components/route-embeds";

export async function generateMetadata() {
  return autoSeo("/wow/routes", (await getTranslations("Wow"))("routesTitle"));
}

async function List() {
  const [t, season] = await Promise.all([getTranslations("Wow"), getSeason()]);
  if (!season) return <EmptyState>{t("rioDown")}</EmptyState>;
  return (
    <ul className="space-y-4">
      {season.dungeons.map((d) => (
        <li key={d.slug} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            {d.icon ? <img src={d.icon} alt="" width={44} height={44} className="size-11 rounded-md" loading="lazy" /> : <span className="size-11 rounded-md bg-muted" />}
            <h2 className="min-w-0 flex-1 truncate text-lg font-semibold">{d.name}</h2>
            <span className="score text-sm text-muted-foreground">{d.timerMs ? `${Math.round(d.timerMs / 60000)} min` : ""}</span>
          </div>
          <div className="mt-3">
            <Suspense fallback={<div className="h-12 animate-pulse rounded-lg bg-muted/60" />}>
              <RouteEmbeds dungeon={d.name} />
            </Suspense>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("routesTitle")}</h1>
        <p className="text-muted-foreground">{t("routesIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
      <p className="text-sm">
        <a href="https://keystone.guru" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-medium text-brand-text hover:underline">
          {t("routesCredit")} <ExternalLink className="size-3.5" aria-hidden />
        </a>
      </p>
      <WowSources />
    </div>
  );
}
