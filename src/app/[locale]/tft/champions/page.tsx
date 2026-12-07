import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { IconGrid, matches, TftHeader, TftSearch, TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("championsTitle") };
}

async function Content({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const traitsOf = (c: { name: string }) => data.details[c.name]?.traits ?? [];
  const list = data.champions.filter((c) => matches(q, c.name, ...traitsOf(c)));
  const costs = [...new Set(list.map((c) => c.cost))];
  return (
    <>
      <TftHeader title={t("champions")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("championsHint")}</p>
      <TftSearch path="/tft/champions" q={q} />
      {list.length === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
      {costs.map((cost) => (
        <section key={cost} className="space-y-2">
          <h2 className="text-xl font-bold tracking-tight">{cost <= 5 ? t("cost", { n: cost }) : t("special")}</h2>
          <IconGrid items={list.filter((c) => c.cost === cost).map((c) => ({ ...c, sub: traitsOf(c) }))} href="/tft/champions" />
        </section>
      ))}
      <TftSources />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/champions">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<h1 className="text-4xl font-semibold tracking-tight">{t("champions")}</h1>}>
        <Content searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </section>
  );
}
