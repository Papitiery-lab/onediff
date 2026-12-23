import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { SavoirTopicList } from "@/games/wow/components/savoir-pages";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta", (await getTranslations("WowAdvice"))("pveTitle"));
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("WowAdvice");
  return (
    <div className="space-y-6">
      <ul className="grid gap-3 sm:grid-cols-2">
        {([
          ["/wow/forever/meta/tier-list", "raidTier", "raidTierDesc"],
          ["/wow/forever/meta/raid", "raidRankings", "raidRankingsDesc"],
        ] as const).map(([href, title, desc]) => (
          <li key={href}>
            <Link href={href} className="flex h-full items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-brand">
              <span>
                <span className="block font-semibold">{t(title)}</span>
                <span className="block text-sm text-muted-foreground">{t(desc)}</span>
              </span>
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
        <SavoirTopicList version="forever" topic="raid" title={t("pveTitle")} intro={t("pveIntro")} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
