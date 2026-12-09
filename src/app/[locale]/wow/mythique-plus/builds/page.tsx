import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { getSeason, getSpecUsage, getTopBuilds } from "@/games/wow/raiderio";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TopBuildView } from "@/games/wow/components/top-build-view";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("topTitle") };
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const chip = (on: boolean) => `flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${on ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/60"}`;

async function Top({ searchParams }: { searchParams: SP }) {
  const [t, season, sp] = await Promise.all([getTranslations("Wow"), getSeason(), searchParams]);
  const usage = season ? await getSpecUsage(season.slug) : null;
  if (!season || !usage) return <EmptyState>{t("tierDown")}</EmptyState>;
  const specs = [...usage.specs].sort((a, b) => a.cls.localeCompare(b.cls) || a.spec.localeCompare(b.spec));
  const picked = specs.find((s) => `${s.cls}|${s.spec}` === `${one(sp.classe)}|${one(sp.spec)}`) ?? null;
  const data = picked ? await getTopBuilds(season.slug, picked.cls, picked.spec) : null;
  return (
    <div className="space-y-6">
      <ul className="flex flex-wrap gap-2" aria-label={t("topPick")}>
        {specs.map((s) => (
          <li key={`${s.cls}|${s.spec}`}>
            <Link href={`/wow/mythique-plus/builds?${new URLSearchParams({ classe: s.cls, spec: s.spec })}`} className={chip(picked?.cls === s.cls && picked.spec === s.spec)}>
              <Suspense fallback={null}><ClassIcon cls={s.cls} spec={s.spec} size={24} /></Suspense>
              <span>{s.spec} <span className="text-muted-foreground">{s.cls}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!picked ? (
        <EmptyState>{t("topPickHint")}</EmptyState>
      ) : !data ? (
        <EmptyState>{t("topDown")}</EmptyState>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Suspense fallback={null}><ClassIcon cls={picked.cls} spec={picked.spec} size={44} /></Suspense>
            <div>
              <h2 className="text-2xl font-semibold">{picked.spec} {picked.cls}</h2>
              <p className="text-sm text-muted-foreground">{t("topUsage", { pct: Math.round(picked.share * 100), role: t(`tierRole_${picked.role}` as "tierRole_tank") })}</p>
            </div>
          </div>
          <TopBuildView stats={data.stats} />
        </div>
      )}
    </div>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/wow/mythique-plus/builds">) {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("topTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("topIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Top searchParams={searchParams} />
      </Suspense>
      <p className="text-sm text-muted-foreground">{t("topNoWinrate")}</p>
      <WowSources />
    </div>
  );
}
