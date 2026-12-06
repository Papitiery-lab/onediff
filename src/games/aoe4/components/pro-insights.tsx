import { getTranslations } from "next-intl/server";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import type { MatchedInsight } from "@/games/aoe4/analysis/pro-insights";

/**
 * "What the pros say": two or three tips from tournament casts and pro interviews that fit the
 * game (civilizations, map), each with a link to the moment in the video. Shown as opinions, with
 * the tournament and its patch, never as the analysis' verdict.
 */
export async function ProInsights({ tips, lang, focused = false }: { tips: MatchedInsight[]; lang: "fr" | "en"; focused?: boolean }) {
  if (!tips.length) return null;
  const t = await getTranslations("GameAnalysis.proTips");
  const sources = [...new Map(tips.filter((x) => x.source).map((x) => [x.source!.id, x.source!])).values()];
  return (
    <section className="space-y-3">
      <h2 id="pros" data-reveal className="scroll-mt-32 text-lg font-semibold">
        {t("title")}
      </h2>
      <p className="text-sm text-muted-foreground">{focused ? t("introFocused") : t("intro")}</p>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {tips.map((x) => {
          const civs = x.civs.map((c) => civLabel(c, lang)).join(", ");
          const vs = x.vs.map((c) => civLabel(c, lang)).join(", ");
          return (
            <li key={x.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
              <p className="text-xs font-medium text-muted-foreground">
                {t(`kind.${x.kind}`)}
                {civs && ` · ${vs ? t("matchup", { civs, vs }) : civs}`}
                {x.map && ` · ${x.map}`}
              </p>
              <p className="text-sm leading-relaxed">{lang === "en" ? x.en : x.fr}</p>
              <a href={x.link} target="_blank" rel="noopener noreferrer" className="mt-auto text-sm font-medium text-brand-text underline-offset-4 hover:underline">
                {t("watch")}
              </a>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">{t("source", { titles: sources.map((s) => s.title).join(" · ") })}</p>
    </section>
  );
}
