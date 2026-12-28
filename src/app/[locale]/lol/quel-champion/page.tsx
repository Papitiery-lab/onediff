import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { autoSeo } from "@/core/site/seo";
import { ChampionMatch, type ChampionInfo, type ChampionMatchLabels } from "@/games/lol/components/champion-match";
import { getChampionMarks, getChampions, patchLabel, type Lang } from "@/games/lol/data/ddragon";
import { getTierList } from "@/games/lol/tierlist/data";
import { DIMS, QUESTIONS, type Observed } from "@/games/lol/tools/champion-match";

export async function generateMetadata() {
  return autoSeo("/lol/quel-champion", (await getTranslations("LolChampionMatch"))("title"));
}

/** "Which role and champion should I play?" for LoL: labels are read here so the client part needs no message namespace. */
export default async function ChampionMatchPage() {
  const t = await getTranslations("LolChampionMatch");
  const lang = ((await getLocale()) === "en" ? "en" : "fr") as Lang;
  const [raw, list, tier] = await Promise.all([getChampionMarks(), getChampions(lang), getTierList()]);
  const champions: Record<string, ChampionInfo> = Object.fromEntries(list.map((c) => [c.id, { name: c.name, icon: c.icon }]));
  // Measured win rate and games per champion and role, from the 1DIFF ranked sample (when the tier list has data).
  const observed: Observed = {};
  for (const r of tier?.rows ?? []) (observed[r.championId] ??= {})[r.role] = { games: r.games, winRate: r.winRate };
  const keys = [
    "intro1", "start", "progress", "previous", "reset", "yourRole", "roleChosen", "roleFit", "rolesTitle", "roleHint", "yourChampion", "kind_ad", "kind_ap", "kind_mixed", "whyTitle", "whyNone", "traitsLine",
    "melee", "ranged", "burst", "steady", "mobileYes", "mobileNo", "metaLine", "openChamp", "backup", "backupText", "podium", "others", "score", "scoreRow", "tag_riot", "tag_mesure", "tag_estime",
    "compareTitle", "compareText", "pickChamps", "weightsTitle", "weightsNote", "weightsReset", "criterion", "retake", "copy", "copied", "shareText", "howTitle", "howText", "srcRiot", "srcMeasured", "srcNoMeasure", "srcEstimate", "limits",
    "role_TOP", "role_JUNGLE", "role_MIDDLE", "role_BOTTOM", "role_UTILITY", "diff_1", "diff_2", "diff_3", "diff_4", "diff_5",
    ...DIMS.map((d) => `dim_${d}`), ...DIMS.filter((d) => d !== "meta").map((d) => `why_${d}`),
    ...QUESTIONS.flatMap((q) => [`q_${q.id}`, ...q.answers.map((_, i) => `q_${q.id}_${i}`)]),
  ];
  const labels = Object.fromEntries(keys.map((k) => [k, t.raw(k as never) as string])) as ChampionMatchLabels;
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <ChampionMatch
        labels={labels}
        lang={lang}
        raw={raw}
        champions={champions}
        observed={observed}
        patch={tier ? patchLabel(tier.patch) : undefined}
        header={
          <>
            <PageBand tone="lol" title={t("title")} />
            <p className="text-muted-foreground">{t("lead")}</p>
          </>
        }
      />
    </section>
  );
}
