import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";
import { getPvpSpecUsage } from "@/games/wow/pvp";
import { classLabel, specLabel } from "@/games/wow/classes";
import { DataStamp } from "@/games/wow/components/data-stamp";
import { BracketTabs, parseBracket } from "@/games/wow/components/pvp-tiers";
import { LoadoutSection } from "@/games/wow/components/loadout-section";
import { blizzardLocale } from "@/games/wow/blizzard-locale";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/guides/pvp/build", (await getTranslations("Wow"))("pvpBuildTitle"));
}

const one = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").slice(0, 40);

async function Build({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [sp, t, loc, lang] = await Promise.all([searchParams, getTranslations("Wow"), blizzardLocale(), getLocale()]);
  const bracket = parseBracket(sp.mode);
  const data = await getPvpSpecUsage(bracket);
  const spec = data?.specs.find((s) => s.cls === one(sp.classe) && s.spec === one(sp.spec));
  if (!data) return <EmptyState>{t("pvpDown")}</EmptyState>;
  if (!spec) return <EmptyState>{t("pvpBuildNone")}</EmptyState>;
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Link href={`/wow/guides/pvp?mode=${bracket}`} className="text-sm text-brand-text hover:underline">
          {t("pvpBackGuide")}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">
          {specLabel(spec.spec, lang)} {classLabel(spec.cls, lang)}
        </h1>
        <p className="text-sm text-muted-foreground">{t(`bracket_${bracket}` as "bracket_2v2")}</p>
        <DataStamp season={data.season ? t("pvpSeason", { n: data.season }) : ""} at={data.at} />
      </header>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <LoadoutSection who={spec.players.map((p) => ({ region: "eu", realmSlug: p.realmSlug, name: p.name }))} locale={loc} />
      </Suspense>
      <section className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-semibold">{t("pvpClimbTitle")}</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          {(["pvpClimb1", "pvpClimb2", "pvpClimb3", "pvpClimb4"] as const).map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

async function Shell({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return (
    <div className="space-y-6">
      <BracketTabs base="/wow/guides/pvp" bracket={parseBracket(sp.mode)} />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <Build searchParams={searchParams} />
      </Suspense>
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/guides/pvp/build">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
      <Shell searchParams={props.searchParams} />
    </Suspense>
  );
}
