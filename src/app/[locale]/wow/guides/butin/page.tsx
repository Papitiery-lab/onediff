import { DataStamp } from "@/games/wow/components/data-stamp";
import { getSeason } from "@/games/wow/raiderio";
import { SoonPage } from "@/components/common/soon-page";
import { autoSeo } from "@/core/site/seo";
import { OPEN } from "@/core/site/features";
import { Suspense } from "react";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getCurrentExpansion, hasBlizzardKey } from "@/games/wow/blizzard";
import { WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return autoSeo("/wow/guides/butin", (await getTranslations("Wow"))("lootTitle"));
}

async function List() {
  // The key is read when the page is asked for: without this the build, which has no key, froze "key not configured" into the HTML shell.
  await connection();
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  if (!hasBlizzardKey()) return <EmptyState>{t("lootNoKey")}</EmptyState>;
  const [x, season] = await Promise.all([getCurrentExpansion(lang === "fr" ? "fr_FR" : "en_GB"), getSeason()]);
  if (!x) return <EmptyState>{t("lootDown")}</EmptyState>;
  const groups = [
    { title: t("raidsTitle"), list: x.raids },
    { title: t("dungeonsTitle"), list: x.dungeons },
  ];
  return (
    <div className="space-y-8">
      <DataStamp season={season ? `${x.name} · ${season.name}` : x.name} at={x.at} className="text-sm" />
      {groups.map((g) => (
        <section key={g.title} className="space-y-3">
          <h2 className="text-lg font-semibold">{g.title}</h2>
          {g.list.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("lootNone")}</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.list.map((i) => (
                <li key={i.id}>
                  <Link href={`/wow/guides/butin/${i.id}`} className="block rounded-xl border border-border bg-card p-4 font-medium transition-colors hover:border-brand/60">
                    {i.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

export default async function Page() {
  if (!OPEN.blizzard) return <SoonPage page="wowLoot" home="/wow/guides" homeLabel="WoW" />;
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("lootTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("lootIntro")}</p>
      </header>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
      <WowSources />
    </div>
  );
}
