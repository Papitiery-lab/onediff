import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { PageSources } from "@/components/common/page-sources";
import { DOFUS_CHANNELS } from "@/games/dofus/youtube/channels";
import { dofusVideos } from "@/games/dofus/youtube/client";
import { dofusSeo } from "@/games/dofus/seo";

export async function generateMetadata() {
  const t = await getTranslations("Dofus");
  return dofusSeo("/dofus/videos", t("videosTitle"), t("videosSeo"));
}

export default async function DofusVideos({ searchParams }: PageProps<"/[locale]/dofus/videos">) {
  const t = await getTranslations("GameVideos");
  const d = await getTranslations("Dofus");
  return (
    <div className="space-y-8">
      <header>
        <PageBand tone="dofus" title={d("videosTitle")} text={d("videosBand")} />
        <PageSources>{t("source", { channels: DOFUS_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <GameVideos path="/dofus/videos" videos={dofusVideos} searchParams={searchParams as Promise<VideoSearch>} />
      </Suspense>
    </div>
  );
}
