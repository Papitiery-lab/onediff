import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { ClassMatch, type ClassMatchLabels } from "@/games/dofus/components/class-match";
import { DofusSources } from "@/games/dofus/components/sources";
import classes from "@/games/dofus/data/classes.json";
import { dofusSeo } from "@/games/dofus/seo";
import { CLASSES, DIMS, MODES, QUESTIONS } from "@/games/dofus/tools/class-match";

export async function generateMetadata() {
  const t = await getTranslations("DofusClassMatch");
  return dofusSeo("/dofus/quelle-classe", t("title"), t("seo"));
}

/** "Which class should I play?" (Martin, 28/12): the questionnaire, labels read here so the client part needs no message namespace. */
export default async function ClassMatchPage() {
  const t = await getTranslations("DofusClassMatch");
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const keys = [
    "intro1", "start", "progress", "previous", "reset", "yourClass", "figureCredit", "backup", "backupText", "whyTitle", "riskTitle", "modeNote", "elementsTitle", "elementsKnown", "elementsKoli", "elementsUnknown", "oneElement",
    "tryForge", "tryPoutch", "tryNote", "podium", "others", "unratedTitle", "unratedText", "score", "scoreRow", "opinionsCount", "tagOpinion", "tagEstimate", "compareTitle", "compareText", "pickClasses",
    "weightsTitle", "weightsNote", "weightsReset", "criterion", "retake", "copy", "copied", "shareText", "howTitle", "howText", "limits", "versionLabel", "estimatesLine",
    "kind_koli", "kind_solo", "kind_multi", "cx_1", "cx_2", "cx_3", "element_earth", "element_fire", "element_water", "element_air",
    ...DIMS.flatMap((d) => [`dim_${d}`, `why_${d}`]),
    ...MODES.flatMap((m) => [`mode_${m}`, `modeDesc_${m}`]),
    ...CLASSES.flatMap((c) => [`blurb_${c}`, `risk_${c}`]),
    ...QUESTIONS.flatMap((q) => [`q_${q.id}`, ...q.answers.map((_, i) => `q_${q.id}_${i}`)]),
  ];
  const labels = Object.fromEntries(keys.map((k) => [k, t.raw(k as never) as string])) as ClassMatchLabels;
  const names = Object.fromEntries((classes as { s: string; n: string; e: string }[]).map((c) => [c.s, lang === "en" ? c.e : c.n]));
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <ClassMatch
        labels={labels}
        classNames={names}
        lang={lang}
        header={
          <>
            <PageBand tone="dofus" title={t("title")} />
            <p className="text-muted-foreground">{t("lead")}</p>
          </>
        }
      />
      <DofusSources />
    </section>
  );
}
