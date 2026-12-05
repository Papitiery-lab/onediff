import { getLocale, getTranslations } from "next-intl/server";
import { Gem, Shield, Skull, Sparkles } from "lucide-react";
import { civLabel, modeLabel } from "@/games/aoe4/aoe4world/labels";
import { loadMetaGames } from "@/games/aoe4/gamification/load";
import { metaBadges } from "@/games/aoe4/gamification/meta";
import { BadgeGrid } from "./badge-grid";

const ICONS = { killer: Skull, slave: Shield, exotic: Gem, out_meta: Sparkles };

/** Metaslave Killer, Metaslave, Exotique and Out Meta, read against the tier list of the player's level. */
export async function MetaBadges({ profileIds }: { profileIds: number[] }) {
  const [t, locale, { games, meta }] = await Promise.all([getTranslations("Aoe4Gamification"), getLocale(), loadMetaGames(profileIds)]);
  const lang = locale === "en" ? "en" : "fr";
  const title = <h2 className="text-lg font-semibold">{t("metaTitle")}</h2>;
  if (meta.size === 0)
    return (
      <section className="space-y-3">
        {title}
        <p className="text-sm text-muted-foreground">{t("metaPending")}</p>
      </section>
    );
  const badges = metaBadges(games, meta).map((b) => {
    const v = { ...b.detail.values };
    if (typeof v.civ === "string") v.civ = civLabel(v.civ, lang);
    if (typeof v.mode === "string") v.mode = modeLabel(v.mode.split("@")[0], lang);
    if (typeof v.pick === "number") v.pick = v.pick.toLocaleString(lang);
    return {
      key: b.key,
      name: t(`meta.${b.key}.name`),
      rule: t(`meta.${b.key}.rule`),
      earned: b.earned,
      progress: b.progress,
      detail: t(`meta.detail.${b.detail.id}`, v),
    };
  });
  return (
    <section className="space-y-3">
      {title}
      <p className="text-sm text-muted-foreground">{t("metaLead")}</p>
      <BadgeGrid badges={badges} icons={ICONS} />
    </section>
  );
}
