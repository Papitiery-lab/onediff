import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { ForeverTierList } from "@/games/wow/components/forever-tier-list";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta/tier-list", (await getTranslations("WowRaid"))("tierTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowRaid");
  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t("tierTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("tierIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/60" />}>
        <ForeverTierList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
