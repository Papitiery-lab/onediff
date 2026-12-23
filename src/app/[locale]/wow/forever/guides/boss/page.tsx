import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { ForeverBossGuide } from "@/games/wow/components/forever-boss-guide";
import { EncounterTips } from "@/games/wow/components/forever-tips-groups";
import { ForeverGuideVideos } from "@/games/wow/components/forever-guide-videos";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides/boss", (await getTranslations("WowBoss"))("title"));
}

export default function Page() {
  return (
    <div className="space-y-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverBossGuide />
      </Suspense>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <EncounterTips kind="raid" />
      </Suspense>
      <Suspense fallback={null}>
        <ForeverGuideVideos topic="raid" limit={8} />
      </Suspense>
    </div>
  );
}
