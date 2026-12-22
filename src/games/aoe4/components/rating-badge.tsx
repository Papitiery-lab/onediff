import type { Rating } from "@/games/aoe4/analysis/rating";
import { ratingTone, UNSCORED } from "@/games/aoe4/analysis/rating";
import { cn } from "@/lib/utils";
import { RatingWhy } from "./rating-why";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";

/**
 * Arcade counter of the 1DIFF rating. Its colours follow the theme: bright by night, darkened by day to stay readable (audit 22/12).
 */
const TONE = { good: "var(--score-good)", mid: "var(--score-mid)", low: "var(--score-low)" } as const;
export const toneColor = (v: number) => TONE[ratingTone(v)];

export function RatingBadge({ score, size = "sm", className, short = false }: { score: number; size?: "sm" | "lg"; className?: string; short?: boolean }) {
  const t = useTranslations("Aoe4RatingBadge");
  const lang = useLocale();
  if (short) {
    const label = pick(lang, "Partie trop courte pour être notée", "Game too short to be scored");
    return (
      <span className={cn("inline-block max-w-40 text-center text-xs leading-tight text-muted-foreground", className)} title={label}>
        {label}
      </span>
    );
  }
  const color = toneColor(score);
  const lg = size === "lg";
  // Mockup 05/12: the figure alone, in Geist Mono and in its colour (no box, no pixel label).
  return (
    <span
      className={cn("score inline-block leading-none tabular-nums", lg ? "text-[52px]" : "text-2xl", className)}
      style={{ color }}
      aria-label={`${pick(lang, "Note 1DIFF", "1DIFF score")} ${score} ${pick(lang, "sur", "out of")} 100`}
      title={t("1diffScoreOutOf100")}
    >
      {score}
    </span>
  );
}

/** Ten cells for a value out of 100, coloured like the rating. */
export function AxisCells({ value }: { value: number | null }) {
  const n = value === null ? 0 : Math.round(value / 10);
  const color = value === null ? undefined : toneColor(value);
  return (
    <span aria-hidden="true" className="flex gap-[3px]">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={cn("h-3.5 flex-1", i >= n && "bg-border")} style={i < n ? { background: color } : undefined} />
      ))}
    </span>
  );
}

/** The viewer's rating in big with its six axes, then the other players' ratings. */
export function RatingPanel({ ratings, viewer }: { ratings: Rating[]; viewer: number }) {
  const tx = useTranslations("Aoe4RatingBadge");
  const me = ratings.find((r) => r.profileId === viewer) ?? ratings[0];
  if (!me) return null;
  const others = ratings.filter((r) => r !== me);
  return (
    <div className="flex flex-wrap gap-4">
      <div className="logo-stack mr-3 mb-3 flex flex-[2_1_30rem] flex-wrap items-center gap-6 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col items-center gap-2">
          <RatingBadge score={me.score} size="lg" short={me.short} />
          <span className="text-sm text-muted-foreground">{me.name}</span>
        </div>
        <ul className="flex min-w-64 flex-1 flex-col gap-2.5">
          {me.axes.map((a) => (
            <li
              key={a.key}
              className={cn("grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-3", UNSCORED.has(a.key) && "opacity-60")}
              title={UNSCORED.has(a.key) ? tx("notScored") : undefined}
            >
              <span className="text-sm leading-tight">
                {a.label}
                {UNSCORED.has(a.key) && <span className="block text-[11px] text-muted-foreground">{tx("notScoredShort")}</span>}
              </span>
              <AxisCells value={a.value} />
              <span className="score text-right tabular-nums">{a.value ?? "—"}</span>
            </li>
          ))}
        </ul>
      </div>
      {others.length > 0 && (
        <div className="flex-[1_1_16rem] rounded-xl border border-border bg-card px-4 py-3">
          <p className="pb-1.5 text-sm text-muted-foreground">{tx("theOtherPlayers")}</p>
          <ul>
            {others.map((r) => (
              <li key={r.profileId} className="flex items-center gap-3 border-t border-border py-2">
                <span className="flex-1 truncate">{r.name}</span>
                <RatingWhy axes={r.axes}>
                  <RatingBadge score={r.score} short={r.short} />
                </RatingWhy>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// The "1" of the logo in pixels (7×9 grid), pink shadow under orange, with one eye.
const PIXELS: [string, string][] = [
  ["#ff2f7d", "31 41 22 32 42 13 23 33 43 34 44 35 45 36 46 37 47 18 28 38 48 58 68"],
  ["#ff8f1f", "20 30 11 21 31 02 12 22 32 23 33 24 34 25 35 26 36 07 17 27 37 47 57"],
  ["#2b160c", "23"],
  ["#f7e8c8", "33"],
];

/** The 1DIFF mascot and a one-sentence speech bubble. Shown once, next to « Ce qui a fait la différence ». */
export function Mascot({ says }: { says: string }) {
  return (
    <span className="flex items-end gap-2.5">
      <span className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[13px]">{says}</span>
      <svg width="42" height="54" viewBox="0 0 7 9" shapeRendering="crispEdges" aria-hidden="true" className="block flex-none">
        {PIXELS.flatMap(([fill, cells]) =>
          cells.split(" ").map((c) => <rect key={fill + c} x={+c[0]} y={+c[1]} width="1" height="1" fill={fill} />),
        )}
      </svg>
    </span>
  );
}
