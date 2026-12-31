"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { isSilent, rankOf, stateName } from "../poutch/script";
import { ArrowLeftRight, Ban, BookOpen, ChevronsUp, Construction, Hourglass, LayoutGrid, Lock, Move, PawPrint, Shield, Sparkles, Swords, Target as TargetIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { familiesOf, forSelf, isUsable, type Family, type SimSpell } from "../poutch/spells";
import { isMark, isState, type BuffStat } from "../spell-damage";
import { deedsOf } from "../poutch/lance";
import { LanceMarks } from "./lance-ui";
import { StatIcon } from "./stat-icon";
import type { Bind } from "./tip";

/** The sign and colour of each kind of spell: the same on the filters and on the icons. */
export const MARK: Record<Family, { icon: LucideIcon; text: string; bg: string }> = {
  hit: { icon: Swords, text: "text-danger", bg: "bg-danger" },
  bonus: { icon: ChevronsUp, text: "text-success", bg: "bg-success" },
  guard: { icon: Shield, text: "text-[#2fb0b0]", bg: "bg-[#2fb0b0]" },
  move: { icon: Move, text: "text-info-text", bg: "bg-info-text" },
  trap: { icon: TargetIcon, text: "text-mustard", bg: "bg-mustard" },
  summon: { icon: PawPrint, text: "text-[#a86fd0]", bg: "bg-[#a86fd0]" },
};
export type Tab = Family | "all" | "common";

/** The kinds of spells to show. `ground`: the traps come with the glyphs. */
export function FamilyTabs({ tabs, value, onChange, ground, className }: { tabs: readonly Tab[]; value: Tab; onChange: (f: Tab) => void; ground?: boolean; className?: string }) {
  const t = useTranslations("Dofus");
  return (
    <div className={cn("flex gap-1 overflow-x-auto [scrollbar-width:none]", className)} role="group" aria-label={t("poutchFamily")}>
      {tabs.map((f) => {
        const mark = f === "all" ? { icon: LayoutGrid, text: "" } : f === "common" ? { icon: BookOpen, text: "" } : MARK[f];
        return (
          <button key={f} type="button" aria-pressed={value === f} onClick={() => onChange(f)} className={cn("flex min-h-11 flex-auto flex-col items-center justify-center gap-0.5 rounded-lg border px-0 text-[10px] leading-none min-[390px]:text-[11px] sm:min-h-9 lg:flex-none sm:flex-row sm:gap-1.5 sm:px-1.5 sm:text-sm lg:gap-1 lg:px-1.5 lg:text-[13px]", value === f ? "border-info bg-info/20 font-semibold" : "border-border hover:border-info/60")}>
            <mark.icon className={cn("size-4 shrink-0", mark.text)} aria-hidden />{ground && f === "trap" ? t("koliFamilyGround") : t(`poutchFamily_${f}`)}
          </button>
        );
      })}
    </div>
  );
}

/** Why a spell cannot be cast now (null when it can), and the turns left to wait. */
export type Hold = { why: string | null; left: number; /** AP missing. */ short?: number };
/** Each reason has its own sign, never the colour alone: turns to wait, AP missing, casts used up, or something else in the way. */
function HoldMark({ hold }: { hold: Hold }) {
  const t = useTranslations("Dofus");
  if (hold.left > 0) return <span className="absolute inset-0 grid place-items-center bg-black/65" aria-hidden><span className="flex items-center gap-px text-xl leading-none font-extrabold text-white tabular-nums"><Hourglass className="size-3.5" />{hold.left}</span></span>;
  if (hold.why === "ap") return <span className="absolute inset-x-0 bottom-0 bg-[#c0392b] text-center text-[10px] leading-4 font-extrabold whitespace-nowrap text-white" aria-hidden>−{hold.short || ""} {t("stat.ap")}</span>;
  if (hold.why === "nosim") return <span className="absolute inset-0 grid place-items-center bg-black/55 text-white" aria-hidden><Construction className="size-5" /></span>;
  // In a corner: the drawing of the spell, already grey, stays readable.
  const Icon = hold.why === "turn" || hold.why === "target" ? Ban : Lock;
  return <span className="absolute top-0 right-0 grid size-4.5 place-items-center rounded-bl-md bg-black text-white" aria-hidden><Icon className="size-3.5" strokeWidth={3} /></span>;
}
/** A spell that only lacks AP keeps its colours. */
const faded = (h: Hold) => h.why !== null && h.why !== "ap" && "opacity-60 grayscale";
/** The same, in words. */
function useHoldText() {
  const t = useTranslations("Dofus");
  return (h: Hold) => (h.left > 0 ? t("koliReadyIn", { n: h.left }) : h.why === "nosim" ? t("koliNotYet") : h.why ? t(`poutchWhy_${h.why}` as "poutchWhy_ap") : null);
}

/** The way to the choice of the spells, under the weapon on a computer. A phone has it after the last spell. */
export function MySpells({ onClick }: { onClick: () => void }) {
  const t = useTranslations("Dofus");
  return <button type="button" onClick={onClick} className="flex w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-white/40 py-1 text-center text-xs leading-[13px] font-semibold hover:border-white/70 max-lg:hidden"><Sparkles className="size-5" aria-hidden />{t("spellsChange")}</button>;
}

/** The other spell of the pair of the one chosen: takes its place at a touch. */
export function VariantButton({ to, onClick }: { to: SimSpell; onClick: () => void }) {
  const t = useTranslations("Dofus");
  const name = to.name[useLocale() === "en" ? 1 : 0];
  return (
    <button type="button" onClick={onClick} aria-label={t("variantTake", { name })} title={t("variantTake", { name })} className="relative flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-white/25 px-1.5 text-left text-xs leading-tight hover:border-info/60 max-sm:flex-col max-sm:justify-center max-sm:gap-0.5 max-sm:text-[11px]">
      <ArrowLeftRight className="size-4 shrink-0 text-info-text max-sm:absolute max-sm:-top-1 max-sm:-left-1 max-sm:size-5 max-sm:rounded-full max-sm:bg-background max-sm:p-0.5" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={to.img} alt="" width={32} height={32} className="size-8 rounded-md object-cover max-sm:size-6" />
      <span className="max-w-28"><span className="block text-muted-foreground max-sm:leading-none max-sm:text-foreground">{t("variantWord")}</span><b className="block truncate max-sm:hidden">{name}</b></span>
    </button>
  );
}

/** The weapon worn, struck with like a spell. */
export function WeaponButton({ weapon, on, hold, onPick, bind }: { weapon: SimSpell | null; on: boolean; hold: Hold; onPick: () => void; bind: Bind }) {
  const holdText = useHoldText();
  const t = useTranslations("Dofus");
  const en = useLocale() === "en" ? 1 : 0;
  return (
    <button type="button" disabled={!weapon} aria-pressed={on} aria-label={weapon ? [`${t("poutchWeapon")} : ${weapon.name[en]}`, `${weapon.ap} ${t("stat.ap")}`, holdText(hold)].filter(Boolean).join(", ") : t("poutchNoWeapon")} onClick={onPick} {...(weapon ? bind(weapon.id) : {})}
      className={cn("relative mb-1.5 flex w-14 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border-2 bg-muted px-0.5 text-center text-[11px] leading-tight", on ? "border-info font-semibold ring-2 ring-info/50" : weapon ? "border-border hover:border-info/60" : "border-dashed border-border text-muted-foreground")}>
      {weapon ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="relative block size-11 overflow-hidden rounded-md"><img src={weapon.img} alt="" width={44} height={44} className={cn("size-11 object-contain select-none [-webkit-touch-callout:none]", faded(hold))} />{hold.why && <HoldMark hold={hold} />}</span>
          {t("poutchWeapon")}
          <span className="absolute top-0 right-0 rounded-bl-md bg-background/90 px-1 text-[11px] leading-4 font-bold tabular-nums">{weapon.ap}</span>
        </>
      ) : t("poutchNoWeapon")}
    </button>
  );
}

/** The spells to choose from. `holdOf`: why it cannot be cast now, whatever the target. `can`, `families`: what this mode plays. `bind`: opens the card of a spell. */
export function SpellList({ spells, sel, onPick, holdOf, bind, costOf, can = isUsable, families = familiesOf, onChange }: { /** Opens the choice of the spells: a tile after the last one, on a phone. */ onChange?: () => void; spells: SimSpell[]; sel: number | null; onPick: (s: SimSpell, el: Element) => void; holdOf: (s: SimSpell) => Hold; bind: Bind; costOf: (s: SimSpell) => number; can?: (s: SimSpell) => boolean; families?: (s: SimSpell) => Family[] }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const en = lang === "en" ? 1 : 0;
  const holdText = useHoldText();
  return (
    <ul className="fight-spells grid min-w-0 flex-1 auto-cols-[64px] grid-flow-col grid-cols-none snap-x gap-x-1 gap-y-0.5 overflow-x-auto [scrollbar-color:rgb(255_255_255/.35)_transparent] [scrollbar-width:thin] lg:pb-1 overscroll-x-contain">
      {spells.map((s) => {
        const hold = can(s) ? holdOf(s) : { why: "nosim", left: 0 };
        const on = sel === s.id;
        return (
          <li key={s.id} className="snap-start">
            <button type="button" onClick={(e) => onPick(s, e.currentTarget)} aria-pressed={on} aria-label={[s.name[en], `${costOf(s)} ${t("stat.ap")}`, ...deedsOf(s).map((k) => t(`lanceDeed_${k}`)), holdText(hold)].filter(Boolean).join(", ")} {...bind(s.id)} className={cn("group block h-full w-full rounded-lg pt-0.5 text-center", on ? "bg-info/20" : "hover:bg-muted")}>
              <span className={cn("relative mx-auto block size-11 overflow-hidden rounded-lg border-2 bg-muted", on ? "border-info ring-2 ring-info/50" : "border-transparent group-hover:border-info/60")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.img} alt="" width={48} height={48} loading="lazy" className={cn("size-full object-cover select-none [-webkit-touch-callout:none]", faded(hold))} />
                {hold.why && <HoldMark hold={hold} />}
                {s.lance && !hold.left && hold.why !== "ap" && <LanceMarks deeds={deedsOf(s)} />}
                {!hold.left && <span className={cn("absolute right-0 rounded-tl-md bg-background/90 px-1 text-[11px] leading-4 font-bold tabular-nums", hold.why === "ap" ? "top-0 rounded-tl-none rounded-bl-md" : "bottom-0")}>{costOf(s)}</span>}
                <span className="absolute top-0 left-0 flex overflow-hidden rounded-br-md text-background" aria-hidden>
                  {families(s).filter((f) => f !== "hit").map((f) => { const { icon: Icon, bg } = MARK[f]; return <span key={f} className={cn("grid size-4 place-items-center", bg)}><Icon className="size-3" /></span>; })}
                </span>
              </span>
              <span lang={lang} className={cn("mt-0.5 line-clamp-2 h-[26px] text-xs leading-[13px] break-words hyphens-auto", on ? "font-semibold" : hold.why ? "text-muted-foreground" : "")}>{s.name[en]}</span>
            </button>
          </li>
        );
      })}
      {onChange && (
        <li className="snap-start lg:hidden">
          <button type="button" onClick={onChange} className="block h-full w-full rounded-lg pt-0.5 text-center hover:bg-muted">
            <span className="mx-auto grid size-11 place-items-center rounded-lg border-2 border-dashed border-white/40" aria-hidden><Sparkles className="size-5" /></span>
            <span className="mt-0.5 line-clamp-2 h-[26px] text-xs leading-[13px]">{t("spellsChange")}</span>
          </button>
        </li>
      )}
    </ul>
  );
}

/** One of those the player leads: itself, or one of its summons. */
export function WhoButton({ img, name, ap, mp, on, life, onPick }: { img?: string; name: string; ap: number; mp: number; on: boolean; /** Share of its life left. */ life?: number; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick} className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-lg border-2 px-2 text-left text-xs leading-tight", on ? "border-info bg-info/20" : "border-border hover:border-info/60")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img && <img src={img} alt="" width={28} height={28} className="size-7 rounded-full object-cover" />}
      <span>
        <b className="block max-w-32 truncate">{name}</b>
        <span className="flex items-center gap-1.5 tabular-nums text-muted-foreground"><StatIcon k="ap" className="size-3" />{Math.floor(ap)}<StatIcon k="mp" className="size-3" />{Math.floor(mp)}</span>
        {life !== undefined && <span className="mt-0.5 block h-1 overflow-hidden rounded-full bg-white/15" aria-hidden><span className="block h-full rounded-full bg-info" style={{ width: `${life * 100}%` }} /></span>}
      </span>
    </button>
  );
}

const PERCENT = new Set<BuffStat>(["crit", "combo", "finalDmg", "finalHeal", "meleeDmg", "rangedDmg", "spellDmg", "taken", "res", "resEarth", "resFire", "resWater", "resAir", "meleeRes", "rangedRes", "erosion", "healTaken", "embrace"]);
const BURDENS = new Set<BuffStat>(["noa", "condemned", "storm", "massacre", "sentence", "grounded", "peaceful", "unhealable", "disarmed", "torment", "bond", "pillory", "vulture"]);
/** Bonuses that have no line in the character sheet borrow the closest icon. */
export const BONUS_ICON: Partial<Record<BuffStat, string>> = { base: "dmg", reach: "range", taken: "dmg", regen: "heal", free: "flee", res: "surv", armor: "surv", embrace: "erosion", parade: "meleeRes", noa: "pushDmg", condemned: "shield", storm: "resFire", friction: "range", massacre: "dmg", sentence: "resFire", stride: "mp", star: "surv", ataraxia: "surv", barricade: "mp", bastion: "power", barrier: "rangedRes", torment: "heal", infusion: "heal", maim: "vit", bond: "mp", thorns: "meleeRes", pillory: "fixed", shelter: "surv", penance: "free", libation: "heal", berserk: "power", ritual: "critRes", finalHeal: "heal", vulture: "heal", cortege: "ap", bestial: "summons", communion: "surv", leash: "mp", relay: "flee", guarded: "surv", rebirth: "resFire", mark: "initiative", loose: "lock", mute: "ap", weaponDmg: "dmg" };
/** Does it hold back the one who has it? */
export const isBad = (b: { stat: BuffStat; value: number }) => (BURDENS.has(b.stat) || (b.stat === "taken" || b.stat === "poison" || b.stat === "erosion" ? b.value > 0 : b.value < 0));
/** What the game keeps to itself is not shown, and a state is said once, by its name. One spell can lengthen the range of thirty: said once. */
export const tidy = <T extends { stat: BuffStat; spell?: number; mark?: number }>(l: T[]) => l.filter((b) => !(b.stat === "hook" || b.stat === "tune" || b.stat === "unmark" || (b.mark !== undefined && (b.stat !== "mark" || isSilent(b.mark))))).filter((b, i, l) => b.stat !== "reach" || l.findIndex((o) => o.stat === "reach" && o.spell === b.spell) === i);
/** How a bonus is written: what it gives, and for how long. */
export function useBonusText() {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  return {
    buffText: (b: { stat: BuffStat; value: number; mark?: number }) => (b.stat === "mark" && b.mark !== undefined ? (stateName(b.mark)?.[lang === "en" ? 1 : 0] ?? "") : isState(b.stat) || (isMark(b.stat) && b.stat !== "embrace") ? t(`poutchBuff_${b.stat}`) : `${b.value < 0 || b.stat === "poison" ? "−" : "+"}${Math.abs(b.value).toLocaleString(lang, { maximumFractionDigits: 1 })}${PERCENT.has(b.stat) ? " %" : ""} ${t(`poutchBuff_${b.stat}`)}`),
    whenText: ({ turns, wait }: { turns: number; wait: number }) => (wait > 0 ? t("poutchIn", { n: wait }) : turns < 0 || turns > 60 ? t("poutchWholeFight") : turns === 0 ? t("poutchThisTurn") : t("poutchTurns", { n: turns })),
  };
}

/** The rules of a spell on one line: cost, range, limits. `max`: its range now; `self`: it only goes on the caster. */
export function SpellRules({ spell, cost, max, self }: { spell: SimSpell; cost: number; max: number; self: boolean }) {
  const t = useTranslations("Dofus");
  const only = forSelf(spell);
  const en = useLocale() === "en" ? 1 : 0;
  const needs = spell.script ? rankOf(spell.id)?.needs?.map((all) => all.filter((x) => !isSilent(x.state))).filter((all) => all.length) : null;
  return (
    <p className="text-xs text-muted-foreground">
      {[
        `${cost} ${t("stat.ap")}`,
        self ? t("poutchSelf") : max >= 63 ? t("poutchSpellRange", { range: t("koliCardAnywhere") }) : t("poutchSpellRange", { range: spell.range.min === max ? max : `${spell.range.min}-${max}` }),
        spell.range.line && !only && t(spell.range.diagonal ? "poutchInLineDiag" : "poutchInLine"),
        spell.range.sight === false && !only && t("poutchNoSight"),
        spell.perTurn && t("poutchPerTurn", { n: spell.perTurn }),
        spell.perTarget && t("poutchPerTarget", { n: spell.perTarget }),
        spell.cooldown > 0 && t("poutchCooldown", { n: spell.cooldown }),
        !!needs?.length && t("poutchNeeds", { list: needs.map((all) => all.map((x) => (x.on ? `${stateName(x.state)?.[en]}` : t("poutchNot", { name: stateName(x.state)?.[en] ?? "" }))).join(t("poutchAnd"))).join(t("poutchOr")) }),
      ].filter(Boolean).join(", ")}
    </p>
  );
}

/** Waits a moment, then calls back: long enough to see one step before the next. Mounted anew for each step. */
export function After({ ms, onDone }: { ms: number; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    const id = setTimeout(() => done.current(), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return null;
}
