import { useLocale, useTranslations } from "next-intl";
import { clock, gameDay, gameHour, type Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";
import type { Axis } from "@/games/aoe4/analysis/rating";
import { RatingWhy } from "./rating-why";

/** Date on one line, Paris time under it, then the length: « sam. 5 déc. », « 21:14 », « ⏱ 26:48 ». */
export function GameWhen({ iso, duration, ongoing = false, className }: { iso: string; duration: number; /** Still being played: says so instead of a length of 0:00. */ ongoing?: boolean; className?: string }) {
  const lang = useLocale() as Lang;
  const t = useTranslations("Aoe4GameMeta");
  return (
    <span className={cn("flex flex-col items-end text-right leading-tight", className)}>
      <time dateTime={iso} className="text-[13px] whitespace-nowrap">
        {gameDay(iso, lang)}
        <span className="block text-xs text-muted-foreground tabular-nums">{gameHour(iso, lang)}</span>
      </time>
      {ongoing ? (
        <span className="mt-0.5 text-xs font-semibold whitespace-nowrap text-info-text">{t("ongoing")}</span>
      ) : (
        <span className="mt-0.5 font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums" title={t("duration")}>
          <span aria-hidden>⏱ </span>
          <span className="sr-only">{t("duration")} </span>
          {clock(duration)}
        </span>
      )}
    </span>
  );
}

/** The 1DIFF rating: a square with a mustard border, the number in mono, no sign. */
export function ScoreBox({ score, axes, className, tip }: { score: number; axes?: Axis[] | null; className?: string; tip?: { align?: "left" | "right"; placement?: "bottom" | "top"; compact?: boolean } }) {
  const t = useTranslations("Aoe4GameMeta");
  // With its axes, the box explains itself on hover or tap (RatingWhy) instead of a bare title.
  const box = (
    <span
      title={axes?.length ? undefined : t("score")}
      aria-label={t("scoreAria", { score })}
      className={cn("grid size-10 shrink-0 place-items-center border-2 border-mustard bg-card font-mono text-base font-bold tabular-nums", className)}
    >
      {score}
    </span>
  );
  return axes?.length ? (
    <RatingWhy axes={axes} {...tip}>
      {box}
    </RatingWhy>
  ) : (
    box
  );
}

/** The Elo change: a rounded pill, always with its arrow and the word Elo. */
export function EloPill({ diff, className }: { diff: number; className?: string }) {
  const t = useTranslations("Aoe4GameMeta");
  const up = diff > 0;
  const down = diff < 0;
  return (
    <span
      title={t("elo")}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold whitespace-nowrap tabular-nums",
        up ? "bg-success/15 text-success" : down ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground",
        className,
      )}
    >
      <span aria-hidden>{up ? "▲" : down ? "▼" : "="}</span>
      {up ? "+" : down ? "−" : ""}
      {Math.abs(diff)} {t("eloUnit")}
    </span>
  );
}

/** Small key above a list of games, so the rating and the Elo change are never mistaken for each other. */
export function GameLegend({ className }: { className?: string }) {
  const t = useTranslations("Aoe4GameMeta");
  return (
    <p className={cn("flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground", className)}>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="grid size-5 place-items-center border-2 border-mustard font-mono text-xs font-bold text-foreground">
          72
        </span>
        {t("legendScore")}
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="rounded-full bg-success/15 px-2 font-mono text-xs font-bold text-success">
          ▲ +16 {t("eloUnit")}
        </span>
        {t("legendElo")}
      </span>
    </p>
  );
}
