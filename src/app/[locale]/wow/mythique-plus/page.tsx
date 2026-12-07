import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { getAffixes } from "@/games/wow/raiderio";
import { DEFAULT_GOAL } from "@/games/wow/model";
import { CharacterSearch, ExtLink, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("mythicTitle") };
}

async function Affixes() {
  const t = await getTranslations("Wow");
  const data = await getAffixes("eu", t("apiLocale"));
  if (!data || data.affixes.length === 0) return <p className="text-sm text-muted-foreground">{t("affixesDown")}</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {data.affixes.map((a) => (
        <li key={a.id} className="rounded-xl border border-border bg-card p-4">
          <p className="font-semibold">{a.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
        </li>
      ))}
    </ul>
  );
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("mythicTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("mythicIntro", { goal: DEFAULT_GOAL })}</p>
      </header>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("affixesTitle")}</h2>
        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted/60" />}>
          <Affixes />
        </Suspense>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("checkScore")}</h2>
        <CharacterSearch />
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t("howTitle")}</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {(["how1", "how2", "how3"] as const).map((k) => (
            <li key={k} className="rounded-xl border border-border bg-card p-4 text-sm">
              {t(k)}
            </li>
          ))}
        </ul>
      </section>
      <ExtLink href="https://raider.io/mythic-plus-rankings" title={t("linkRankings")} hint={t("linkRankingsHint")} />
      <WowSources />
    </div>
  );
}
