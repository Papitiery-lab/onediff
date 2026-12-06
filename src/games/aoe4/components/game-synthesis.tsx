import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Finding } from "@/games/aoe4/analysis/aoe4";
import type { AgeTrack, KeyFigure } from "@/games/aoe4/analysis/synthesis";
import { num, type Lang } from "@/i18n/format";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
// Your side in orange, the other in blue (mockup 05/12); teal and coral say good or bad.
const SIDE = { mine: "bg-brand", theirs: "bg-info" } as const;
const SIDE_TEXT = { mine: "text-brand-text", theirs: "text-info" } as const;
const TONE = { good: "text-teal", even: "text-muted-foreground", bad: "text-danger" } as const;

/** Both sides' age-ups on two tracks over the length of the game. */
export async function AgeTracks({ tracks, duration, solo }: { tracks: AgeTrack[]; duration: number; solo: boolean }) {
  const t = await getTranslations("GameAnalysis.synthesis");
  const end = Math.max(duration, 60);
  return (
    <div className="space-y-2" role="img" aria-label={t("tracksLabel")}>
      {tracks.map((tr) => (
        <div key={tr.side} className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3">
          <span className={cn("truncate text-xs font-medium", SIDE_TEXT[tr.side])}>{t(`side.${tr.side}`, { solo: String(solo) })}</span>
          <div className="relative h-7">
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-muted" />
            {tr.ages.map((a) => (
              <span
                key={a.age}
                // Near the end of the track, the time goes on the left so it is not cut.
                className={cn("absolute top-1/2 flex -translate-y-1/2 items-center gap-1", a.at / end > 0.8 ? "-translate-x-full flex-row-reverse" : "-translate-x-3")}
                style={{ left: `${Math.min(100, Math.max(0, (100 * a.at) / end))}%` }}
              >
                <span className={cn("grid h-6 min-w-6 place-items-center rounded-md px-1 text-[11px] font-semibold text-white", SIDE[tr.side])}>{a.age}</span>
                <span className="text-[11px] tabular-nums text-muted-foreground">{clock(a.at)}</span>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Three figures, your side against the other, each with a one-line conclusion. */
export async function KeyFigures({ figures, lang, solo }: { figures: KeyFigure[]; lang: Lang; solo: boolean }) {
  if (!figures.length) return null;
  const t = await getTranslations("GameAnalysis.synthesis");
  const n = (v: number) => num(v, lang);
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {figures.map((f) => {
        const max = Math.max(f.mine, f.theirs, 1);
        return (
          <li key={f.id} className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">{t(`figure.${f.id}`, { unit: f.unit })}</p>
            {(["mine", "theirs"] as const).map((side) => (
              <div key={side} className="mt-2 grid grid-cols-[3.5rem_minmax(0,1fr)_4.5rem] items-center gap-2">
                <span className={cn("text-xs", SIDE_TEXT[side])}>{t(`short.${side}`, { solo: String(solo) })}</span>
                <span className="h-2 overflow-hidden rounded-full bg-muted">
                  <span className={cn("block h-full rounded-full", SIDE[side])} style={{ width: `${(100 * f[side]) / max}%` }} />
                </span>
                <span className="text-right text-sm font-semibold tabular-nums">{n(f[side])}</span>
              </div>
            ))}
            <p className={cn("mt-2 text-xs font-medium", TONE[f.tone])}>{t(`conclusion.${f.id}.${f.tone}`, { gap: f.gap, solo: String(solo) })}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** One thing that worked, one to work on, with a way to practise it. */
/** The first sentence of a finding, when it is short: the synthesis keeps one line, the tabs keep the rest. */
const firstSentence = (s: string) => {
  const one = s.split(/(?<=\.)\s/)[0];
  return one.length <= 90 ? one : null;
};

export async function Takeaways({ worked, improve, practiseHref }: { worked: Finding | undefined; improve: Finding | undefined; practiseHref: string }) {
  const t = await getTranslations("GameAnalysis.synthesis");
  return (
    <div className="grid items-start gap-3 md:grid-cols-2">
      <div className="rounded-xl border border-border border-l-4 border-l-teal bg-card p-4">
        <p className="text-xs font-medium text-teal">{t("worked")}</p>
        <p className="mt-1 text-sm font-semibold">{worked?.title ?? t("workedNone")}</p>
        {worked && firstSentence(worked.detail) && <p className="mt-1 text-sm text-muted-foreground">{firstSentence(worked.detail)}</p>}
      </div>
      <div className="rounded-xl border border-border border-l-4 border-l-brand bg-card p-4">
        <p className="text-xs font-medium text-brand-text">{t("improve")}</p>
        <p className="mt-1 text-sm font-semibold">{improve?.title ?? t("improveNone")}</p>
        {improve && firstSentence(improve.detail) && <p className="mt-1 text-sm text-muted-foreground">{firstSentence(improve.detail)}</p>}
        <Link href={practiseHref} className="mt-2 inline-block text-sm font-medium text-brand-text underline-offset-4 hover:underline">
          {t("practise")}
        </Link>
      </div>
    </div>
  );
}

/**
 * One fold of the detailed analysis (Martin, 06/12: several blocks to open rather than one
 * "advanced stats" switch). Opened when the URL asks for it (?vue=…).
 */
export function Block({ id, title, hint, open, children }: { id: string; title: string; hint: string; open: boolean; children: React.ReactNode }) {
  return (
    <details id={`bloc-${id}`} open={open} className="group scroll-mt-28 rounded-xl border border-border bg-card/40">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-semibold">{title}</span>
          <span className="block text-sm text-muted-foreground">{hint}</span>
        </span>
        <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-8 border-t border-border p-4">{children}</div>
    </details>
  );
}
