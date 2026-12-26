import { getLocale, getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { Link, redirect } from "@/i18n/navigation";
import { OPEN } from "@/core/site/features";

export async function generateMetadata() {
  return autoSeo("/wow/forever/meta", (await getTranslations("WowAdvice"))("metaTitle"));
}

/** Meta = the numbers: raid tier list and rankings. Without Warcraft Logs parses the page is gone (the tips are in Learn). */
export default async function Page() {
  if (!OPEN.wowForeverRaidParses) redirect({ href: "/wow/forever/guides", locale: await getLocale() });
  const t = await getTranslations("WowAdvice");
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t("metaTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("metaIntro")}</p>
      </header>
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
    </div>
  );
}
