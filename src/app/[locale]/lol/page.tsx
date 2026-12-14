import { OPEN } from "@/core/site/features";
import { seoPage } from "@/core/site/seo";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Suspense } from "react";
import { EsportBlock, MetaBlock, Tiles, VideosBlock } from "@/games/lol/components/home-blocks";
import { PatchNote } from "@/games/lol/components/patch-note";
import { DailyTip } from "@/games/lol/components/daily-tip";
import { MyGames } from "@/games/lol/components/my-games";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { LeaguepediaSources } from "@/games/lol/esport/sources";

export const generateMetadata = () => seoPage("lol", "/lol");

const Loading = ({ h }: { h: string }) => <div className={`${h} animate-pulse rounded-xl bg-muted/60`} />;

export default function LolHome() {
  return (
    <div className="space-y-10">
      <header className="relative isolate space-y-2 pt-4">
        <HeroBackdrop game="/lol" short />
        <h1 className="text-4xl font-semibold tracking-tight">League of Legends</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      {OPEN.riot && <PlayerSearch />}
      {OPEN.riot && (
        <Suspense fallback={<Loading h="h-48" />}>
          <MyGames />
        </Suspense>
      )}
      <Suspense fallback={<Loading h="h-64" />}>
        <MetaBlock />
      </Suspense>
      {/* Key data first, then the tip, the e-sport and the videos (UI/UX review, 13/12). */}
      <Suspense fallback={null}>
        <DailyTip />
      </Suspense>
      <Suspense fallback={<Loading h="h-72" />}>
        <EsportBlock />
      </Suspense>
      <Suspense fallback={<Loading h="h-48" />}>
        <VideosBlock />
      </Suspense>
      <Suspense fallback={null}>
        <Tiles />
      </Suspense>
      <LeaguepediaSources />
    </div>
  );
}
