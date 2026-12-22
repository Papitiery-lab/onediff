import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { PlanView, PlayerView } from "@/games/aoe4/tools/plan-view";
import { CHANCE_AHEAD, CHANCE_BEHIND } from "@/games/aoe4/tools/plan-chance";
import { cn } from "@/lib/utils";

// Game plan card, shared by the composition tool, the live game page and the player profile.
// Plain component (no hooks): the texts come ready from planView().

const ROLE_TONE: Record<string, string> = {
  rush: "bg-danger/15 text-danger",
  pressure: "bg-brand/15 text-brand-text",
  fastCastle: "bg-mustard/15 text-mustard-text",
  boom: "bg-teal/15 text-teal-text",
};

function Flag({ src, className }: { src: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={36} height={24} className={cn("h-6 w-9 shrink-0 rounded object-cover", className)} />;
}

function Units({ units, duty }: { units: PlayerView["armies"][number]["units"]; duty: string }) {
  return (
    <ul className="space-y-1">
      {units.map((u) => (
        <li key={u.key} className="flex items-center gap-2 rounded-md border border-border bg-background/40 py-0.5 pr-2 pl-0.5 text-xs">
          {u.icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.icon} alt="" width={28} height={28} className="size-7 shrink-0 rounded" />
          ) : (
            <span className="size-7 shrink-0" />
          )}
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-1.5 font-medium">
              {u.name}
              {u.duty && <span className="rounded bg-info/15 px-1.5 text-xs font-medium text-info-text">{duty}</span>}
            </span>
            {u.why && <span className="block text-muted-foreground">{u.why}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function PlayerCard({ p, armyLabel, duty, me, enemy }: { p: PlayerView; armyLabel: string; duty: string; me?: boolean; enemy?: boolean }) {
  return (
    <li
      className={cn(
        "space-y-3 rounded-xl border bg-card/60 p-4",
        me ? "border-info shadow-[0_0_0_1px_var(--info)]" : "border-border",
        enemy && "border-t-4 border-t-info/60",
      )}
    >
      <div className="flex items-center gap-3">
        <Flag src={p.flag} className="h-8 w-12" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{p.name}</p>
          <p className="flex flex-wrap gap-1.5 pt-1 text-xs">
            <span className={cn("rounded-md px-2 py-0.5 font-medium", ROLE_TONE[p.role])}>{p.roleText}</span>
            {p.position && <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">{p.position}</span>}
          </p>
        </div>
      </div>
      {!enemy && <p className="text-sm">{p.tip}</p>}
      {p.usual && (
        <p className="text-xs text-muted-foreground">
          {p.usual} {p.usualWhy}
        </p>
      )}
      <dl className="space-y-1 text-sm">
        {p.timings.map((tm) => (
          <div key={tm.label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{tm.label}</dt>
            <dd className="font-mono tabular-nums">{tm.range}</dd>
          </div>
        ))}
      </dl>
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">{armyLabel}</p>
        {p.armies.map((a) => (
          <div key={a.label} className="space-y-1">
            <p className="text-xs text-muted-foreground">{a.label}</p>
            <Units units={a.units} duty={duty} />
          </div>
        ))}
      </div>
    </li>
  );
}

function Notes({ title, lines, tone, children }: { title: string; lines: string[]; tone: string; children?: React.ReactNode }) {
  if (!lines.length && !children) return null;
  return (
    <div className={cn("space-y-2 rounded-xl border border-l-4 border-border bg-card/60 p-4", tone)}>
      <h3 className="font-semibold">{title}</h3>
      {children}
      <ul className="space-y-1.5 text-sm">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * One enemy (Martin, 14/12: "contre eux, par civilisation"): what they do (plan, when, first units) and,
 * under it, our answers to them only.
 */
function EnemyCard({ p, title, lines, answer }: { p: PlayerView; title: string; lines: string[]; answer: string }) {
  const first = p.timings[0];
  const units = p.armies[0]?.units.slice(0, 3) ?? [];
  return (
    <li className="space-y-2 rounded-xl border border-t-4 border-border border-t-danger/70 bg-card/60 p-3">
      <p className="flex items-center gap-2">
        <Flag src={p.flag} className="h-5 w-7" />
        <span className="font-semibold">{title}</span>
      </p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", ROLE_TONE[p.role])}>{p.roleText}</span>
        {first && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {first.label} {first.range}
          </span>
        )}
        {units.length > 0 && (
          <span className="flex items-center gap-1">
            {units.map((u) =>
              u.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={u.key} src={u.icon} alt={u.name} title={u.name} width={24} height={24} className="size-6 rounded" />
              ) : (
                <span key={u.key} className="text-xs">{u.name}</span>
              ),
            )}
          </span>
        )}
      </p>
      {lines.length > 0 && (
        <div className="space-y-1 border-t border-border pt-2">
          <p className="text-xs font-medium text-info-text">{answer}</p>
          <ul className="space-y-1 text-sm">
            {lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

/** A player of our team: civ, plan, position. */
function PlayerHead({ p, me }: { p: PlayerView; me?: boolean }) {
  return (
    <li className={cn("flex items-center gap-3 rounded-xl border bg-card/60 p-3", me ? "border-info shadow-[0_0_0_1px_var(--info)]" : "border-border")}>
      <Flag src={p.flag} className="h-8 w-12" />
      <div className="min-w-0">
        <p className="truncate font-semibold">{p.name}</p>
        <p className="flex flex-wrap gap-1.5 pt-1 text-xs">
          <span className={cn("rounded-md px-2 py-0.5 font-medium", ROLE_TONE[p.role])}>{p.roleText}</span>
          {p.position && <span className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">{p.position}</span>}
        </p>
        {p.usual && (
          <p className="pt-1 text-xs text-muted-foreground">
            {p.usual}
            {p.usualWhy && <span className="block">{p.usualWhy}</span>}
          </p>
        )}
      </div>
    </li>
  );
}

/** One age: what each player does, then the army they make together. */
function AgeBlock({ age, players, me, labels }: { age: PlanView["ages"][number]; players: PlayerView[]; me?: number; labels: PlanView["labels"] }) {
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold">{age.label}</h3>
      <ul className={grid(age.cells.length)}>
        {age.cells.map((c, i) => (
          <li key={`${c.civ}-${i}`} className={cn("space-y-2 rounded-xl border bg-card/60 p-4", me === i ? "border-info" : "border-border")}>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Flag src={players[i].flag} className="h-4 w-6" />
              {players[i].name}
            </p>
            <p className="text-sm">{c.text}</p>
            <Units units={c.units} duty={labels.duty} />
          </li>
        ))}
      </ul>
      {age.cells.length > 1 && age.together.length > 0 && (
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <span className="font-semibold">{labels.together}</span>
          {age.together.map((l) => (
            <span key={l} className="text-muted-foreground">
              {l}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

const grid = (n: number) => cn("grid gap-4", n > 1 && "sm:grid-cols-2", n >= 3 && "lg:grid-cols-3", n === 4 && "xl:grid-cols-4");

/**
 * `me`: index of the viewer's player, highlighted. `compact`: no enemy cards, with a link to the full plan
 * (profile and live game).
 */
export function TeamPlanCard({ view, me, compact = false }: { view: PlanView; me?: number; compact?: boolean }) {
  const { labels } = view;
  return (
    <section className="space-y-5">
      <div className={cn("flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card/60 shadow-stack", compact ? "p-4" : "p-5")}>
        <div className="space-y-2">
          <h2 className={cn("font-semibold tracking-tight", compact ? "text-xl" : "text-2xl")}>{labels.plan}</h2>
          <p className="text-sm text-muted-foreground">{view.verdict}</p>
          {/* On the live page and the profile the enemies are right above: no need to list them again. */}
          {!compact && view.enemies.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {labels.theirs}
              {view.enemies.map((e, i) => (
                <Flag key={`${e.civ}-${i}`} src={e.flag} className="h-5 w-7" />
              ))}
            </p>
          )}
        </div>
        <div className="flex items-center gap-5">
          {/* How the chance is computed: on hover only (Martin, 14/12: the text took the room for little). */}
          <p className="text-right" title={labels.chanceHow}>
            <span className={cn("score block font-mono font-bold tabular-nums", compact ? "text-3xl" : "text-4xl", view.chance >= CHANCE_AHEAD ? "text-teal-text" : view.chance <= CHANCE_BEHIND ? "text-danger" : "text-foreground")}>{view.chanceText}</span>
            <span className="text-xs text-muted-foreground">{labels.chance}</span>
          </p>
          {compact && (
            <Link href={view.href} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
              {labels.open}
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </div>

      <ul className={grid(view.players.length)}>
        {view.players.map((p, i) => (
          <PlayerHead key={`${p.civ}-${i}`} p={p} me={me === i} />
        ))}
      </ul>

      {view.enemies.length > 0 ? (
        <div className="space-y-2">
          <h3 className="font-semibold">{labels.threats}</h3>
          <ul className={grid(view.enemies.length)}>
            {view.enemies.map((e, i) => (
              <EnemyCard key={`${e.civ}-${i}`} p={e} title={labels.against?.[i] ?? e.name} lines={view.threatsByEnemy?.[i] ?? []} answer={labels.answer ?? ""} />
            ))}
          </ul>
        </div>
      ) : (
        <Notes title={labels.threats} lines={view.threats} tone="border-l-danger" />
      )}

      {view.ages.map((a) => (
        <AgeBlock key={a.label} age={a} players={view.players} me={me} labels={labels} />
      ))}
      <p className="text-xs text-muted-foreground">{labels.armySource}</p>

      {(view.map || view.actions.length > 0) && (
        <Notes title={view.map ? `${labels.actions} · ${view.map.name}` : labels.actions} lines={view.actions} tone="border-l-info">
          {view.map && (
            <>
              <p className="flex flex-wrap gap-1.5">
                {view.map.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </p>
              {!compact && <p className="text-sm text-muted-foreground">{view.map.layout}</p>}
            </>
          )}
        </Notes>
      )}
      {view.map && (
        <Link href={view.map.href} className="inline-block text-sm font-medium text-info-text hover:underline">
          {view.map.open} →
        </Link>
      )}

      {!compact && view.enemies.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">{labels.theirs}</h3>
          <ul className={grid(view.enemies.length)}>
            {view.enemies.map((p, i) => (
              <PlayerCard key={`${p.civ}-${i}`} p={p} armyLabel={labels.theirArmy} duty={labels.duty} enemy />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
