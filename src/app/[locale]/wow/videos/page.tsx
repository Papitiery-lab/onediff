import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { PageSources } from "@/components/common/page-sources";
import { seoPage } from "@/core/site/seo";
import { WOW_CHANNELS } from "@/games/wow/youtube/channels";
import { wowVideos } from "@/games/wow/youtube/client";

export const generateMetadata = () => seoPage("wowVideos", "/wow/videos");

export default async function Videos({ searchParams }: PageProps<"/[locale]/wow/videos">) {
  const t = await getTranslations("GameVideos");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <PageSources>{t("source", { channels: WOW_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <GameVideos path="/wow/videos" videos={wowVideos} searchParams={searchParams as Promise<VideoSearch>} versions />
      </Suspense>
    </div>
  );
}
