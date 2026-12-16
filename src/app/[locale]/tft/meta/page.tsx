import { getTranslations } from "next-intl/server";
import { autoSeo } from "@/core/site/seo";
import { GameDayTip, CreatorOpinions } from "@/core/tips/creator-tips";
import { EmptyState } from "@/components/common/empty-state";
import { hasRiotKey } from "@/games/lol/riot/client";

export async function generateMetadata() {
  return autoSeo("/tft/meta", (await getTranslations("Tft"))("metaTitle"));
}

export default async function Page() {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("metaTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("metaIntro")}</p>
      </header>
      <ul className="grid gap-3 sm:grid-cols-3">
        {(["meta1", "meta2", "meta3"] as const).map((k) => (
          <li key={k} className="rounded-xl border border-border bg-card p-4 text-sm">
            {t(k)}
          </li>
        ))}
      </ul>
      <CreatorOpinions game="tft" tags={["comp","economy","item","augment"]} limit={6} title={t("metaCreatorsTitle")} />
      {!hasRiotKey() && <EmptyState>{t("waitingKey")}</EmptyState>}
    </section>
  );
}
