import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import type { Lang } from "@/i18n/format";
import { getTft } from "@/games/tft/data/ddragon";
import { TftHeader, TftSources, WikiNote } from "@/games/tft/components/tft-parts";
import { TeamBuilder } from "@/games/tft/components/team-builder";
import { builderData } from "@/games/tft/builder-data";
import { MAX_EMBLEMS, MAX_TEAM, parseEmblems, parseTeam } from "@/games/tft/team";

export async function generateMetadata() {
  return autoSeo("/tft/equipes", (await getTranslations("Tft"))("teamBuilderTitle"));
}

async function Content({ searchParams }: { searchParams: Promise<{ e?: string; em?: string }> }) {
  const { e, em } = await searchParams;
  const [t, lang, messages] = await Promise.all([getTranslations("Tft"), getLocale() as Promise<Lang>, getMessages()]);
  const data = await getTft(lang);
  if (!data) return <EmptyState>{t("unavailable")}</EmptyState>;
  const { champions, traits } = builderData(data);
  if (!data.detailsSource) return <EmptyState>{t("detailsSoon", { set: data.set ?? "" })}</EmptyState>;
  return (
    <>
      <TftHeader title={t("teamBuilder")} data={data} />
      <p className="max-w-prose text-sm text-muted-foreground">{t("teamBuilderHint", { n: MAX_TEAM })}</p>
      <NextIntlClientProvider messages={{ Tft: messages.Tft }}>
        <TeamBuilder champions={champions} traits={traits} initial={parseTeam(e, champions, MAX_TEAM).map((c) => c.id)} initialEmblems={parseEmblems(em, traits, MAX_EMBLEMS)} />
      </NextIntlClientProvider>
      {data.detailsSource === "wiki" && lang !== "en" && <WikiNote />}
      <TftSources wiki={data.detailsSource === "wiki"} />
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/equipes">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <Suspense fallback={<p className="text-4xl font-semibold tracking-tight">{t("teamBuilder")}</p>}>
        <Content searchParams={searchParams as Promise<{ e?: string; em?: string }>} />
      </Suspense>
    </section>
  );
}
