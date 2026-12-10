import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { FavoriteList } from "@/games/wow/components/favorites";
import { ForeverHistory } from "@/games/wow/components/forever-input";
import { ForeverVideos } from "@/games/wow/components/forever-videos";
import { CharacterSearch, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("foreverHomeTitle") };
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <HeroBackdrop />
      <header className="space-y-2 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t("foreverHomeTitle")}</h1>
        <p className="mx-auto max-w-2xl text-muted-foreground">{t("foreverHomeIntro")}</p>
      </header>
      <CharacterSearch forever />
      <FavoriteList only="/wow/forever/" />
      <ForeverHistory title={t("foreverRecent")} empty={t("foreverHistoryEmpty")} />
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-semibold">{t("foreverVideosTitle")}</h2>
          <Link href="/wow/forever/guides" className="text-sm font-medium text-brand-text hover:underline">{t("foreverVideosAll")}</Link>
        </div>
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/60" />}>
          <ForeverVideos topics={["dungeons", "raids", "pvp"]} limit={4} />
        </Suspense>
      </section>
      <p className="text-sm text-muted-foreground">{t("foreverWarn")}</p>
      <WowSources />
    </div>
  );
}
