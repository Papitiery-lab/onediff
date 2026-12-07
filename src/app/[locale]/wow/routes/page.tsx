/* eslint-disable @next/next/no-img-element -- Raider.io dungeon icons */
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { getSeason } from "@/games/wow/raiderio";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("routesTitle") };
}

/** Public keys of Keystone.guru routes we show with its official embed, by dungeon short name. Filled with the routes Keystone.guru recommends. */
const ROUTES: Record<string, string[]> = {};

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
          {(ROUTES[d.short] ?? []).map((key) => (
            <iframe key={key} src={`https://keystone.guru/route/${key}/embed`} title={d.name} loading="lazy" className="mt-3 h-[420px] w-full rounded-lg border border-border" />
          ))}
          {(ROUTES[d.short] ?? []).length === 0 && <p className="mt-3 text-sm text-muted-foreground">{t("routesSoon")}</p>}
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
