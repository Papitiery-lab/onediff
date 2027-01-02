"use client";

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { ClassPicker, SegmentedButtons, type ClassOpt } from "./ui";
import { MODES, OPPONENTS, type Mode } from "../fights";

/** Who plays: `ally` has two places and `opp` three, whatever the mode; empty = not noted. */
export type Teams = { mode: Mode; mine: string; ally: string[]; opp: string[] };
const placesOf = ({ mode, mine, ally, opp }: Teams) => [mine, ...ally.slice(0, OPPONENTS[mode] - 1), ...opp.slice(0, OPPONENTS[mode])];
/** The place being filled: the one tapped, else the first one still empty; null when all are. */
export function activeOf(v: Teams, slot: number | null, auto = true): number | null {
  const empty = auto ? placesOf(v).indexOf("") : -1;
  return slot ?? (empty < 0 ? null : empty);
}

/** One grid of classes for everybody: the player, then the teammates, then the opponents. */
export function FightTeams({ value, slot, setSlot, classes, onChange, auto = true }: { value: Teams; slot: number | null; setSlot: (s: number | null) => void; classes: ClassOpt[]; onChange: (v: Teams) => void; /** Opens the classes by itself while a place is empty. */ auto?: boolean }) {
  const t = useTranslations("Dofus");
  const { mode, ally, opp } = value;
  const size = OPPONENTS[mode], places = placesOf(value), active = activeOf(value, slot, auto);
  const pick = (v: string) => {
    if (active === null) return;
    // The class already there, tapped again, is taken off.
    const next = places[active] === v ? "" : v;
    if (active === 0) onChange({ ...value, mine: next });
    else if (active < size) onChange({ ...value, ally: ally.map((x, k) => (k === active - 1 ? next : x)) });
    else onChange({ ...value, opp: opp.map((x, k) => (k === active - size ? next : x)) });
    setSlot(null);
  };
  const placeName = (i: number) => (i === 0 ? t("myClass") : i < size ? t("allySlot", { n: i }) : t("oppSlot", { n: i - size + 1 }));
  const place = (i: number) => {
    const c = classes.find((x) => x.slug === places[i]);
    const on = active === i;
    return (
      <button key={i} type="button" onClick={() => setSlot(on && slot !== null ? null : i)} aria-pressed={on} aria-label={`${placeName(i)} : ${c ? c.name : t("tapClass")}`} className={cn("flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg border bg-background px-1 text-xs", on ? "border-brand ring-1 ring-brand" : "border-border hover:border-brand/50")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c ? <img src={c.img} alt="" width={32} height={32} className="size-8 object-contain" /> : <Plus className="size-5 text-muted-foreground" aria-hidden />}
        <span className={cn("max-w-full truncate", c ? "font-medium" : "text-muted-foreground")}>{c ? c.name : i === 0 ? t("me") : i < size ? t("ally") : t("foe")}</span>
      </button>
    );
  };
  return (
    <>
      <SegmentedButtons label={t("mode")} value={mode} onChange={(m) => { setSlot(null); onChange({ ...value, mode: m }); }} items={MODES.map((m) => ({ id: m, label: m }))} />
      <div className={cn("grid gap-3", size === 1 && "grid-cols-2")}>
        {[0, 1].map((side) => {
          const name = t(size === 1 ? (side ? "oppClass" : "myClass") : side ? "foeTeam" : "myTeam");
          return (
            <div key={side} role="group" aria-label={name} className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">{name}</p>
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>{Array.from({ length: size }, (_, k) => place(side * size + k))}</div>
            </div>
          );
        })}
      </div>
      {active !== null && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold" aria-live="polite">{t("pickFor", { who: placeName(active) })}</p>
          <ClassPicker names label={placeName(active)} classes={classes} value={places[active]} onChange={pick} />
        </div>
      )}
    </>
  );
}
