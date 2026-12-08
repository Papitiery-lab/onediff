import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { PageSources } from "@/components/common/page-sources";
import { seoPage } from "@/core/site/seo";
import { HOTS_CHANNELS } from "@/games/hots/youtube/channels";
import { hotsVideos } from "@/games/hots/youtube/client";

export const generateMetadata = () => seoPage("hotsVideos", "/hots/videos");

export default async function HotsVideos({ searchParams }: PageProps<"/[locale]/hots/videos">) {
  const t = await getTranslations("GameVideos");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <PageSources>{t("source", { channels: HOTS_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <GameVideos path="/hots/videos" videos={hotsVideos} searchParams={searchParams as Promise<VideoSearch>} />
      </Suspense>
    </div>
  );
}
