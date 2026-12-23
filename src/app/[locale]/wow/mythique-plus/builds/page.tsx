import { DataStamp } from "@/games/wow/components/data-stamp";
import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { ChevronLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import { getSeason, getTopBuilds } from "@/games/wow/raiderio";
import { CLASSES, CLASS_SPECS, classLabel, specLabel } from "@/games/wow/classes";
import { characterPath, isRegion } from "@/games/wow/model";
import { ClassGrid } from "@/games/wow/components/class-grid";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TopBuildView } from "@/games/wow/components/top-build-view";
import { WowSources } from "@/games/wow/components/wow-parts";
import { getLocale } from "next-intl/server";

export async function generateMetadata() {
  return autoSeo("/wow/mythique-plus/builds", (await getTranslations("Wow"))("topTitle"));
}

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const chip = (on: boolean) => `flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm ${on ? "border-info bg-info/15 font-semibold" : "border-border hover:border-info/60"}`;

async function Top({ searchParams }: { searchParams: SP }) {
  const [t, lang, season, sp] = await Promise.all([getTranslations("Wow"), getLocale(), getSeason(), searchParams]);
  const cls = CLASSES.find((c) => c === one(sp.classe)) ?? null;
  const spec = cls && CLASS_SPECS[cls]?.includes(one(sp.spec)) ? one(sp.spec) : null;
  // Nothing picked: the class grid is the page.
  if (!cls || !spec)
    return (
      <div className="space-y-4">
        {season && <DataStamp season={season.name} at={null} />}
        <ClassGrid href={(c, s) => `/wow/mythique-plus/builds?${new URLSearchParams({ classe: c, spec: s })}`} intro={t("topGridIntro")} />
      </div>
    );
  if (!season) return <EmptyState>{t("tierDown")}</EmptyState>;
  const data = await getTopBuilds(season.slug, cls, spec);
  return (
    <div className="space-y-6">
      <Link href="/wow/mythique-plus/builds" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-text hover:underline">
        <ChevronLeft className="size-4" aria-hidden /> {t("topBack")}
      </Link>
      <div className="flex items-center gap-3">
        <Suspense fallback={null}><ClassIcon cls={cls} spec={spec} size={48} /></Suspense>
        <h2 className="text-2xl font-semibold">{specLabel(spec, lang)} {classLabel(cls, lang)}</h2>
      </div>
      <DataStamp season={season.name} at={data?.at} />
      <ul className="flex flex-wrap gap-2" aria-label={t("topPick")}>
        {(CLASS_SPECS[cls] ?? []).map((s) => (
          <li key={s}>
            <Link href={`/wow/mythique-plus/builds?${new URLSearchParams({ classe: cls, spec: s })}`} className={chip(s === spec)} aria-label={specLabel(s, lang)}>
              <Suspense fallback={null}><ClassIcon cls={cls} spec={s} size={28} /></Suspense>
              <span>{specLabel(s, lang)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!data ? (
        <EmptyState>{t("topDown")}</EmptyState>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold">{t("topPlayersTitle")}</h2>
            <ol className="divide-y divide-border rounded-xl border border-border bg-card px-3 sm:px-4">
              {data.top.map((p, i) => (
                <li key={`${p.realmSlug}-${p.name}`}>
                  <Link href={characterPath({ region: isRegion(p.region) ? p.region : "eu", realm: p.realmSlug, name: p.name })} className="flex min-h-12 items-center gap-3 py-2 text-sm hover:text-brand-text">
                    <span className="score w-6 shrink-0 text-muted-foreground">{i + 1}</span>
                    <Suspense fallback={null}><ClassIcon cls={cls} spec={spec} size={28} /></Suspense>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {p.name} <span className="text-xs font-normal text-muted-foreground">{p.realmSlug}</span>
                    </span>
                    <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{t("topRunLine", { level: p.level, dungeon: p.short || p.dungeon })}</span>
                    <span className="score w-14 shrink-0 text-right text-lg font-bold">{Math.round(p.score)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
          <h2 className="pt-2 text-xl font-semibold">{t("topBuildsBelow")}</h2>
          <TopBuildView stats={data.stats[lang === "fr" ? "fr" : "en"]} cls={cls} spec={spec} />
        </>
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
