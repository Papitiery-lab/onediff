import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta", (await getTranslations("WowAdvice"))("pveTitle"));
}

export default async function Page() {
  const t = await getTranslations("WowAdvice");
  return (
    <div className="space-y-6">
      <Link href="/wow/forever/meta/raid" className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-brand">
        <span>
          <span className="block font-semibold">{t("raidRankings")}</span>
          <span className="block text-sm text-muted-foreground">{t("raidRankingsDesc")}</span>
        </span>
        <span aria-hidden>→</span>
      </Link>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <SavoirTopicList version="forever" topic="raid" title={t("pveTitle")} intro={t("pveIntro")} />
      </Suspense>
    </div>
  );
}
