import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { pageTitle } from "@/i18n/page-title";
import { getCivStats } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CivMatch, type CivBlurb, type CivMatchLabels } from "@/games/aoe4/components/civ-match";
import { civGuide } from "@/games/aoe4/data/civ-guide";
import { civCodeFromSlug } from "@/games/aoe4/aoe4guides/civs";
import { CIV_STYLES, MODES, QUESTIONS, TRAITS, type CivNumbers } from "@/games/aoe4/tools/civ-match";

export const generateMetadata = pageTitle("civMatch", { path: "/aoe4/outils/quelle-civ" });

/** Win and pick rates and game length per civ in each ranked mode, from aoe4world (cached for hours). */
async function modeStats(): Promise<Record<string, Record<string, CivNumbers>>> {
  const lists = await Promise.all(MODES.map((m) => getCivStats(m).then((s) => s.data).catch(() => [])));
  return Object.fromEntries(
    MODES.map((m, i) => [m, Object.fromEntries(lists[i].map((c) => [c.civilization, { winRate: c.win_rate, pickRate: c.pick_rate ?? 0, durationMedian: c.duration_median }]))]),
  );
}

async function Quiz() {
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4CivMatch");
  const keys = [
    "reset", "resultTitle", "missing", "numbers", "open", "others", "how", "progress", "previous", "setup", "plan", "podium", "build", "retake", "copy", "copied", "shareText",
    ...TRAITS.map((x) => `trait_${x}`),
    ...[...QUESTIONS.map((q) => [q.id, q.answers.length] as const), ["complexity", 3] as const, ["level", 3] as const, ["mode", 3] as const, ["popularity", 3] as const].flatMap(
      ([id, n]) => [`q_${id}`, ...Array.from({ length: n }, (_, i) => `q_${id}_${i}`)],
    ),
  ];
  const labels = Object.fromEntries(keys.map((k) => [k, t.raw(k as never) as string])) as CivMatchLabels;
  const civNames = Object.fromEntries(Object.keys(CIV_STYLES).map((c) => [c, civLabel(c, lang)]));
  const firstSentence = (x?: string) => x?.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? x;
  const blurbs = Object.fromEntries(
    Object.keys(CIV_STYLES).map((c): [string, CivBlurb] => {
      const g = civGuide(c, lang);
      return [c, { code: civCodeFromSlug(c) ?? "", setup: g?.bonuses?.[0], plan: firstSentence(g?.description) }];
    }),
  );
  return <CivMatch labels={labels} civNames={civNames} blurbs={blurbs} stats={await modeStats()} lang={lang} />;
}

/** "Which civ is for me?" (benchmark 22/12): a two-minute questionnaire, the result in the browser. */
export default function CivMatchPage() {
  const t = useTranslations("Aoe4CivMatch");
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Quiz />
      </Suspense>
    </section>
  );
}
