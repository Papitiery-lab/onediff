import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { matches, TftHeader, TftSearch, TftSources } from "@/games/tft/components/tft-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("augmentsTitle") };
}

async function Content({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [t, lang] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const list = data.augments.filter((x) => matches(q, x.name, x.description));
  return (
    <>
      <TftHeader title={t("augments")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("augmentsHint")}</p>
      <TftSearch path="/tft/augments" q={q} />
      <p className="text-sm text-muted-foreground">{t("count", { n: list.length })}</p>
      <ul className="grid gap-2 md:grid-cols-2">
        {list.map((a) => (
          <li key={a.id} className="flex gap-3 rounded-xl border border-border bg-card p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.icon} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0">
              <p className="font-semibold">{a.name}</p>
              <p className="text-sm text-muted-foreground">{a.description}</p>
            </div>
          </li>
        ))}
      </ul>
      <TftSources />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/augments">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<h1 className="text-4xl font-semibold tracking-tight">{t("augments")}</h1>}>
        <Content searchParams={searchParams as Promise<{ q?: string }>} />
      </Suspense>
    </section>
  );
}
