import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@/components/ui/card";
import { RANK_GROUP_LABEL, RANK_GROUP_LABEL_EN, type AgeupKind, type RankGroup } from "@/games/aoe4/analysis/age-benchmark";
import { LOWER_IS_BETTER, RANK_MARKS_META, type Bracket, type RankRow } from "@/games/aoe4/analysis/rank-marks";
import { cn } from "@/lib/utils";

type Lang = "fr" | "en";

const BRACKET_RANK: Record<Bracket, RankGroup> = { "bronze-argent": "silver", or: "gold", platine: "platinum", diamant: "diamond", conquerant: "conqueror" };
const bracketName = (b: Bracket, lang: Lang) =>
  b === "bronze-argent" ? (lang === "en" ? "Bronze–Silver" : "Bronze–Argent") : (lang === "en" ? RANK_GROUP_LABEL_EN : RANK_GROUP_LABEL)[BRACKET_RANK[b]];

/**
 * The viewer against the winners of their rank and of the rank above (08/12 audit, rank-marks.ts).
 * Phone first: one card per measure, the three numbers side by side; the same grid on a wide screen.
 */
export async function RankMarksView({ kind, bracket, next, rows, lang }: { kind: AgeupKind; bracket: Bracket; next: Bracket | null; rows: RankRow[]; lang: Lang }) {
  const t = await getTranslations("GameAnalysis.rankMarks");
  const tm = await getTranslations("GameAnalysis.bench");
  const nf = new Intl.NumberFormat(lang === "en" ? "en-US" : "fr-FR");
  const rank = bracketName(bracket, lang);
  const nextName = next ? bracketName(next, lang) : null;
  const mode = tm(`mode.${kind}`);
  return (
    <section className="space-y-3" aria-labelledby="rang-gagnants">
      <div data-reveal>
        <h3 id="rang-gagnants" className="scroll-mt-32 text-base font-semibold">
          {t("title")}
        </h3>
        <p className="text-sm text-muted-foreground">{nextName ? t("intro", { rank, mode, next: nextName }) : t("introTop", { mode })}</p>
      </div>
      <Card data-reveal size="sm">
        <CardContent>
          <div className="hidden grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] gap-3 border-b border-border pb-2 text-xs text-muted-foreground sm:grid">
            <span />
            <span className="text-right">{t("colMine")}</span>
            <span className="text-right">{t("colHere", { rank })}</span>
            {nextName && <span className="text-right">{t("colNext", { next: nextName })}</span>}
          </div>
          <ul className="divide-y divide-border">
            {rows.map((r) => (
              <li key={r.key} className="grid grid-cols-3 gap-x-3 gap-y-1 py-2.5 text-sm sm:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] sm:items-baseline">
                <span className="col-span-3 font-medium sm:col-span-1">
                  {t(`metric.${r.key}`)}
                  {LOWER_IS_BETTER[r.key] && <span className="ml-1.5 text-xs font-normal text-muted-foreground">({t("lowerBetter")})</span>}
                </span>
                <span className="tabular-nums sm:text-right">
                  <span className="block text-xs text-muted-foreground sm:hidden">{t("colMine")}</span>
                  <span className={cn("font-semibold", r.verdict === "ahead" ? "text-success" : r.verdict === "behind" ? "text-brand-text" : "")}>{nf.format(r.mine)}</span>
                  <span className="block text-xs text-muted-foreground">{t(`verdict.${r.verdict}`)}</span>
                </span>
                <span className="tabular-nums sm:text-right">
                  <span className="block text-xs text-muted-foreground sm:hidden">{t("colHere", { rank })}</span>
                  {nf.format(r.here.med)}
                  <span className="block text-xs text-muted-foreground">{t("range", { p25: nf.format(r.here.p25), p75: nf.format(r.here.p75) })}</span>
                </span>
                {nextName && (
                  <span className="tabular-nums sm:text-right">
                    <span className="block text-xs text-muted-foreground sm:hidden">{t("colNext", { next: nextName })}</span>
                    {r.above ? nf.format(r.above.med) : "–"}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="pt-2 text-xs text-muted-foreground">{t("source", { games: RANK_MARKS_META.games, patch: RANK_MARKS_META.patch })}</p>
        </CardContent>
      </Card>
    </section>
  );
}
