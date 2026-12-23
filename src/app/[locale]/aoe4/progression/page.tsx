import { pageTitle } from "@/i18n/page-title";
import { PageBand } from "@/components/common/page-band";
import { OwnProgressTabs } from "@/games/aoe4/components/own-progress-tabs";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { ProgressView, type ProgressSearch } from "@/games/aoe4/components/progress-view";

export const generateMetadata = pageTitle("progress");

export default function ProgressPage({ searchParams }: PageProps<"/[locale]/aoe4/progression">) {
  const t = useTranslations("Aoe4Progress");
  return (
    <section className="space-y-6">
      <PageBand tone="aoe4" title={t("myProgress")} />
      <OwnProgressTabs current="progression" />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("computingYourReview")}</p>}>
        <ProgressView searchParams={searchParams as Promise<ProgressSearch>} />
      </Suspense>
    </section>
  );
}
