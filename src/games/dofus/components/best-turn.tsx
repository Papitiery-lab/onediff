"use client";

import { useLocale, useTranslations } from "next-intl";
import { Footprints } from "lucide-react";
import type { Act } from "../poutch/brain";
import { castIn, sideOf, unitAt, unitOf, veiled, walkIn, type Duel } from "../poutch/duel";
import type { Cell } from "../poutch/grid";
import type { SimSpell } from "../poutch/spells";

export type BestStep = { at: Cell; mp: number; spell: SimSpell | null; /** Who it is aimed at. */ on: number | null; self: boolean; damage: number };

/** What each action of a turn does on average, in order, for the damage and the names shown. */
export function stepsOf(all: Duel, acts: Act[]): { steps: BestStep[]; damage: number; ap: number } {
  const side = sideOf(all.playing);
  let d = veiled(all, side);
  const steps: BestStep[] = [];
  let ap = 0;
  for (const x of acts) {
    const u = unitOf(d, x.who);
    if (!u) break;
    if ("walk" in x) {
      const w = walkIn(d, x.who, x.walk);
      if (!w) break;
      steps.push({ at: x.walk, mp: w.mp, spell: null, on: null, self: false, damage: 0 });
      d = w.duel;
      continue;
    }
    const spell = u.spells.find((s) => s.id === x.spell);
    if (!spell) break;
    const on = unitAt(d, x.aim);
    const before = d;
    const { duel, event } = castIn(d, x.who, spell, x.aim, null);
    const theirs = (id: number) => unitOf(before, id)?.side !== side;
    const damage = event.hurt.reduce((n, h) => n + (theirs(h.id) ? h.n : 0), 0) + event.notes.reduce((n, h) => n + (h.kind === "hurt" && theirs(h.id) ? h.n : 0), 0);
    steps.push({ at: x.aim, mp: 0, spell, on: on?.id ?? null, self: on?.id === x.who, damage });
    ap += event.ap;
    d = duel;
  }
  return { steps, damage: Math.round(steps.reduce((n, s) => n + s.damage, 0)), ap };
}

/** The turn the computer would play in the place of the player, to read, to see on the map or to play as it is. */
export function BestTurn({ found, busy, mine, nameOf, onPlay, onSee }: { found: ReturnType<typeof stepsOf> | null; busy: boolean; mine: boolean; nameOf: (id: number) => string; onPlay: () => void; onSee: () => void }) {
  const t = useTranslations("Dofus");
  const en = useLocale() === "en" ? 1 : 0;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("koliBestHint")}</p>
      <div aria-live="polite">
        {busy && <p className="animate-pulse text-sm">{t("poutchBestBusy")}</p>}
        {found && !found.steps.length && <p className="text-sm">{t("koliBestNone")}</p>}
        {found && found.steps.length > 0 && (
          <div className="space-y-3">
            <ol className="space-y-1.5 text-sm">
              {found.steps.map((x, i) => (
                <li key={i} className="flex items-center gap-2.5">
                  <span className="w-4 shrink-0 text-right font-bold text-muted-foreground tabular-nums">{i + 1}</span>
                  {x.spell ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={x.spell.img} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md object-contain" />
                  ) : <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted"><Footprints className="size-4" aria-hidden /></span>}
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate font-medium">{x.spell ? x.spell.name[en] : t("koliBestWalk")}</span>
                    <span className="block truncate text-xs text-muted-foreground">{x.spell ? `${x.spell.ap} ${t("stat.ap")}, ${x.self ? t("koliBestSelf") : x.on !== null ? t("koliBestOn", { name: nameOf(x.on) }) : t("koliBestCell")}` : `${x.mp} ${t("stat.mp")}`}</span>
                  </span>
                  {x.damage >= 1 && <b className="shrink-0 tabular-nums">≈ {Math.round(x.damage)}</b>}
                </li>
              ))}
            </ol>
            <p className="border-t border-border pt-2 leading-tight">{found.damage > 0 ? <><b className="block text-lg tabular-nums">≈ {found.damage}</b><span className="text-xs text-muted-foreground">{t("poutchBestTotal", { ap: found.ap })}</span></> : <span className="text-sm">{t("koliBestReady", { ap: found.ap })}</span>}</p>
            {mine && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={onSee} className="min-h-11 rounded-lg border border-white/25 px-2 text-sm font-semibold hover:border-white/50">{t("koliBestSee")}</button>
                <button type="button" onClick={onPlay} className="btn-press min-h-11 bg-brand px-2 text-sm font-bold text-on-brand">{t("poutchBestPlay")}</button>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("koliBestNote")}</p>
    </div>
  );
}
