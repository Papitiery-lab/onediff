import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { PageBand } from "@/components/common/page-band";
import { Segmented } from "@/components/common/segmented";
import { pageTitle } from "@/i18n/page-title";
import { tipView } from "@/games/aoe4/tips";
import { tipLabels } from "@/games/aoe4/tips/labels";
import { LEVELS, PATHS, pathTips, type Level } from "@/games/aoe4/tips/paths";
import { PathSteps } from "@/games/aoe4/components/path-steps";

export const generateMetadata = pageTitle("paths", { path: "/aoe4/parcours" });

/** The level tabs and the steps of the chosen level (read from the address). */
async function Path({ searchParams }: { searchParams: Promise<{ niveau?: string }> }) {
  const [{ niveau }, lang, t] = await Promise.all([searchParams, getLocale(), getTranslations("Aoe4Paths")]);
  const level: Level = (LEVELS as readonly string[]).includes(niveau ?? "") ? (niveau as Level) : "debutant";
  const l = lang === "en" ? "en" : "fr";
  const tips = pathTips(level);
  const steps = PATHS[level].map((s) => ({
    key: `${level}/${s.id}`,
    title: t(`${level}_${s.id}_title` as never),
    goal: t(`${level}_${s.id}_goal` as never),
    href: s.href,
    tips: tips[s.id].map((x) => tipView(x, l)),
  }));
  return (
    <>
      <Segmented
        label={t("levels")}
        current={level}
        items={LEVELS.map((lv) => ({ id: lv, href: lv === "debutant" ? "/aoe4/parcours" : `/aoe4/parcours?niveau=${lv}`, label: t(`level_${lv}` as never), title: t(`level_${lv}_ranks` as never) }))}
      />
      <p className="text-sm text-muted-foreground">{t(`level_${level}_ranks` as never)}</p>
      <PathSteps
        key={level}
        steps={steps}
        tipLabels={await tipLabels(l)}
        labels={{ done: t("done"), markDone: t("markDone"), progress: t.raw("progress") as string, train: t("train") }}
      />
    </>
  );
}

/** Paths by level (benchmark 22/12): the tips of the 1DIFF base in an order to learn them, step by step. */
export default function PathsPage({ searchParams }: { searchParams: Promise<{ niveau?: string }> }) {
  const t = useTranslations("Aoe4Paths");
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <PageBand tone="aoe4" title={t("title")} text={t("lead")} />
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Path searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
