"use client";

/* Everything a player wants to know about a spell before casting it. Shown at a hover, a long press, and in the detail panel. */
import { useLocale, useTranslations } from "next-intl";
import { Construction, Hourglass, Move, PawPrint } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Attacker, Range3, Target } from "../poutch/damage";
import { elementOf, spellHit } from "../poutch/damage";
import { forSelf, partly, type SimSpell } from "../poutch/spells";
import { creatureOf } from "../poutch/summons";
import { BONUS_ICON, tidy, useBonusText } from "./spell-bar";
import { DamageNotes, EffectDetail, TrapDetail } from "./spell-effects";
import { LanceNotes } from "./lance-ui";
import { EL_STAT, StatIcon, StatText } from "./stat-icon";

const BARE: Target = { resistPct: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 }, resistFlat: { neutral: 0, earth: 0, fire: 0, water: 0, air: 0 } };
const ZONES: Record<string, "circle" | "ring" | "cross" | "line" | "cone" | "square" | "across" | "all"> = { C: "circle", O: "ring", X: "cross", Q: "cross", "+": "cross", "*": "cross", L: "line", l: "line", V: "cone", U: "cone", G: "square", T: "across", a: "all", A: "all" };

/** The widest zone of a spell, or null when it only works on the aimed cell. */
export function zoneOf(s: Pick<SimSpell, "hits" | "extras" | "buffs">) {
  const all = [...s.hits, ...s.extras.map((e) => e.zone), ...s.buffs.flatMap((b) => (b.zone ? [b.zone] : []))];
  const best = all.filter((z) => ZONES[String.fromCharCode(z.shape)] && (z.p1 > 0 || /a/i.test(String.fromCharCode(z.shape)))).sort((a, b) => b.p1 - a.p1)[0];
  return best ? { kind: ZONES[String.fromCharCode(best.shape)], n: best.p1 } : null;
}

export type SpellNow = {
  cost: number; /** Its range now. */ max: number; self: boolean; atk: Attacker; /** Critical chance of the caster. */ crit: number; /** Base damage added to each line. */ base?: number;
  /** Why it cannot be cast, and the turns left to wait. */ why: string | null; left: number; /** Is it played here at all? */ can: boolean;
};

export function SpellCard({ spell, now, cells = 0, short }: { spell: SimSpell; now: SpellNow; /** Cells that set off its trap. */ cells?: number; /** At a hover, without the text of the game repeated at length. */ short?: boolean }) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const en = lang === "en" ? 1 : 0;
  const { buffText, whenText } = useBonusText();
  const { atk } = now;
  const only = forSelf(spell);
  const zone = zoneOf(spell);
  const melee = now.max <= 1;
  const chance = spell.crit.length ? Math.max(0, Math.min(100, spell.critChance + now.crit)) : 0;
  const deal = (hits: SimSpell["hits"], crit: boolean) => spellHit(hits, false, atk, BARE, { melee, crit, weapon: !!spell.weapon, base: now.base ?? 0 });
  const say = (r: Range3 | null) => (r ? (r.min === r.max ? r.min.toLocaleString(lang) : t("poutchFromTo", { min: r.min.toLocaleString(lang), max: r.max.toLocaleString(lang) })) : "");
  const rules: [string, string][] = [
    [t("koliCardRange"), only && !now.max ? t("poutchSelf") : now.max >= 63 ? t("koliCardAnywhere") : `${spell.range.min === now.max ? now.max : `${spell.range.min}-${now.max}`}${spell.rangeBoost ? ` (${t("koliCardBoost")})` : ""}`],
    ...(only ? [] : [[t("koliCardSight"), [t(spell.range.sight === false ? "koliCardNo" : "koliCardYes"), spell.range.line && t(spell.range.diagonal ? "poutchInLineDiag" : "poutchInLine")].filter(Boolean).join(", ")] as [string, string]]),
    [t("koliCardZone"), zone ? t(`koliZone_${zone.kind}`, { n: zone.n }) : t("koliZone_one")],
    [t("koliCardCasts"), [spell.perTurn && t("poutchPerTurn", { n: spell.perTurn }), spell.perTarget && t("poutchPerTarget", { n: spell.perTarget })].filter(Boolean).join(", ") || t("koliCardFree")],
    [t("koliCardCooldown"), spell.cooldown > 0 ? t("koliTurnsWord", { n: spell.cooldown }) : t("koliCardNone")],
    ...(chance ? [[t("stat.crit").replace("% ", ""), `${chance} %`] as [string, string]] : []),
  ];
  const bonus = [...spell.buffs, ...spell.gifts];
  const missing = !now.can ? "koliCardNotPlayed" : partly(spell) ? "koliCardPartly" : null;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spell.img} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg object-contain" />
        <h3 className="min-w-0 flex-1 leading-tight font-bold">{spell.name[en]}</h3>
        <b className="flex shrink-0 items-center gap-1 rounded-lg bg-[#17305c] px-2 py-1 text-white tabular-nums"><StatIcon k="ap" />{now.cost} {t("stat.ap")}</b>
      </div>
      {now.can && now.why && <p className="flex items-center gap-1.5 text-sm font-semibold text-mustard-text">{now.left > 0 && <Hourglass className="size-4" aria-hidden />}{now.left > 0 ? t("koliReadyIn", { n: now.left }) : t(`poutchWhy_${now.why}` as "poutchWhy_ap")}</p>}
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {rules.map(([k, v]) => <div key={k} className="flex min-w-0 flex-wrap justify-between gap-x-2 border-b border-white/10 pb-0.5"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-semibold tabular-nums">{v}</dd></div>)}
      </dl>
      {now.can && spell.hits.length > 0 && (
        <table className="w-full text-sm tabular-nums">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="font-normal">{t(spell.status === "random" ? "koliCardOneOf" : "koliCardDamage")}</th><th className="text-right font-normal">{t("koliNormalWord")}</th>{chance > 0 && <th className="text-right font-normal">{t("koliCritWord")}</th>}</tr></thead>
          <tbody>
            {spell.hits.map((h, i) => {
              const el = elementOf(h.el, atk.chars);
              return (
                <tr key={i}>
                  <th scope="row" className="py-0.5 text-left font-medium"><span className="flex items-center gap-1.5"><StatIcon k={h.kind === "steal" ? `steal${el[0].toUpperCase()}${el.slice(1)}` : EL_STAT[el]} />{t(`poutchEl_${el}`)}{h.kind === "steal" && ` (${t("poutchSteal")})`}{spell.status !== "random" && spell.hits.some((o, j) => j !== i && elementOf(o.el, atk.chars) === el) && <span className="text-xs text-muted-foreground">{t("koliCardHit", { n: i + 1 })}</span>}</span></th>
                  <td className="text-right font-bold">{say(deal([h], false))}</td>
                  {chance > 0 && <td className="text-right font-bold text-[#ffd98a]">{spell.crit[i] ? say(deal([spell.crit[i]], true)) : ""}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {now.can && (
        <>
          {spell.lance && <LanceNotes spell={spell} atk={atk} />}
          <DamageNotes spell={spell} atk={atk} />
          {bonus.length > 0 && <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm">{tidy(bonus.map((b) => ({ stat: b.stat, value: b.min, turns: b.duration, wait: b.delay, spell: spell.id }))).map((b, i) => <StatText key={i} k={BONUS_ICON[b.stat] ?? b.stat}>{buffText(b)} ({whenText(b)})</StatText>)}</p>}
          {spell.trap && <TrapDetail trap={spell.trap} atk={atk} cells={cells} />}
          <EffectDetail spell={spell} atk={atk} />
          {spell.barred.length > 0 && <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">{t("koliBarred")}{spell.barred.map((k) => <StatText key={k} k={BONUS_ICON[k] ?? k}>{t(`poutchBuff_${k}`)}</StatText>)}</p>}
          {spell.moves.length > 0 && <ul className="space-y-0.5 text-sm">{spell.moves.filter((m, i, l) => i === l.findIndex((o) => o.kind === m.kind && o.cells === m.cells)).map((m, i) => <li key={i} className="flex items-start gap-1.5"><Move className="mt-0.5 size-4 shrink-0 text-info-text" aria-hidden />{t(`poutchMove_${m.kind}`, { n: m.cells })}{m.when === "ram" || m.when === "beside" ? ` (${t(`poutchMoveWhen_${m.when}`)})` : ""}</li>)}</ul>}
          {spell.summon && <ul className="space-y-0.5 text-sm">{[...new Set(spell.summon.rows.map((r) => creatureOf(r.id, r.rank)?.name[en]).filter(Boolean))].map((n) => <li key={n} className="flex items-start gap-1.5"><PawPrint className="mt-0.5 size-4 shrink-0 text-[#a86fd0]" aria-hidden />{t("koliCardSummons", { name: n! })}</li>)}</ul>}
        </>
      )}
      {spell.text[en] && <p className={cn("text-xs text-muted-foreground", short && "line-clamp-6")}>{spell.text[en].replace(/\{\{[^}]*::([^}]*)\}\}/g, "$1")}</p>}
      {missing && <p className="flex items-start gap-1.5 rounded-lg bg-mustard/15 px-2 py-1.5 text-xs"><Construction className="mt-0.5 size-3.5 shrink-0" aria-hidden />{t(missing)}</p>}
      {now.can && spell.hits.length > 0 && <p className="text-xs text-muted-foreground">{t(melee ? "koliCardBareMelee" : "koliCardBareRanged")}</p>}
    </div>
  );
}
