import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ForeverVideos } from "@/games/wow/components/forever-videos";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides", (await getTranslations("Wow"))("foreverSoonPve"));
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("foreverSoonPve")}</h1>
      <p className="text-muted-foreground">{t("foreverGuidesIntro")}</p>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverVideos topics={["dungeons", "raids"]} limit={8} />
      </Suspense>
      <Link href="/wow/forever/personnage" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
    </div>
  );
}
