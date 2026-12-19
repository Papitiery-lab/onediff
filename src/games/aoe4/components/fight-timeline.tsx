import { fightOutcome } from "@/games/aoe4/analysis/end-strip";
import type { Fight } from "@/games/aoe4/analysis/matchup";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, "0")}`;
const TONE = { won: "bg-success", lost: "bg-danger", even: "bg-muted-foreground" } as const;
const TEXT = { won: "text-success", lost: "text-danger", even: "text-muted-foreground" } as const;

export type FightTimelineLabels = {
  title: string;
  intro: string;
  kind: Record<Fight["kind"], string>;
  outcome: Record<"won" | "lost" | "even", string>;
  losses: (v: number, u: number, b: number) => string;
  you: string;
  them: string;
  note: string;
};

/**
 * The fights of the game on one time line (Martin, 18/12, in place of a fight map: aoe4world's summary has no
 * positions). Each mark is a fight, green when won, red when lost; the list under it gives the losses of both sides.
 */
export function FightTimeline({ fights, duration, ages, labels }: { fights: Fight[]; duration: number; ages: { at: number; label: string }[]; labels: FightTimelineLabels }) {
  if (!fights.length || duration <= 0) return null;
  const pct = (t: number) => `${Math.min(100, Math.max(0, (100 * t) / duration))}%`;
  const loss = (s: Fight["mine"]) => labels.losses(s.villagers, s.units, s.buildings);
  return (
    <section className="space-y-3">
      <h2 id="combats-frise" data-reveal className="scroll-mt-32 text-lg font-semibold">{labels.title}</h2>
      <p className="text-sm text-muted-foreground">{labels.intro}</p>
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="relative h-8" role="img" aria-label={labels.title}>
          <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
          {ages.map((a) => (
            <span key={a.label} className="absolute top-0 h-full border-l border-dashed border-info/60" style={{ left: pct(a.at) }}>
              <span className="absolute -top-0.5 left-1 font-pixel text-[10px] text-info-text">{a.label}</span>
            </span>
          ))}
          {fights.map((f) => {
            const o = fightOutcome(f);
            return (
              <span
                key={f.from}
                title={`${clock(f.from)} · ${labels.kind[f.kind]} · ${labels.outcome[o]}`}
                className={`absolute top-1/2 h-4 min-w-2 -translate-y-1/2 rounded-sm ${TONE[o]}`}
                style={{ left: pct(f.from), width: `max(0.5rem, ${pct(f.to - f.from)})` }}
              />
            );
          })}
        </div>
        <div className="mt-1 flex justify-between text-xs tabular-nums text-muted-foreground">
          <span>0:00</span>
          <span>{clock(duration)}</span>
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{labels.note}</summary>
          <ol className="mt-2 divide-y divide-border">
            {fights.map((f) => {
              const o = fightOutcome(f);
              return (
                <li key={f.from} className="grid grid-cols-[3.5rem_1fr] gap-x-3 py-1.5 sm:grid-cols-[3.5rem_9rem_1fr]">
                  <span className="tabular-nums text-muted-foreground">{clock(f.from)}</span>
                  <span className={`font-medium ${TEXT[o]}`}>
                    {labels.kind[f.kind]} · {labels.outcome[o]}
                  </span>
                  <span className="col-start-2 text-xs text-muted-foreground sm:col-start-3 sm:text-sm">
                    {labels.you} {loss(f.mine)} · {labels.them} {loss(f.theirs)}
                  </span>
                </li>
              );
            })}
          </ol>
        </details>
      </div>
    </section>
  );
}
