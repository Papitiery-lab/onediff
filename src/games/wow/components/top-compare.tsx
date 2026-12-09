import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getBuildProfile, getSeason, getTopBuilds } from "@/games/wow/raiderio";
import { compareToTop } from "@/games/wow/topbuilds";

/** "The best players go for this instead": the slots where this character differs from what most of the best players of their spec do. Silent when the data can't be read. */
export async function TopCompare({ region, realm, name, cls, spec }: { region: string; realm: string; name: string; cls: string; spec: string }) {
  if (!cls || !spec) return null;
  const season = await getSeason();
  if (!season) return null;
  const [t, lang, mine, top] = await Promise.all([getTranslations("Wow"), getLocale(), getBuildProfile(region, realm, name), getTopBuilds(season.slug, cls, spec)]);
  if (!mine || !top) return null;
  const gaps = compareToTop(mine, top.stats[lang === "fr" ? "fr" : "en"]);
  const slot = (s: string) => t(`bslot_${s}` as "bslot_head");
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("topCompareTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("topCompareIntro")}</p>
      </div>
      {gaps.length === 0 ? (
        <p className="text-sm font-medium text-success">{t("topCompareNone")}</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {gaps.map((g) => (
            <li key={`${g.slot}-${g.kind}`}>
              {g.kind === "item"
                ? t("topCompareItem", { slot: slot(g.slot), mine: g.mine ?? "–", best: g.best, share: Math.round(g.share * 100) })
                : t("topCompareEnchant", { slot: slot(g.slot), mine: g.mine ?? t("topNoEnchant"), best: g.best, share: Math.round(g.share * 100) })}
            </li>
          ))}
        </ul>
      )}
      <Link href={`/wow/mythique-plus/builds?${new URLSearchParams({ classe: cls, spec })}`} className="inline-block text-sm font-medium text-brand-text hover:underline">
        {t("topCompareLink")} →
      </Link>
    </section>
  );
}
