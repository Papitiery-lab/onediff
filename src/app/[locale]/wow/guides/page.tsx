import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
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
        <h1 className="text-4xl font-semibold tracking-tight">{t("pveTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("pveIntro")}</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/wow/guides/butin" className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/60">
          <p className="font-semibold">{t("pveLoot")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("pveLootText")}</p>
        </Link>
        {(["pveBuilds"] as const).map((k) => (
          <section key={k} className="rounded-xl border border-dashed border-border bg-card/40 p-4">
            <p className="flex items-center gap-2 font-semibold">
              {t(k)} <span className="rounded-md bg-info/15 px-2 py-0.5 text-xs font-medium text-info-text">{t("soonBadge")}</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t(`${k}Text`)}</p>
          </section>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SITES.map((s) => (
          <ExtLink key={s.k} href={s.href} title={t(`site_${s.k}`)} hint={t(`site_${s.k}_hint`)} />
        ))}
      </div>
      <WowSources />
    </div>
  );
}
