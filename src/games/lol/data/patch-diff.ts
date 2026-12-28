import { FRENCH_LABELS, frenchDetail } from "./patch-labels-fr";

// What changed for each champion between two patches, from the game files
// that Community Dragon publishes for every patch (raw.communitydragon.org).
// Pure functions here; fetching and caching live in patch.ts.

/** Spell values of one patch: "SpellKey|ValueName" → values by rank (index 0 is unused by the game). */
export type SpellValues = Record<string, number[]>;
/** Coefficients of each tooltip formula: "SpellKey|calc:Name" → ratios. */
type Bin = Record<string, unknown>;

// Values used only by other modes (Arena, ARAM, URF, Swarm…): not shown.
const OTHER_MODES = /cherry|strawberry|arena|aram|urf|brawl|swarm|tft|kiwi/i;

// "MaxDamageNL" is the same value one rank further ("next level" in the tooltip): showing it would repeat the line above.
const NEXT_LEVEL = /[a-z]NL$/;

type Spell = {
  DataValues?: { name?: string; mName?: string; values?: number[]; mValues?: number[] }[];
  Cooldown?: { values?: number[] };
  manaValues?: { values?: number[] };
  castRangeValues?: { values?: number[] };
  mSpellCalculations?: Record<string, { mFormulaParts?: Part[] }>;
};
type Part = { __type?: string; mCoefficient?: number; mStat?: number; mStatFormula?: number };

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Flattens a champion's .bin.json into comparable numbers. */
export function flattenBin(bin: Bin): SpellValues {
  const out: SpellValues = {};
  for (const [path, entry] of Object.entries(bin)) {
    const spell = (entry as { mSpell?: Spell })?.mSpell;
    if (!spell) continue;
    const key = path.split("/").pop() ?? path;
    if (OTHER_MODES.test(key)) continue;
    for (const dv of spell.DataValues ?? []) {
      const name = dv.name ?? dv.mName;
      const values = dv.values ?? dv.mValues;
      if (name && values && !OTHER_MODES.test(name) && !NEXT_LEVEL.test(name)) out[`${key}|${name}`] = values.map(round);
    }
    if (spell.Cooldown?.values) out[`${key}|Cooldown`] = spell.Cooldown.values.map(round);
    if (spell.manaValues?.values) out[`${key}|Cost`] = spell.manaValues.values.map(round);
    if (spell.castRangeValues?.values) out[`${key}|Range`] = spell.castRangeValues.values.map(round);
    for (const [calc, c] of Object.entries(spell.mSpellCalculations ?? {})) {
      if (OTHER_MODES.test(calc)) continue;
      const ratios = (c.mFormulaParts ?? [])
        .filter((p) => p.__type === "StatByCoefficientCalculationPart" && typeof p.mCoefficient === "number")
        .map((p) => round(p.mCoefficient!));
      if (ratios.length) out[`${key}|ratio:${calc}`] = ratios;
    }
  }
  return out;
}

export type Direction = "up" | "down" | "neutral";

export type ValueChange = {
  spellKey: string;
  name: string;
  label: string;
  before: string;
  after: string;
  /** "up" = better for the champion, "down" = worse. */
  effect: Direction;
};

// Higher is worse for these; for the rest (damage, ratios, shields…) higher is better.
const WORSE_WHEN_HIGHER = /cooldown|cost|mana|energy|delay|casttime|windup|selfdamage/i;
const BETTER_WHEN_HIGHER = /damage|ratio|heal|shield|bonus|duration|range|speed|armor|resist|health|hp|slow|stun|percent|amp|mod/i;

const LABELS: Record<string, [string, string]> = {
  Cooldown: ["Délai de récupération", "Cooldown"],
  Cost: ["Coût", "Cost"],
  Range: ["Portée", "Range"],
  BaseDamage: ["Dégâts de base", "Base damage"],
  Damage: ["Dégâts", "Damage"],
  APRatio: ["Ratio de puissance", "AP ratio"],
  ADRatio: ["Ratio de dégâts d'attaque", "AD ratio"],
  AttackDamageRatio: ["Ratio de dégâts d'attaque", "AD ratio"],
  BonusADRatio: ["Ratio de dégâts d'attaque bonus", "Bonus AD ratio"],
  BaseShield: ["Bouclier de base", "Base shield"],
  ShieldAmount: ["Bouclier", "Shield"],
  BaseHeal: ["Soin de base", "Base heal"],
  HealAmount: ["Soin", "Heal"],
  Duration: ["Durée", "Duration"],
  SlowAmount: ["Ralentissement", "Slow"],
  SlowDuration: ["Durée du ralentissement", "Slow duration"],
  StunDuration: ["Durée de l'étourdissement", "Stun duration"],
  MoveSpeed: ["Vitesse de déplacement", "Move speed"],
  AttackSpeed: ["Vitesse d'attaque", "Attack speed"],
  ManaRefund: ["Mana rendu", "Mana refunded"],
};

/** "TibbersAttackDamage" → "Tibbers attack damage": the game's own name when there is no French one. */
export function humanize(name: string): string {
  const words = name
    .replace(/^ratio:/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_]+/)
    .filter(Boolean);
  const s = words.join(" ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// Most game names end with what the value is: "AuraDamage", "PassiveShield"…
const SUFFIXES: [RegExp, [string, string]][] = [
  [/APRatio$/i, ["Ratio de puissance", "AP ratio"]],
  [/(AD|AttackDamage)Ratio$/i, ["Ratio de dégâts d'attaque", "AD ratio"]],
  [/Damage$/, ["Dégâts", "Damage"]],
  [/Shield$/, ["Bouclier", "Shield"]],
  [/Heal(ing)?$/, ["Soin", "Heal"]],
  [/Duration$/, ["Durée", "Duration"]],
  [/Cooldown$/, ["Délai", "Delay"]],
  [/Ratio$/, ["Ratio", "Ratio"]],
];

export function labelFor(name: string, lang: "fr" | "en" = "fr"): string {
  const i = lang === "en" ? 1 : 0;
  if (name.startsWith("ratio:")) {
    const of = labelFor(name.slice(6), lang);
    // "Ratio, dégâts", but "Ratio, PV de Tibbers".
    return `Ratio, ${/^PV\b/.test(of) ? of : of.charAt(0).toLowerCase() + of.slice(1)}`;
  }
  if (LABELS[name]) return LABELS[name][i];
  if (lang === "fr" && FRENCH_LABELS[name]) return FRENCH_LABELS[name];
  for (const [re, words] of SUFFIXES) {
    const m = name.match(re);
    if (!m) continue;
    const rest = name.slice(0, m.index);
    const detail = humanize(rest).toLowerCase();
    return rest ? `${words[i]} (${lang === "fr" ? frenchDetail(detail) : detail})` : words[i];
  }
  return humanize(name);
}

const numIn = (lang: "fr" | "en") => (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 2 });
const pctIn = (lang: "fr" | "en") => (n: number) => `${numIn(lang)(round(n * 100))}${lang === "en" ? "%" : " %"}`;

/** Values by rank as a player reads them: "55/90/125/160/195", or one value when all ranks are equal. */
export function formatRanks(values: number[], ranks: number, asPercent = false, lang: "fr" | "en" = "fr"): string {
  const num = numIn(lang);
  const pct = pctIn(lang);
  // Index 0 is the "rank 0" slot of the game files.
  const shown = values.slice(1, ranks + 1).map(asPercent ? pct : num);
  return new Set(shown).size === 1 ? shown[0] : shown.join("/");
}

function direction(name: string, before: number[], after: number[]): Direction {
  const sum = (a: number[]) => a.reduce((s, n) => s + n, 0);
  const d = sum(after) - sum(before);
  if (!d) return "neutral";
  if (WORSE_WHEN_HIGHER.test(name)) return d > 0 ? "down" : "up";
  if (BETTER_WHEN_HIGHER.test(name)) return d > 0 ? "up" : "down";
  return "neutral";
}

/** Changes of one champion. `ranks(spellKey)` gives how many ranks a spell has (5, or 3 for an ultimate). */
export function diffChampion(before: SpellValues, after: SpellValues, ranks: (spellKey: string) => number, lang: "fr" | "en" = "fr"): ValueChange[] {
  const pct = pctIn(lang);
  const out: ValueChange[] = [];
  const seen = new Set<string>();
  for (const [k, a] of Object.entries(after)) {
    const b = before[k];
    if (!b || b.join() === a.join()) continue;
    const [spellKey, name] = k.split("|");
    const n = ranks(spellKey);
    const fmt = (v: number[]) =>
      name.startsWith("ratio:") ? v.map(pct).join(" + ") : formatRanks(v, n, /ratio/i.test(name), lang);
    const beforeText = fmt(b);
    const afterText = fmt(a);
    if (beforeText === afterText) continue;
    // The same value is often copied in a sub-spell (SyndraE and SyndraE5): show it once.
    const dedupe = `${name}|${beforeText}|${afterText}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    out.push({ spellKey, name, label: labelFor(name, lang), before: beforeText, after: afterText, effect: direction(name, b, a) });
  }
  return out;
}

/** Which ability a bin spell belongs to: the longest Data Dragon spell id that starts it, or the passive. */
export function slotOf(spellKey: string, spellIds: { id: string; slot: string }[]): string | undefined {
  // "SmolderP" is a passive too, and Darius's bleed carries its own name in the game files.
  if (/passive|^DariusHemo/i.test(spellKey) || /[a-z]P$/.test(spellKey)) return "P";
  if (/^LeeSinW(One|Two)$/.test(spellKey)) return "W";
  const lower = spellKey.toLowerCase();
  const match = spellIds
    .filter((s) => lower.startsWith(s.id.toLowerCase()))
    .sort((a, b) => b.id.length - a.id.length)[0];
  return match?.slot;
}

// Second forms whose spells are not in Data Dragon: the game files only give a code name.
const FORM_SPELLS: [RegExp, [string, string]][] = [
  [/^EliseSpider([QWER])/, ["forme d'araignée", "spider form"]],
  [/^GnarBig([QWER])/, ["Méga Gnar", "Mega Gnar"]],
];

/** What to show for a spell that has no Data Dragon name: "EliseSpiderW" → "W (forme d'araignée)". */
export function spellNameFor(spellKey: string, lang: "fr" | "en" = "fr"): string {
  for (const [re, form] of FORM_SPELLS) {
    const m = spellKey.match(re);
    if (m) return `${m[1]} (${form[lang === "en" ? 1 : 0]})`;
  }
  return spellKey;
}
