import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { GameVideos, type VideoSearch } from "@/components/common/game-videos";
import { PageSources } from "@/components/common/page-sources";
import { seoPage } from "@/core/site/seo";
import { POKEMON_CHANNELS } from "@/games/pokemon/youtube/channels";
import { pokemonVideos } from "@/games/pokemon/youtube/client";

export const generateMetadata = () => seoPage("pokemonVideos", "/pokemon-champions/videos");

export default async function Videos({ searchParams }: PageProps<"/[locale]/pokemon-champions/videos">) {
  const t = await getTranslations("GameVideos");
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight">{t("title")}</h1>
        <PageSources>{t("source", { channels: POKEMON_CHANNELS.map((c) => c.name).join(", ") })}</PageSources>
      </header>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <GameVideos path="/pokemon-champions/videos" videos={pokemonVideos} searchParams={searchParams as Promise<VideoSearch>} formats />
      </Suspense>
    </div>
  );
}
