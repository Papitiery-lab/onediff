/** La Forge, the single screen where a build is made: what it remembers and the rules behind its buttons. Pure, so the tests use the same code. */
import { addLock } from "./locks";
import { FULL_MAGE, pointWeight, type MageOptions } from "./mage";
import { CAPS, cleanExo, newBuild, SLOT_IDS, STAT_BY_ID, STAT_GROUPS, withExo, type Build, type ClassInfo, type Computed, type Item, type SlotId } from "./model";
import type { PassiveOptions } from "./passives";
import { distributePoints, scoreStats, type Objective, type PointsPlan, type SolvedBuild } from "./solver";

export const EFFORT = { fast: [80, 60], normal: [150, 120], deep: [300, 200] } as const;
export type Effort = keyof typeof EFFORT;
export const FAMILIES = ["legendary", "prysma", "trophy"] as const;
export type Family = (typeof FAMILIES)[number];
export type Options = { mage: MageOptions; passives: PassiveOptions };
export type Draft = {
  build: Build;
  /** Places the search must not touch. */
  kept: SlotId[];
  /** How points are spent by themselves; null when the player typed them. */
  plan: PointsPlan | null;
  /** The elements played besides the main one, in the order chosen. The points all go to the main one. */
  extra: PointsPlan["element"][];
  /** For a stat to raise, `weight` is its importance, from 1 to 3. */
  objectives: Objective[];
  options: Options;
  banned: number[];
  /** Whole families the search leaves out, and the Dofus the player does not own. Both follow the player from one build to the next. */
  avoid: Family[];
  missing: number[];
  effort: Effort;
};

export const STAT_CHOICES = ["surv", ...STAT_GROUPS.flatMap((g) => g.keys)];
export const goal = (stat: string, value: number, strict = true): Objective => ({ stat, mode: "atLeast", value, weight: 1, strict });
export const raise = (stat: string, weight: number): Objective => ({ stat, mode: "maximize", value: 0, weight, strict: false });
/** The most a goal can ask for: gear gives no more than 12 AP and 6 MP. */
export const mostOf = (stat: string): number | undefined => (stat === "ap" || stat === "mp" ? CAPS[stat] : undefined);
/** How many goals with a number are reached. A stat to raise has no end: it never counts. */
export function tally(objectives: Objective[], stats: Record<string, number>): { n: number; of: number } {
  const of = objectives.filter((o) => o.mode === "atLeast").length;
  return { n: of - scoreStats(stats, objectives).unmet.length, of };
}
/** What the gear gives, then what a worn Dofus adds in a fight. Null when it adds nothing. */
export function inFight(stats: Record<string, number>, gear: Computed["gear"], stat: string): [number, number] | null {
  const from = (gear as Record<string, number>)[stat];
  return from != null && stats[stat] > from ? [from, stats[stat] - from] : null;
}
const EL_DMG = { str: "dmgEarth", int: "dmgFire", cha: "dmgWater", agi: "dmgAir" } as const;
export const PRESETS = ["damage", "mobile", "tank", "support", "empty"] as const;
export type Preset = (typeof PRESETS)[number];
type El = PointsPlan["element"];
/** Starting points for the usual PvP goals: a player edits them. The first element leads, the others weigh a little less. */
export function preset(id: Preset, first: El | El[]): Objective[] {
  const els = [first].flat();
  const each = (w: number, flat = true) => els.flatMap((el, i) => { const n = Math.max(1, i ? w - 1 : w); return flat ? [raise(el, n), raise(EL_DMG[el], n)] : [raise(el, n)]; });
  // What makes a hit: the element, Power that counts like it, and the flat damage.
  const hit = (w: number) => [...each(w), raise("power", w), raise("dmg", w)];
  if (id === "empty") return [];
  if (id === "mobile") return [goal("ap", 11), goal("mp", 6), raise("surv", 2), ...hit(1), goal("range", 3, false)];
  if (id === "tank") return [goal("ap", 10), goal("mp", 5), raise("surv", 3), ...(els.length > 1 ? each(1, false) : [])];
  // A heal grows with its element and with the flat heals.
  if (id === "support") return [goal("ap", 11), goal("mp", 6), goal("range", 3, false), raise("heal", 3), raise("surv", 2), ...each(2, false)];
  return [goal("ap", 11), goal("mp", 5), ...hit(2), raise("crit", 2), raise("surv", 1), goal("range", 3, false)];
}
/** The starting point the goals still match, or null once the player changed one. */
export const presetOf = (d: Pick<Draft, "build" | "plan" | "extra" | "objectives">): Preset | null => PRESETS.find((p) => JSON.stringify(preset(p, elementsOf(d))) === JSON.stringify(d.objectives)) ?? null;
export const DEFAULT_OPTIONS: Options = { mage: FULL_MAGE, passives: { dofus: true, legendary: false, stacks: {} } };
export const freshDraft = (id: string): Draft => ({ build: { ...newBuild(id), name: "" }, kept: [], plan: { element: "int", vit: 100 }, extra: [], objectives: [], options: DEFAULT_OPTIONS, banned: [], avoid: [], missing: [], effort: "normal" });

/** The class is chosen: a first style is filled in when the player has not set any goal yet. Nothing is before. */
export function withClass(d: Draft, cls: string): Draft {
  return { ...d, build: { ...d.build, cls }, objectives: cls && !d.objectives.length ? preset("mobile", elementsOf(d)) : d.objectives };
}
/** Another class on a build already started: the proposals were made for the old one, so only the kept pieces stay, under a new id that leaves a saved build alone. */
export function changeClass(d: Draft, cls: string, id: string): Draft {
  if (cls === d.build.cls) return d;
  if (!d.build.cls) return withClass(d, cls);
  const left = SLOT_IDS.filter((s) => d.build.slots[s] != null && !d.kept.includes(s)).reduce(remove, d);
  return withClass({ ...left, build: { ...left.build, id, name: "", spells: undefined } }, cls);
}
/** The element the points go to: the one chosen, or the highest typed by hand. */
export const elementOf = (d: Pick<Draft, "build" | "plan">): PointsPlan["element"] => d.plan?.element ?? topElement(d.build.points);
/** Every element played, the main one first. */
export const elementsOf = (d: Pick<Draft, "build" | "plan" | "extra">): El[] => { const main = elementOf(d); return [main, ...d.extra.filter((x) => x !== main)]; };
/** Adds an element at the end, or takes it out; the last one stays. Goals left as a starting point are written again, goals changed by hand only gain or lose that element. */
export function toggleElement(d: Draft, el: El): Draft {
  const els = elementsOf(d);
  const next = els.includes(el) ? els.filter((x) => x !== el) : [...els, el];
  if (!next.length) return d;
  const from = presetOf(d);
  const base = next[0] === els[0] ? d : { ...d, plan: { element: next[0], vit: d.plan?.vit ?? (d.build.points.vit || 0) } };
  const out = { ...base, extra: next.slice(1) };
  if (from) return { ...out, objectives: preset(from, next) };
  if (!els.includes(el)) {
    const lead = d.objectives.find((o) => o.stat === els[0]);
    return lead && !d.objectives.some((o) => o.stat === el) ? { ...out, objectives: [...d.objectives, raise(el, lead.mode === "maximize" ? Math.max(1, lead.weight - 1) : 1)] } : out;
  }
  return { ...out, objectives: d.objectives.filter((o) => o.stat !== el && o.stat !== EL_DMG[el]) };
}
/** An empty build that keeps what the player said about themselves: their settings, what they leave out and the Dofus they miss. */
export const nextDraft = (d: Draft, id: string): Draft => ({ ...freshDraft(id), options: d.options, effort: d.effort, banned: d.banned, avoid: d.avoid, missing: d.missing });
/** "Nouveau build": nothing worn, no class and no goal, under a new id that leaves a saved build alone. The level and the settings stay. */
export const blankDraft = (d: Draft, id: string): Draft => { const n = nextDraft(d, id); return { ...n, build: { ...n.build, level: d.build.level, sex: d.build.sex } }; };
/** Something was started here: a class, an item or a goal. */
export const started = (d: Draft): boolean => !!d.build.cls || Object.keys(d.build.slots).length > 0 || d.objectives.length > 0;

/** One point of a stat against another: without it, "+1 AP" would weigh as much as "+1 Vitality". */
const ID_OF = Object.fromEntries(Object.entries(STAT_BY_ID).map(([id, k]) => [k, Number(id)]));
/** Damage stats follow the damage formula, not the magecraft scale: on a spell of about 35 base damage, one flat damage hits like three points of the element. A heal follows the same formula. */
const HIT: Record<string, number> = { surv: 0.2, finalDmg: 15, power: 1, dmg: 3, dmgNeutral: 3, dmgEarth: 3, dmgFire: 3, dmgWater: 3, dmgAir: 3, crit: 3, critDmg: 1, heal: 3 };
const scale = (stat: string) => HIT[stat] ?? pointWeight(ID_OF[stat] ?? 0);
/** Nobody trades range or critical chance below a bare character: counted even when the player does not ask. */
const FLOORS: Objective[] = ["range", "crit"].map((k) => ({ ...goal(k, 0, false), weight: 50 }));
export const weighed = (list: Objective[]): Objective[] => [...list.map((o) => ({ ...o, weight: o.weight * scale(o.stat) })), ...FLOORS.filter((f) => !list.some((o) => o.stat === f.stat))];

/** How many places the search fills: a pet and a mount share one. */
export const PLACES = 16;
/** A build opened to be looked at or made better. A complete one keeps nothing: every place locked would leave nothing to search. One still being made keeps its pieces. */
export function openedAs(d: Draft, b: Build, cls?: ClassInfo): Draft {
  const worn = SLOT_IDS.filter((s) => b.slots[s] != null);
  return { ...d, build: b, kept: worn.length >= PLACES ? [] : worn, plan: planOf(b, cls) };
}
/** With every place kept, only the magecraft is left to search. What was typed by hand stays, all the rest is put back to be chosen again. */
export function toMage(b: Build): Build {
  const only = <T,>(m: Partial<Record<SlotId, T>> | undefined) => Object.fromEntries(Object.entries(m ?? {}).filter(([s]) => b.hand?.[s as SlotId])) as Partial<Record<SlotId, T>>;
  return { ...b, exo: only(b.exo), rune: only(b.rune), draco: only(b.draco) };
}
/** Types the value of one line of a piece; null puts the line back as La Forge counts it. */
export function typed(hand: Build["hand"], s: SlotId, id: number, n: number | null): Build["hand"] {
  const rest = (hand?.[s] ?? []).filter((x) => x[0] !== id);
  const list = n === null ? rest : [...rest, [id, n] as [number, number]];
  const next = { ...without(hand, s) };
  return list.length ? { ...next, [s]: list } : Object.keys(next).length ? next : undefined;
}

export const pointsOf = (d: Pick<Draft, "build" | "plan">, cls?: ClassInfo) => (d.plan ? distributePoints(d.build.level, cls, d.plan) : d.build.points);
const topElement = (p: Build["points"]) => (["int", "str", "cha", "agi"] as const).reduce((a, k) => ((p[k] || 0) > (p[a] || 0) ? k : a));
/** The plan that gives exactly the points of a saved build, or null: they were typed by hand. */
export function planOf(b: Build, cls?: ClassInfo): PointsPlan | null {
  const element = topElement(b.points);
  const plan = { element, vit: b.points.vit || 0 };
  const p = distributePoints(b.level, cls, plan);
  return (Object.keys(p) as (keyof typeof p)[]).every((k) => p[k] === (b.points[k] || 0)) ? plan : null;
}

const without = <T,>(m: Partial<Record<SlotId, T>> | undefined, s: SlotId) => (m ? (Object.fromEntries(Object.entries(m).filter(([k]) => k !== s)) as Partial<Record<SlotId, T>>) : m);
const strip = (b: Build, s: SlotId): Build => ({ ...b, slots: without(b.slots, s) ?? {}, exo: withExo(b.exo, s, null), rune: without(b.rune, s), draco: without(b.draco, s), hand: without(b.hand, s), ...(s === "weapon" ? { forged: undefined } : {}) });

/** Puts an item on its place, kept. With no place named it goes to a free one, or over a piece that was only proposed. Null when every place it fits is kept. */
export function place<D extends Pick<Draft, "build" | "kept" | "banned"> & { missing?: number[] }>(d: D, item: Item, at?: SlotId): D | null {
  const worn = Object.fromEntries(Object.entries(d.build.slots).filter(([, id]) => id != null)) as Draft["build"]["slots"];
  const mine = Object.fromEntries(d.kept.filter((s) => worn[s] != null).map((s) => [s, worn[s]])) as Draft["build"]["slots"];
  const already = SLOT_IDS.find((s) => worn[s] === item.i);
  const r = already && !at ? { slot: already } : (addLock(worn, item, at) ?? addLock(mine, item, at));
  if (!r) return null;
  const { slot } = r;
  let build = d.build;
  if (already && already !== slot) build = strip(build, already);
  if (worn[slot] !== item.i) build = strip(build, slot);
  if (slot === "pet") build = strip(build, "mount");
  if (slot === "mount") build = strip(build, "pet");
  build = { ...build, slots: { ...build.slots, [slot]: item.i } };
  return { ...d, build, kept: [...new Set([...d.kept, slot])].filter((s) => build.slots[s] != null), banned: d.banned.filter((x) => x !== item.i), ...(d.missing ? { missing: d.missing.filter((x) => x !== item.i) } : {}) };
}
export const remove = <D extends Pick<Draft, "build" | "kept">>(d: D, s: SlotId): D => ({ ...d, build: strip(d.build, s), kept: d.kept.filter((x) => x !== s) });
/** Keeps a piece, or lets the search change it. */
export const toggleKeep = (d: Draft, s: SlotId): Draft => ({ ...d, kept: d.kept.includes(s) ? d.kept.filter((x) => x !== s) : [...d.kept, s] });

export const wear = (b: Build, r: SolvedBuild): Build => ({ ...b, slots: r.slots, exo: r.exo, rune: r.rune, draco: r.draco, hand: r.hand, forged: r.slots.weapon === b.slots.weapon ? b.forged : undefined });
const same = (a: Build["slots"], b: Build["slots"]) => SLOT_IDS.every((s) => (a[s] ?? null) === (b[s] ?? null));
/** What anyone gains from, whatever the class and the element. */
const ALWAYS = ["ap", "mp", "range", "vit", "crit", "power", "dmg", "finalDmg", "resNeutral", "resEarth", "resFire", "resWater", "resAir", "meleeRes", "rangedRes", "lock", "flee"];
/** What this build gives more of than that one: the two gains worth the most, among those that serve anyone and those the player asked for. */
export function strongPoints(r: Pick<SolvedBuild, "stats">, than: Pick<SolvedBuild, "stats">[], asked: string[] = []): { stat: string; more: number }[] {
  const mean = (k: string) => than.reduce((n, x) => n + (x.stats[k] ?? 0), 0) / Math.max(1, than.length);
  return STAT_CHOICES.filter((k) => ALWAYS.includes(k) || (k !== "surv" && asked.includes(k))).map((stat) => ({ stat, more: Math.round((r.stats[stat] ?? 0) - mean(stat)) })).filter((x) => x.more > 0).sort((a, b) => b.more * scale(b.stat) - a.more * scale(a.stat)).slice(0, 2);
}
/** The proposals that still hold every kept piece, and which of them is worn (-1: none, the player changed something). */
export function browse(results: SolvedBuild[], d: Pick<Draft, "build" | "kept">): { list: SolvedBuild[]; at: number } {
  const list = results.filter((r) => d.kept.every((s) => r.slots[s] === d.build.slots[s]));
  return { list, at: list.findIndex((r) => same(r.slots, d.build.slots)) };
}

const OLD_MOBILE = JSON.stringify([goal("ap", 11), goal("mp", 6), raise("surv", 2), raise("int", 1)]);
/** A draft read back from the browser: a field from an older version falls back to its default. */
export function readDraft(raw: string | null, id: string): Draft | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<Draft>;
    if (!p.build || typeof p.build.slots !== "object") return null;
    const d = freshDraft(id);
    const o = p.options;
    // Older versions filled goals in before any class was chosen.
    if (!p.build.cls && JSON.stringify(p.objectives) === OLD_MOBILE) p.objectives = [];
    return {
      ...d, ...p, build: { ...d.build, ...p.build, exo: cleanExo(p.build.exo) },
      extra: (p.extra ?? []).filter((x) => x in EL_DMG),
      avoid: (p.avoid ?? []).filter((x) => FAMILIES.includes(x)),
      kept: (p.kept ?? []).filter((s) => p.build!.slots[s] != null),
      objectives: Array.isArray(p.objectives) ? p.objectives.filter((x) => STAT_CHOICES.includes(x.stat)).map((x) => ({ ...x, value: Math.min(x.value, mostOf(x.stat) ?? x.value) })) : d.objectives,
      options: { mage: { ...d.options.mage, ...o?.mage, exo: { ...d.options.mage.exo, ...o?.mage?.exo } }, passives: { ...d.options.passives, ...o?.passives } },
    };
  } catch {
    return null;
  }
}
