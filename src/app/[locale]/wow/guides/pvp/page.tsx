import { getTranslations } from "next-intl/server";
import { ExtLink, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("pvpTitle") };
}

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="flex items-center gap-3 text-4xl font-semibold tracking-tight">
          {t("pvpTitle")} <span className="rounded-md bg-info/15 px-2 py-1 text-sm font-medium text-info-text">{t("soonBadge")}</span>
        </h1>
        <p className="max-w-prose text-muted-foreground">{t("pvpIntro")}</p>
      </header>
      <p className="max-w-prose text-sm text-muted-foreground">{t("pvpSoon")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <ExtLink href="https://murlok.io/" title={t("linkMurlok")} hint={t("linkMurlokHint")} />
        <ExtLink href="https://www.icy-veins.com/wow/" title={t("site_iv")} hint={t("site_iv_hint")} />
        <ExtLink href="https://www.wowhead.com/fr" title={t("site_wowhead")} hint={t("site_wowhead_hint")} />
        <ExtLink href="https://www.youtube.com/@skillcappedwowpvp" title={t("site_skillcapped")} hint={t("site_skillcapped_hint")} />
      </div>
      <WowSources />
    </div>
  );
}
