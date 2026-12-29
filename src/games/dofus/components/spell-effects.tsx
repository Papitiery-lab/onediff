"use client";

/* What a spell does beside its damage, in words: heals, shields, AP and MP, poisons, traps and glyphs. Shared by the Poutch and the Kolizeum. */
import { useLocale, useTranslations } from "next-intl";
import { stateName } from "../poutch/script";
import { Move } from "lucide-react";
import { elementOf, type Attacker } from "../poutch/damage";
import type { Note } from "../poutch/duel";
import type { SimSpell } from "../poutch/spells";
import { isMark, isState, range as span, type BuffStat, type Extra, type Glyph, type TrapKind } from "../spell-damage";
import { armorOf } from "../poutch/lance";
import { BONUS_ICON, useBonusText } from "./spell-bar";
import { EL_COLOR, EL_STAT, StatIcon } from "./stat-icon";

const elOfTrap = (k: TrapKind, a: Attacker) => { const h = k.effects.find((e) => e.do === "hit"); return h?.do === "hit" ? elementOf(h.hit.el, a.chars) : null; };
/** The colour of what lies on the ground: its element, or grey. */
export const trapColor = (k: TrapKind, a: Attacker) => { const el = elOfTrap(k, a); return el ? EL_COLOR[el] : "#8b8794"; };
export const trapEl = elOfTrap;
export const glyphColor = (g: Pick<Glyph, "hits">, a: Attacker) => (g.hits.length ? EL_COLOR[elementOf(g.hits[0].el, a.chars)] : "#c9a227");

export const NOTE_COLOR: Record<Note["kind"], string> = { hurt: "#dc2626", heal: "#db2777", shield: "#0d8f86", ap: "#2563eb", mp: "#15803d", state: "#6d28d9" };
/** "+120 HP", "−2 AP": what happened to someone. */
export function useNoteText() {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  return ({ kind, n, odds, state, mark }: Pick<Note, "kind" | "n" | "odds" | "state" | "mark">) => {
    if (kind === "state") return state === "mark" ? (stateName(mark ?? 0)?.[lang === "en" ? 1 : 0] ?? "") : state === "lanceBack" ? t("koliLanceBack") : state === "lanceLaid" ? t("koliLanceLaid") : state === "seen" ? t("koliSeen") : state === "shorten" ? t("koliShortened", { n: Math.abs(n) }) : t(`poutchBuff_${state ?? "free"}`);
    if (odds) return t("koliOdds", { sign: n < 0 ? "−" : "+", max: odds.max, what: t(`stat.${kind as "ap" | "mp"}`), chance: Math.round(odds.chance * 100) });
    const v = Math.abs(n).toLocaleString(lang, { maximumFractionDigits: kind === "ap" || kind === "mp" ? 1 : 0 });
    if (kind === "hurt") return `−${v}`;
    return `${n < 0 ? "−" : "+"}${v} ${t(kind === "heal" ? "poutchHp" : kind === "shield" ? "koliShieldWord" : `stat.${kind}`)}`;
  };
}

/** Everything a trap does, line by line. `cells`: how many set it off. */
export function TrapDetail({ trap, atk, cells }: { trap: TrapKind; atk: Attacker; cells: number }) {
  const t = useTranslations("Dofus");
  const { buffText } = useBonusText();
  return (
    <>
      <ul className="space-y-0.5 text-sm">
        {trap.effects.map((e, i) => (
          <li key={i} className="flex items-start gap-1.5">
            {e.do === "move" ? <Move className="mt-0.5 size-4 shrink-0 text-info-text" aria-hidden /> : <StatIcon k={e.do === "hit" ? EL_STAT[elementOf(e.hit.el, atk.chars)] : e.do === "mp" ? "mp" : e.do === "state" ? (BONUS_ICON[e.state] ?? e.state) : "dmg"} className="mt-0.5" />}
            <span>
              {e.do === "hit" ? t("poutchBase", { el: t(`poutchEl_${elementOf(e.hit.el, atk.chars)}`), n: span(e.hit) }) : e.do === "move" ? t(`poutchMove_${e.move.kind}`, { n: e.move.cells }) : e.do === "mp" ? t("poutchTrapMp", { n: e.n }) : e.do === "state" ? `${t(`poutchBuff_${e.state}`)}${t("koliColon")}${t(`koliState_${e.state}`)} (${t("poutchTurns", { n: e.turns })})` : buffText({ stat: "taken", value: e.n })}
              {e.do === "hit" && e.life ? `, ${t(`poutchTrapLife_${e.life}`)}` : ""}
              {e.do === "hit" && String.fromCharCode(e.hit.shape) !== "P" ? `, ${t(String.fromCharCode(e.hit.shape) === "O" ? "poutchTrapAt" : "poutchTrapWithin", { n: e.hit.p1 })}` : ""}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{t("poutchTrapNote", { n: cells })}</p>
      {trap.other && <p className="text-xs text-muted-foreground">{t("poutchTrapOther")}</p>}
    </>
  );
}

const upper = (s: string) => `${s[0].toUpperCase()}${s.slice(1)}`;
function useExtraText(atk: Attacker) {
  const t = useTranslations("Dofus");
  const lang = useLocale();
  const { buffText, whenText } = useBonusText();
  return (e: Extra): { icon: string; text: string } => {
    const n = e.min === e.max ? `${e.min}` : `${e.min}-${e.max}`;
    const [k, letter] = e.kind.split(".");
    const el = letter ? elementOf(letter as "f", atk.chars) : null;
    const later = e.wait > 0 || (e.turns !== 0 && e.when !== "now") ? ` (${whenText(e)})` : "";
    const lasts = ` (${whenText(e)})`;
    if (k === "h" && el) return { icon: "heal", text: `${t("koliHeals", { el: t(`poutchEl_${el}`), n })}${later}` };
    if (k === "hp") return { icon: "heal", text: `${t("koliHealsPct", { n })}${later}` };
    if (k === "hd") return { icon: "heal", text: t("koliHealsDealt", { n }) };
    if (k === "hg") return { icon: "heal", text: t("koliGivesLife", { n }) };
    if (k === "lose") return { icon: "vit", text: t("koliGivesUp", { n }) };
    if (k === "life") return { icon: "resNeutral", text: t("koliLifeHit", { n }) };
    if (k === "eroded") return { icon: "erosion", text: t("koliErodedHit", { n }) };
    if (k === "gobble") return { icon: "resNeutral", text: t("koliGobble", { n }) };
    if (k === "pace") return { icon: "mp", text: `${t("koliPace", { n })}${lasts}` };
    if (k === "sl") return { icon: "shield", text: `${t(e.each ? "koliShieldEach" : "koliShield", { n: Math.floor((e.min * (atk.level ?? 200)) / 100).toLocaleString(lang) })}${lasts}` };
    if (k === "sm") return { icon: "shield", text: `${t("koliShieldPct", { n })}${lasts}` };
    if (k === "d" && el && e.when === "late") return { icon: `res${upper(el)}`, text: `${t("koliLate", { el: t(`poutchEl_${el}`), n })} (${t("poutchIn", { n: e.wait })})` };
    if (k === "d" && el) return { icon: `res${upper(el)}`, text: `${t("koliPoison", { el: t(`poutchEl_${el}`), n })}${lasts}` };
    const m = /^(ap|mp)([!+]?)$/.exec(e.kind);
    if (m && e.min >= 100) return { icon: "mpLoss", text: `${t("koliRooted")}${lasts}` };
    if (e.min >= 100 && (e.kind === "meleeRes" || e.kind === "rangedRes")) return { icon: e.kind, text: `${t(e.kind === "meleeRes" ? "koliImmuneMelee" : "koliImmuneRanged")}${lasts}` };
    if (m) return { icon: `${m[1]}Loss`, text: `${t(m[2] === "+" ? "koliSteals" : m[2] === "!" ? "koliTakesSure" : "koliTakes", { n: e.min, what: t(`stat.${m[1] as "ap" | "mp"}`) })}${e.wait || e.turns > 1 ? lasts : ""}` };
    if (e.kind === "reveal") return { icon: "seen", text: t("koliReveals") };
    if (e.kind === "shorten") return { icon: "shorten", text: t("koliShortens", { n: e.min }) };
    if (e.kind === "vit") return { icon: "vit", text: `+${n} % ${t("poutchBuff_vit")}${e.to === 2 ? ` ${t("koliOnCaster")}` : ""}${lasts}` };
    if (isState(e.kind)) return { icon: BONUS_ICON[e.kind] ?? e.kind, text: `${t(`poutchBuff_${e.kind}`)}${t("koliColon")}${t(`koliState_${e.kind}`)}${lasts}` };
    if (e.kind === "armor") return { icon: "surv", text: `${t(e.each ? "koliArmorEach" : "koliArmor", { n: armorOf(e.min, atk.level ?? 200) })}${lasts}` };
    if (isMark(e.kind) && e.kind !== "embrace") return { icon: BONUS_ICON[e.kind]!, text: `${t(`poutchBuff_${e.kind}`)}${t("koliColon")}${t(`koliMark_${e.kind}`, { n })}${lasts}` };
    const stat = e.kind as BuffStat;
    return { icon: BONUS_ICON[stat] ?? stat, text: `${buffText({ stat, value: e.min })}${e.each ? ` ${t("koliPowerEach")}` : ""}${lasts}` };
  };
}
const Lines = ({ list }: { list: { icon: string; text: string }[] }) => (
  <ul className="space-y-0.5 text-sm">{list.filter((x, i) => i === list.findIndex((o) => o.text === x.text)).map((x, i) => <li key={i} className="flex items-start gap-1.5"><StatIcon k={x.icon} className="mt-0.5" />{x.text}</li>)}</ul>
);

/** What the damage of a spell depends on: who stands in the zone, the MP left, the distance to the centre, summon or player. */
export function DamageNotes({ spell, atk }: { spell: Pick<SimSpell, "hits" | "perHead" | "onSummons">; atk: Attacker }) {
  const t = useTranslations("Dofus");
  const other = spell.onSummons?.hits[0];
  const lines = [
    spell.perHead && t(spell.perHead.all ? "poutchPerHeadAll" : "poutchPerHead", { n: spell.perHead.n }),
    spell.hits.some((h) => h.byMp) && t("poutchByMp"),
    other && t("poutchOnSummons", { el: t(`poutchEl_${elementOf(other.el, atk.chars)}`), n: span(other) }),
    spell.hits.some((h) => h.steps) && t("poutchFalloff"),
  ].filter(Boolean);
  return lines.length ? <p className="text-xs text-muted-foreground">{lines.join(" ")}</p> : null;
}

/** What a spell gives and takes, and the glyphs it lays. */
export function EffectDetail({ spell, atk }: { spell: Pick<SimSpell, "extras" | "glyphs">; atk: Attacker }) {
  const t = useTranslations("Dofus");
  const text = useExtraText(atk);
  return (
    <>
      {spell.extras.length > 0 && <Lines list={spell.extras.map(text)} />}
      {spell.glyphs.map((g, i) => (
        <div key={i} className="space-y-1 rounded-lg border border-border p-2">
          <p className="text-sm font-semibold">{t(`koliGlyph_${g.when}`)}{g.turns > 0 ? ` (${t("poutchTurns", { n: g.turns })})` : ""}</p>
          <Lines list={[...g.hits.map((h) => { const el = elementOf(h.el, atk.chars); return { icon: EL_STAT[el], text: t("poutchBase", { el: t(`poutchEl_${el}`), n: span(h) }) }; }), ...g.extras.map((e) => text({ ...e, turns: 0, wait: 0 })).map((x) => ({ ...x, text: x.text.replace(/ \([^)]*\)$/, "") }))]} />
        </div>
      ))}
    </>
  );
}
