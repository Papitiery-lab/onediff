import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { cleanText, getTft } from "@/games/tft/data/ddragon";
import { IconGrid, matches, TftHeader, TftSearch, TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("traitsTitle") };
}

async function Content({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const list = data.traits.filter((x) => matches(q, x.name));
  return (
    <>
      <TftHeader title={t("traits")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("traitsExplain")}</p>
      <TftSearch path="/tft/traits" q={q} />
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("none")}</p>
      ) : Object.keys(data.traitInfo).length > 0 ? (
        <ul className="grid gap-2 md:grid-cols-2">
          {list.map((x) => (
            <li key={x.id} className="flex gap-3 rounded-xl border border-border bg-card p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.icon} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg" />
              <div className="min-w-0">
                <p className="font-semibold">
                  {x.name}
                  {data.traitInfo[x.name]?.tiers.length ? <span className="ml-2 font-mono text-xs text-muted-foreground">{data.traitInfo[x.name].tiers.join(" / ")}</span> : null}
                </p>
                <p className="text-sm text-muted-foreground">{data.traitInfo[x.name] ? cleanText(data.traitInfo[x.name].desc) : ""}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <IconGrid items={list} />
      )}
      <TftSources />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/traits">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<h1 className="text-4xl font-semibold tracking-tight">{t("traits")}</h1>}>
        <Content searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </section>
  );
}
