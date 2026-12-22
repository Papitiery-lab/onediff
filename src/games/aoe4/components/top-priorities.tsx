import { Link } from "@/i18n/navigation";
import { Target } from "lucide-react";
import { basicsHref, THEME_LABEL, themeForWeakPoint } from "@/games/aoe4/tips/tags";
import type { Priority } from "@/games/aoe4/analysis/priorities";
import { NextGoalButton, NextGoalCheck, type NextGoalLabels } from "@/games/aoe4/components/next-goal";

/** The Top 3 of a game, right under the verdict: what to work on, by estimated impact. */
/** One teammate and the role they held (team.ts), already worded in the page's language. */
export type TeamChip = { name: string; role: string; me: boolean; /** The game from this player's point of view (Martin, 14/12: the chips looked clickable). */ href?: string };

/**
 * What the key figures show when the Top 3 found nothing (UI/UX review, 13/12): the block never says
 * "nothing to fix" while the cards under it are red.
 */
export type FigureWatch = { intro: string; items: string[] };

/** The first sentence of a pro tip, cut short: the link opens the whole tip. */
function shortTip(text: string, max = 140) {
  const first = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return first.length <= max ? first : `${first.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** A calibrated point keeps its id from game to game; a "one by one" warning is known by its title, figures left out. */
const goalKey = (p: TopItem) => (p.extra ? `eco:${p.title.replace(/[\d\s\u202f.,:%]+/g, " ").trim()}` : p.id);

export type PriorityTip = { text: string; link: string; who: string };

/** A Top 3 point: a calibrated priority, or (`extra`) a warning of the "Resources one by one" reading. */
export type TopItem = Omit<Priority, "id" | "metric" | "fix"> & { id: string; fix?: string; metric?: Priority["metric"]; extra?: boolean };

export function TopPriorities({ top, strengths, href, lang, title, sub, more, none, team, watch, tips, goal }: { top: TopItem[]; strengths: string[]; href: (v: string) => string; lang: "fr" | "en"; title: string; sub: string; more: string; none: string; team?: TeamChip[]; watch?: FigureWatch; tips?: Record<string, PriorityTip>; /** "One thing for the next game" (18/12): the viewer's game and the texts. */ goal?: { profileId: number; gameId: number; labels: NextGoalLabels } }) {
  // Without a personal priority, the team's warnings come first, then the "one by one" resource warnings, 3 points in all.
  const watchShown = top.every((p) => p.extra) && !!watch && watch.items.length > 0;
  const offset = watchShown ? watch!.items.length : 0;
  const shown = top.slice(0, Math.max(0, 3 - offset));
  return (
    <section data-reveal aria-labelledby="top3" className="shadow-stack rounded-2xl border border-brand bg-card p-3 sm:p-4">
      <h2 id="top3" className="flex items-center gap-2 text-lg font-bold">
        <Target className="size-5 text-brand-text" aria-hidden /> {title}
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{sub}</p>
      {goal && <NextGoalCheck profileId={goal.profileId} gameId={goal.gameId} topIds={top.map(goalKey)} labels={goal.labels} />}
      {team && team.length > 1 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-muted-foreground">{lang === "en" ? "Roles in your team:" : "Rôles dans ton équipe :"}</span>
          {team.map((m) => {
            const cls = `max-w-full truncate rounded-full border px-2 py-0.5 ${m.me ? "border-brand text-foreground" : "border-border text-muted-foreground"}`;
            const body = (
              <>
                {m.me ? (lang === "en" ? "You" : "Toi") : m.name} · <span className="font-medium text-foreground">{m.role}</span>
              </>
            );
            return m.href && !m.me ? (
              <Link key={m.name} href={m.href} className={`${cls} transition-colors hover:border-foreground`} title={lang === "en" ? `The game from ${m.name}'s side` : `La partie du point de vue de ${m.name}`}>
                {body}
              </Link>
            ) : (
              <span key={m.name} className={cls}>
                {body}
              </span>
            );
          })}
        </div>
      )}
      {watchShown && watch && (
        <div className="mt-2 text-sm">
          <p className="font-medium">{watch.intro}</p>
          <ol className="mt-1.5 space-y-1.5">
            {watch.items.map((w, i) => (
              <li key={w} className="grid grid-cols-[2.25rem_1fr] items-start gap-3">
                <span className="grid size-8 place-items-center rounded-lg bg-brand text-base font-extrabold text-[#2B160C]">{i + 1}</span>
                <span className="pt-1">{w}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
      {top.length === 0 && !(watch && watch.items.length > 0) ? (
        <p className="mt-2 text-sm font-medium text-teal-text">{none}</p>
      ) : shown.length > 0 && (
        <ol className="mt-2 divide-y divide-border">
          {shown.map((p, i) => (
            <li key={p.id} className="grid grid-cols-[2.25rem_1fr] gap-3 py-2.5 sm:grid-cols-[2.5rem_1fr_13rem] sm:items-center">
              <span className="grid size-9 place-items-center rounded-lg bg-brand text-lg font-extrabold text-[#2B160C] sm:size-10">{i + 1 + offset}</span>
              <div className="min-w-0">
                <h3 className="font-semibold leading-snug">{p.title}</h3>
                <p className="mt-0.5 text-sm text-muted-foreground">{p.why}</p>
                {p.fix && <p className="mt-1 text-sm font-medium text-teal-text">{p.fix}</p>}
                {tips?.[p.id] && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{lang === "en" ? "Pros say: " : "Les pros : "}</span>
                    {shortTip(tips[p.id].text)}{" "}
                    <a href={tips[p.id].link} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-text underline-offset-4 hover:underline">
                      {tips[p.id].who}
                    </a>
                  </p>
                )}
                <p className="mt-0.5 flex flex-wrap gap-x-4 text-xs font-medium">
                  <Link href={`${href(p.view)}#bloc-${p.view === "builds" ? "builds" : p.view}`} className="text-brand-text underline-offset-4 hover:underline">
                    {more}
                  </Link>
                  {themeForWeakPoint(p.id) && (
                    <Link href={basicsHref(themeForWeakPoint(p.id)!)} className="text-brand-text underline-offset-4 hover:underline">
                      {lang === "en" ? "Tips: " : "Conseils : "}
                      {THEME_LABEL[themeForWeakPoint(p.id)!][lang].toLowerCase()}
                    </Link>
                  )}
                  {goal && <NextGoalButton goal={{ id: goalKey(p), title: p.title, fix: p.fix, gameId: goal.gameId, profileId: goal.profileId }} labels={goal.labels} />}
                </p>
              </div>
              {p.metric && <div className="col-start-2 sm:col-start-3">
                <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                  <span>{p.metric.label}</span>
                  <span className="font-semibold tabular-nums text-foreground">{p.metric.value}</span>
                </div>
                <div className="my-1.5 h-2 overflow-hidden rounded-full bg-muted" role="presentation">
                  <div className="h-full rounded-full bg-pink" style={{ width: `${Math.max(6, Math.round(p.metric.ratio * 100))}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">{p.metric.ref}</p>
              </div>}
            </li>
          ))}
        </ol>
      )}
      {strengths.length > 0 && (
        <div className="mt-2 border-t border-border pt-2 text-sm">
          <p className="font-semibold text-teal-text">{strengths.length > 1 ? (lang === "en" ? "Your strengths" : "Tes points forts") : lang === "en" ? "Your strength" : "Ton point fort"}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {strengths.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
