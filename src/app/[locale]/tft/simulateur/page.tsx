import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { TftHeader, TftSources } from "@/games/tft/components/tft-parts";
import { Simulator } from "@/games/tft/components/simulator";
import { builderData } from "@/games/tft/builder-data";

export async function generateMetadata() {
  return autoSeo("/tft/simulateur", (await getTranslations("Tft"))("simulatorTitle"));
}

type Search = { a?: string; b?: string };

async function Content({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [t, lang, messages] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>, getMessages()]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  if (!data.detailsSource) return <EmptyState>{t("detailsSoon", { set: data.set ?? "" })}</EmptyState>;
  const { champions, traits, items } = builderData(data);
  return (
    <>
      <TftHeader title={t("simulator")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("simulatorHint")}</p>
      <NextIntlClientProvider messages={{ Tft: messages.Tft }}>
        <Simulator champions={champions} traits={traits} items={items} initialA={sp.a ?? ""} initialB={sp.b ?? ""} />
      </NextIntlClientProvider>
      <TftSources wiki={data.detailsSource === "wiki"} />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/simulateur">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<p className="text-4xl font-semibold tracking-tight">{t("simulator")}</p>}>
        <Content searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
