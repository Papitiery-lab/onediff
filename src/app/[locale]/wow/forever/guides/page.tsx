import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ForeverVideos } from "@/games/wow/components/forever-videos";

export async function generateMetadata() {
  return autoSeo("/wow/forever/guides", (await getTranslations("Wow"))("foreverSoonPve"));
}

export default async function Page() {
  const [t, ta] = await Promise.all([getTranslations("Wow"), getTranslations("WowAdvice")]);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">{t("foreverSoonPve")}</h1>
      <p className="text-muted-foreground">{t("foreverGuidesIntro")}</p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {([
          ["/wow/forever/guides/niveau", "levelingTitle", "levelingIntro"],
          ["/wow/forever/guides/boss", "bossTile", "bossTileDesc"],
          ["/wow/forever/guides/donjons", "dungeonTitle", "dungeonIntro"],
          ["/wow/forever/guides/or-metiers", "economyTitle", "economyIntro"],
          ["/wow/forever/hotel-des-ventes", "ahTile", "ahTileDesc"],
        ] as const).map(([href, title, desc]) => (
          <li key={href}>
            <Link href={href} className="block h-full rounded-xl border border-border bg-card p-4 transition hover:border-brand">
              <span className="block font-semibold">{ta(title)}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{ta(desc)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverVideos topics={["dungeons", "raids"]} limit={8} />
      </Suspense>
      <Link href="/wow/forever/personnage" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("foreverGoSheet")}
      </Link>
    </div>
  );
}
