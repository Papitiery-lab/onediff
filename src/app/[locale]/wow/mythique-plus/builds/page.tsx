import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { getSeason, getSpecUsage, getTopBuilds } from "@/games/wow/raiderio";
import { CLASSES, CLASS_SPECS } from "@/games/wow/classes";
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
  const cls = CLASSES.find((c) => c === one(sp.classe)) ?? null;
  const wanted = one(sp.spec);
  const picked = specs.find((s) => s.cls === cls && s.spec === wanted) ?? (cls && CLASS_SPECS[cls]?.includes(wanted) ? { cls, spec: wanted, role: "dps" as const, runs: 0, share: 0, tier: "C" as const } : null);
  const data = picked ? await getTopBuilds(season.slug, picked.cls, picked.spec) : null;
  return (
    <div className="space-y-6">
      <ul className="flex flex-wrap gap-2" aria-label={t("classesTitle")}>
        {CLASSES.map((c) => (
          <li key={c}>
            <Link href={`/wow/mythique-plus/builds?${new URLSearchParams({ classe: c })}`} className={chip(cls === c)}>
              <Suspense fallback={null}><ClassIcon cls={c} size={24} /></Suspense>
              <span>{c}</span>
            </Link>
          </li>
        ))}
      </ul>
      {cls && (
        <ul className="flex flex-wrap gap-2" aria-label={t("topPick")}>
          {(CLASS_SPECS[cls] ?? []).map((spec) => (
            <li key={spec}>
              <Link href={`/wow/mythique-plus/builds?${new URLSearchParams({ classe: cls, spec })}`} className={chip(picked?.spec === spec)}>
                <Suspense fallback={null}><ClassIcon cls={cls} spec={spec} size={24} /></Suspense>
                <span>{spec}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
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
              <p className="text-sm text-muted-foreground">{picked.runs === 0 ? "" : t("topUsage", { pct: Math.round(picked.share * 100), role: t(`tierRole_${picked.role}` as "tierRole_tank") })}</p>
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
