import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ForeverGuideVideos } from "@/games/wow/components/forever-guide-videos";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides", (await getTranslations("WowAdvice"))("guidesBothTitle"));
}

/** "PvE and PvP guides" (26/12): one page, PvE | PvP switch above (layout); the raid tips of the old Meta page live here, under the guide tiles. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, ta] = await Promise.all([getTranslations("Wow"), getTranslations("WowAdvice")]);
  const tiles = (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {([
        ["/wow/forever/guides/niveau", "levelingTitle", "levelingIntro"],
        ["/wow/forever/guides/boss", "bossTile", "bossTileDesc"],
        ["/wow/forever/guides/donjons", "dungeonTitle", "dungeonIntro"],
        ["/wow/forever/guides/equipement", "gearTitle", "gearIntro"],
        ["/wow/forever/guides/or-metiers", "economyTitle", "economyIntro"],
      ] as const).map(([href, title, desc]) => (
        <li key={href}>
          <Link href={href} className="block h-full rounded-xl border border-border bg-card p-4 transition hover:border-brand">
            <span className="block font-semibold">{ta(title)}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{ta(desc)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <SavoirTopicList version="forever" topic="raid" title={ta("guidesBothTitle")} intro={ta("guidesBothIntro")} searchParams={searchParams} before={tiles} />
      </Suspense>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverGuideVideos topic="pve" limit={8} />
      </Suspense>
      <Link href="/wow/forever/personnage" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
    </div>
  );
}
