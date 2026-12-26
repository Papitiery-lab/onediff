import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ForeverGuideVideos } from "@/games/wow/components/forever-guide-videos";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/pvp", (await getTranslations("WowAdvice"))("guidesBothTitle"));
}

/** The PvP side of "PvE and PvP guides": the creators' PvP tips (they used to be on Meta) and their videos. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, ta] = await Promise.all([getTranslations("Wow"), getTranslations("WowAdvice")]);
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <SavoirTopicList version="forever" topic="pvp" title={ta("guidesBothTitle")} intro={ta("pvpIntro")} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverGuideVideos topic="pvp" limit={8} />
      </Suspense>
      <Link href="/wow/forever/personnage" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
    </div>
  );
}
