import { getTranslations } from "next-intl/server";
import { ExtLink, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata() {
  return { title: (await getTranslations("Wow"))("guidesTitle") };
}

const SITES = [
  { k: "iv", href: "https://www.icy-veins.com/wow/" },
  { k: "wowhead", href: "https://www.wowhead.com/fr" },
  { k: "judge", href: "https://www.judgehype.com/" },
  { k: "mamytwink", href: "https://www.mamytwink.com/" },
  { k: "raiderio", href: "https://raider.io" },
  { k: "wcl", href: "https://www.warcraftlogs.com" },
] as const;

export default async function Page() {
  const t = await getTranslations("Wow");
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("guidesTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("guidesIntro")}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {SITES.map((s) => (
          <ExtLink key={s.k} href={s.href} title={t(`site_${s.k}`)} hint={t(`site_${s.k}_hint`)} />
        ))}
      </div>
      <WowSources />
    </div>
  );
}
