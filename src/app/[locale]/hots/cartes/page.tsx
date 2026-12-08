import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { HotsSources } from "@/games/hots/components/sources";
import { MAPS } from "@/games/hots/maps";

export async function generateMetadata() {
  const [t, locale] = await Promise.all([getTranslations("Hots"), getLocale()]);
  return seoMetadata({ path: "/hots/cartes", locale, title: t("mapsTitle"), description: t("mapsHint") });
}

export default async function Maps() {
  const [t, lang] = await Promise.all([getTranslations("Hots"), getLocale() as Promise<Lang>]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">{t("mapsTitle")}</h1>
        <p className="mt-1 text-muted-foreground">{t("mapsHint")}</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {MAPS.map((m) => (
          <li key={m.id} id={m.id} className="scroll-mt-28 rounded-xl border border-border bg-card p-4">
            <h2 className="text-lg font-bold">{lang === "en" ? m.en : m.fr}</h2>
            <p className="text-xs text-muted-foreground">{lang === "en" ? m.fr : m.en} · {t("lanes", { n: m.lanes })}</p>
            <p className="mt-2 text-sm text-muted-foreground">{lang === "en" ? m.objectiveEn : m.objectiveFr}</p>
          </li>
        ))}
      </ul>
      <HotsSources />
    </div>
  );
}
