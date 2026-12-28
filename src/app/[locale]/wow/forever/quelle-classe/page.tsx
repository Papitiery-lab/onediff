import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { autoSeo } from "@/core/site/seo";
import { SpecMatch, type SpecMatchLabels } from "@/games/wow/components/spec-match";
import { DIMS, QUESTIONS } from "@/games/wow/tools/spec-match";

export async function generateMetadata() {
  return autoSeo("/wow/forever/quelle-classe", (await getTranslations("WowForeverSpecMatch"))("title"));
}

/** "Which class and spec should I play?" for WoW Retail: labels are read here so the client part needs no message namespace. */
export default async function ForeverSpecMatchPage() {
  const t = await getTranslations("WowForeverSpecMatch");
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const keys = [
    "intro1", "start", "progress", "previous", "reset", "yourSpec", "backup", "backupText", "whyTitle", "listsTitle", "noList", "noPvpTank", "openSpec", "raidNote", "podium", "others", "score", "scoreRow",
    "tagOpinion", "tagEstimate", "compareTitle", "compareText", "pickSpecs", "weightsTitle", "weightsNote", "weightsReset", "criterion", "retake", "copy", "copied", "shareText", "howTitle", "howText", "limits",
    "versionLabel", "kind_pve", "kind_pvp", "cx_1", "cx_2", "cx_3", "estimatesLine", "role_tank", "role_heal", "role_dps",
    ...DIMS.flatMap((d) => [`dim_${d}`, `why_${d}`]),
    ...QUESTIONS.flatMap((q) => [`q_${q.id}`, ...q.answers.map((_, i) => `q_${q.id}_${i}`)]),
  ];
  const labels = Object.fromEntries(keys.map((k) => [k, t.raw(k as never) as string])) as SpecMatchLabels;
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <SpecMatch
        labels={labels}
        lang={lang}
        game="forever"
        openHref="/wow/forever/guides"
        header={
          <>
            <PageBand tone="wow" title={t("title")} />
            <p className="text-muted-foreground">{t("lead")}</p>
          </>
        }
      />
    </section>
  );
}
