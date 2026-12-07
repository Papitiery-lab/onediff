// Trait bonuses for the simulator. The numbers are read from the English tier texts of the wiki ("12% AP, 25% AP to Arcanists"),
// so a patch that changes them is followed by itself; what each trait DOES (who receives it, whether it grows during the fight)
// is written here, by English trait name. A trait that is not listed is shown as "not simulated".

import type { BuilderChampion, BuilderTrait } from "./team";

export type Mods = {
  /** Attack damage in % of the base, ability power in points (1% AP = 1 point). */
  ad: number;
  ap: number;
  as: number;
  armor: number;
  mr: number;
  hp: number;
  hpPct: number;
  crit: number;
  critDmg: number;
  dmgAmp: number;
  durability: number;
  shield: number;
  manaRegen: number;
  omnivamp: number;
  startMana: number;
  /** Share of the damage dealt that is added as true damage. */
  trueDmg: number;
  /** Share of ability damage not taken. */
  abilityRed: number;
  /** Durability from full health to no health (Juggernaut). */
  missingDur?: [number, number];
  /** Attack speed and omnivamp that double as health is lost (Slayer). */
  slayer?: { as: number; omnivamp: number };
  /** Attack speed per stack, one stack every 2 seconds, 5 at most (Swiftstriker). */
  swift?: number;
  /** Extra max health in % after the first cast (Frontman). */
  frontCast?: number;
  /** Attack damage and ability power gained after 8 hits dealt or taken (Collab). */
  inspire?: { ad: number; ap: number };
  /** Enemies executed under 10% health (Pentakill). */
  exec?: number;
};
export const noMods = (): Mods => ({ ad: 0, ap: 0, as: 0, armor: 0, mr: 0, hp: 0, hpPct: 0, crit: 0, critDmg: 0, dmgAmp: 0, durability: 0, shield: 0, manaRegen: 0, omnivamp: 0, startMana: 0, trueDmg: 0, abilityRed: 0 });

const NUM = String.raw`(\d+(?:\.\d+)?)`;

/** Plain stats in a piece of tier text. Each number is read once. */
export function parseStats(text: string): Partial<Mods> {
  const out: Partial<Mods> = {};
  const add = (k: keyof Mods, v: number) => {
    (out[k] as number) = ((out[k] as number | undefined) ?? 0) + v;
  };
  let t = text;
  const take = (re: RegExp, fn: (v: number) => void) => {
    t = t.replace(new RegExp(re.source, "gi"), (_m, v) => {
      fn(Number(v));
      return " ";
    });
  };
  take(new RegExp(String.raw`${NUM}%\s*(?:AD\/AP|ADAP)`), (v) => (add("ad", v), add("ap", v)));
  take(new RegExp(String.raw`${NUM}%\s*AD\b`), (v) => add("ad", v));
  take(new RegExp(String.raw`${NUM}%\s*AP\b`), (v) => add("ap", v));
  take(new RegExp(String.raw`${NUM}%\s*(?:AS|Attack Speed)\b`), (v) => add("as", v));
  take(new RegExp(String.raw`${NUM}%\s*Crit(?:ical Strike)? Chance`), (v) => add("crit", v));
  take(new RegExp(String.raw`${NUM}%\s*Crit(?:ical Strike)? Damage`), (v) => add("critDmg", v));
  take(new RegExp(String.raw`${NUM}%\s*Damage Amp`), (v) => add("dmgAmp", v));
  take(new RegExp(String.raw`${NUM}%\s*Durability`), (v) => add("durability", v));
  take(new RegExp(String.raw`${NUM}%\s*Omnivamp`), (v) => add("omnivamp", v));
  take(new RegExp(String.raw`${NUM}%\s*(?:HP|Health)\b`), (v) => add("hpPct", v));
  take(new RegExp(String.raw`${NUM}\s*Armor\s*\/?\s*(?:MR|Magic Resist)`), (v) => (add("armor", v), add("mr", v)));
  take(new RegExp(String.raw`${NUM}\s*Armor\b`), (v) => add("armor", v));
  take(new RegExp(String.raw`${NUM}\s*(?:MR|Magic Resist)\b`), (v) => add("mr", v));
  take(new RegExp(String.raw`${NUM}\s*(?:HP|Health)\b`), (v) => add("hp", v));
  take(new RegExp(String.raw`${NUM}\s*Shield`), (v) => add("shield", v));
  take(new RegExp(String.raw`${NUM}\s*Mana Regen`), (v) => add("manaRegen", v));
  take(new RegExp(String.raw`${NUM}\s*Mana\b`), (v) => add("startMana", v));
  return out;
}

export type ArmyUnit = { champ: BuilderChampion; star: number; items: number; /** Row from the front line (0 is the front). */ row: number };
export type AppliedTrait = { trait: BuilderTrait; count: number; tier: number; simulated: boolean };

type Ctx = {
  /** The text of the reached tier, in English. */
  text: string;
  tier: number;
  members: number[];
  all: number;
  units: ArmyUnit[];
  /** Number of active traits that have tiers (for Jazz). */
  activeCount: number;
  mods: Mods[];
};
type Handler = (c: Ctx) => void;

const merge = (m: Mods, p: Partial<Mods>) => {
  for (const [k, v] of Object.entries(p)) if (typeof v === "number") (m[k as keyof Mods] as number) += v;
};
const first = (text: string) => text.split(/[;]/)[0];
const give = (c: Ctx, idx: number[], p: Partial<Mods>) => idx.forEach((i) => merge(c.mods[i], p));
const others = (c: Ctx) => c.units.map((_, i) => i).filter((i) => !c.members.includes(i));
const firstNumber = (text: string, re: RegExp) => {
  const m = text.match(re);
  return m ? Number(m[1]) : 0;
};

const HANDLERS: Record<string, Handler> = {
  // The whole team gets the first part, the members the second one.
  Arcanist: (c) => {
    const [team, own] = c.text.split(",");
    give(c, others(c), parseStats(team));
    give(c, c.members, parseStats(own ?? team));
  },
  Bodyguard: (c) => {
    give(c, others(c), { armor: 15, mr: 15 });
    give(c, c.members, parseStats(c.text));
  },
  Frontman: (c) => {
    give(c, others(c), { hp: 100 });
    const m = c.text.match(new RegExp(String.raw`${NUM}% HP, increased to ${NUM}% HP`, "i"));
    give(c, c.members, { hpPct: m ? Number(m[1]) : 0 });
    if (m) c.members.forEach((i) => (c.mods[i].frontCast = Number(m[2]) - Number(m[1])));
  },
  Prodigy: (c) => {
    give(c, others(c), { manaRegen: 1 });
    give(c, c.members, parseStats(first(c.text)));
  },
  Swiftstriker: (c) => {
    give(c, others(c), { as: 10 });
    give(c, c.members, { as: 10 });
    const per = firstNumber(c.text, new RegExp(String.raw`${NUM}% AS per stack`, "i"));
    c.members.forEach((i) => (c.mods[i].swift = per));
  },
  Choreographer: (c) => {
    const p = parseStats(c.text);
    c.units.forEach((u, i) => {
      const own = c.members.includes(i) ? 2 : 1;
      if (u.row < 2) merge(c.mods[i], { shield: (p.shield ?? 0) * own });
      else merge(c.mods[i], { dmgAmp: (p.dmgAmp ?? 0) * own });
    });
  },
  Classical: (c) => give(c, c.members, { dmgAmp: firstNumber(c.text, new RegExp(String.raw`${NUM}% Damage Amp`, "i")) }),
  Collab: (c) => {
    const p = parseStats(c.text);
    c.members.forEach((i) => (c.mods[i].inspire = { ad: p.ad ?? 0, ap: p.ap ?? 0 }));
  },
  Hitmaker: (c) => {
    give(c, c.members, { ad: 12 });
    const big = firstNumber(c.text, /^(\d+) Big Shot/i);
    const extra = firstNumber(c.text, new RegExp(String.raw`${NUM}% AD`, "i"));
    [...c.members].sort((x, y) => c.units[y].items - c.units[x].items).slice(0, big).forEach((i) => merge(c.mods[i], { ad: extra }));
  },
  Hyperpop: (c) => give(c, c.members, parseStats(first(c.text).replace(/[\d.]+x Hype/i, ""))),
  "Ionic Spark": (c) => give(c, c.members, { hp: firstNumber(c.text, new RegExp(String.raw`${NUM} HP`, "i")) }),
  Jazz: (c) => {
    const p = parseStats(c.text);
    give(c, c.units.map((_, i) => i), { hpPct: (p.hpPct ?? 0) * c.activeCount, dmgAmp: (p.dmgAmp ?? 0) * c.activeCount });
  },
  Juggernaut: (c) => {
    const m = c.text.match(new RegExp(String.raw`${NUM}% to ${NUM}% Durability`, "i"));
    if (m) c.members.forEach((i) => (c.mods[i].missingDur = [Number(m[1]), Number(m[2])]));
  },
  Pentakill: (c) => {
    const p = parseStats(c.text);
    give(c, c.members, { ad: p.ad ?? 0, ap: p.ap ?? 0 });
    const n = firstNumber(c.text, /(\d+) enem/i);
    c.members.forEach((i) => (c.mods[i].exec = n));
  },
  "R&B": (c) => give(c, c.units.map((_, i) => i), { abilityRed: firstNumber(c.text, new RegExp(String.raw`${NUM}% less damage from abilities`, "i")) }),
  Renegade: (c) => give(c, c.members, parseStats(c.text)),
  Slayer: (c) => {
    const p = parseStats(c.text);
    c.members.forEach((i) => (c.mods[i].slayer = { as: p.as ?? 0, omnivamp: p.omnivamp ?? 0 }));
  },
  "True Damage": (c) => give(c, c.members, { trueDmg: firstNumber(c.text, new RegExp(String.raw`${NUM}%(?:/\d+%)? (?:bonus )?true damage`, "i")) }),
};

export const SIMULATED_TRAITS = Object.keys(HANDLERS);

/** Highest tier reached by `count` champions, and its English text. */
const levelText = (t: BuilderTrait, tier: number) => t.levelsEn?.[String(tier)] ?? "";

/**
 * The bonuses every unit of an army receives from the traits it activates, and the list of the traits with whether they are
 * simulated. A champion placed twice counts once for a trait.
 */
export function applyTraits(units: ArmyUnit[], traits: BuilderTrait[]): { mods: Mods[]; applied: AppliedTrait[] } {
  const mods = units.map(noMods);
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  for (const u of units) {
    if (seen.has(u.champ.id)) continue;
    seen.add(u.champ.id);
    for (const n of new Set(u.champ.traits)) counts.set(n, (counts.get(n) ?? 0) + 1);
  }
  const reached = [...counts.entries()]
    .map(([name, count]) => {
      const trait = traits.find((t) => t.name === name);
      if (!trait) return null;
      const tier = trait.tiers.filter((x) => x <= count).pop() ?? (trait.tiers.length === 0 ? 1 : 0);
      return tier > 0 ? { trait, count, tier } : null;
    })
    .filter((x): x is { trait: BuilderTrait; count: number; tier: number } => !!x);
  const activeCount = reached.filter((r) => r.trait.tiers.length > 0).length;
  const applied: AppliedTrait[] = [];
  for (const r of reached) {
    const handler = r.trait.key ? HANDLERS[r.trait.key] : undefined;
    const text = levelText(r.trait, r.tier);
    if (handler && text) {
      const members = units.map((u, i) => (u.champ.traits.includes(r.trait.name) ? i : -1)).filter((i) => i >= 0);
      handler({ text, tier: r.tier, members, all: units.length, units, activeCount, mods });
    }
    applied.push({ ...r, simulated: !!handler && !!text });
  }
  return { mods, applied: applied.sort((x, y) => Number(y.simulated) - Number(x.simulated) || y.count - x.count) };
}
