import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { PageSources } from "@/components/common/page-sources";
import { seoPage } from "@/core/site/seo";
import { DOW4_CHANNELS } from "@/games/dow4/youtube/channels";
import { dow4Videos } from "@/games/dow4/youtube/client";

export const generateMetadata = () => seoPage("dow4Videos", "/dow4/videos");

export default async function Dow4Videos({ searchParams }: PageProps<"/[locale]/dow4/videos">) {
  const t = await getTranslations("GameVideos");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="border-l-[6px] border-brand pl-3 text-4xl font-extrabold tracking-tight uppercase">{t("title")}</h1>
        <PageSources>{t("source", { channels: DOW4_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <GameVideos path="/dow4/videos" videos={dow4Videos} searchParams={searchParams as Promise<VideoSearch>} />
      </Suspense>
    </div>
  );
}
