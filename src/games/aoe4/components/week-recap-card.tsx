import { getTranslations } from "next-intl/server";
import { CopyButton } from "@/components/common/copy-button";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { recapText, type WeekRecap } from "@/games/aoe4/gamification/week-recap";
import { RatingBadge } from "./rating-badge";
import type { Lang } from "@/i18n/format";

const SITE = "https://onediff.app";

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="text-lg font-semibold tabular-nums">{children}</div>
    </div>
  );
}

/** « Bilan de la semaine » card of Ma progression, with its text ready to paste. */
export async function WeekRecapCard({ r, lang }: { r: WeekRecap; lang: Lang }) {
  const t = await getTranslations("Aoe4Progress");
  const civName = (c: string) => civLabel(c, lang);
  const text = recapText(r, lang, civName, `${SITE}${lang === "en" ? "/en" : ""}/aoe4/progression`);
  const diff = r.rating !== null && r.before !== null ? r.rating - r.before : null;
  return (
    <section id="bilan-semaine" className="scroll-mt-24 space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t("recapTitle")}</h2>
        <CopyButton text={text} label={t("recapCopy")} done={t("recapCopied")} className="min-h-11" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Figure label={t("recapGames")}>
          {r.games} <span className="text-sm font-normal text-muted-foreground">({r.wins} {t("recapW")} / {r.losses} {t("recapL")})</span>
        </Figure>
        {r.ratingGain !== null && (
          <Figure label="Elo">
            <span className={r.ratingGain >= 0 ? "text-success" : "text-danger"}>
              {r.ratingGain >= 0 ? "+" : "−"}
              {Math.abs(r.ratingGain)}
            </span>
          </Figure>
        )}
        {r.rating !== null && (
          <Figure label={t("recapRating")}>
            <span className="flex items-baseline gap-2">
              <RatingBadge score={r.rating} className="text-lg" />
              {diff ? <span className={`text-sm ${diff > 0 ? "text-success" : "text-danger"}`}>{diff > 0 ? "+" : "−"}{Math.abs(diff)} {t("recapVsBefore")}</span> : null}
            </span>
          </Figure>
        )}
        {r.goalsTotal > 0 && (
          <Figure label={t("recapGoals")}>
            {r.goalsDone}/{r.goalsTotal}
          </Figure>
        )}
      </div>
      {(r.mvps > 0 || r.best) && (
        <p className="text-sm text-muted-foreground">
          {r.mvps > 0 && <span className="mr-3 font-medium text-foreground">MVP ×{r.mvps}</span>}
          {r.best && t("recapBest", { rating: r.best.rating, civ: civName(r.best.civ), map: r.best.map })}
        </p>
      )}
    </section>
  );
}
