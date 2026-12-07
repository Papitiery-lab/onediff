import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { PageSources } from "@/components/common/page-sources";
import { seoPage } from "@/core/site/seo";
import { LOL_CHANNELS } from "@/games/lol/youtube/channels";
import { lolVideos } from "@/games/lol/youtube/client";

export const generateMetadata = () => seoPage("lolVideos", "/lol/videos");

export default async function LolVideos({ searchParams }: PageProps<"/[locale]/lol/videos">) {
  const t = await getTranslations("LolVideos");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <PageSources>{t("source", { channels: LOL_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <GameVideos path="/lol/videos" videos={lolVideos} searchParams={searchParams as Promise<VideoSearch>} ns="LolVideos" roles />
      </Suspense>
    </div>
  );
}
