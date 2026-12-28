/**
 * "Which class and spec should I play?" for WoW (Retail). Same method as the Dofus one: published OPINIONS (tier lists with date and
 * patch) are kept apart from 1DIFF's own ESTIMATES (difficulty, range, mobility, burst, style), and every score is relative to the
 * other specs. Raid tier lists are not read yet: the questionnaire says so.
 */
import { CLASS_SPECS } from "@/games/wow/classes";
import { FOREVER_SPECS } from "@/games/wow/forever-classes";

export type Spec = { cls: string; spec: string };
const specsOf = (m: Record<string, string[]>): Spec[] => Object.entries(m).flatMap(([cls, ss]) => ss.map((spec) => ({ cls, spec })));
export const SPECS: Spec[] = specsOf(CLASS_SPECS);
export const key = (s: Spec) => `${s.cls}|${s.spec}`;
export const specKey = (cls: string, spec: string) => `${cls}|${spec}`;

export const DIMS = ["pve", "pvp", "diff", "melee", "mobility", "burst", "role", "style"] as const;
export type Dim = (typeof DIMS)[number];
export type Weights = Record<Dim, number>;
export const OPINION_DIMS: Dim[] = ["pve", "pvp"];

export type Role = "tank" | "heal" | "dps";
export type Style = "pet" | "stealth" | "caster" | "bruiser" | "support";
export type Estimate = { cx: 1 | 2 | 3; melee: number; mobility: number; burst: number; role: Role; styles: Style[]; also?: Role[] };

type Tier = "S+" | "S" | "A+" | "A" | "B" | "C" | "D";
const POINTS: Record<Tier, number> = { "S+": 6, S: 5, "A+": 4.5, A: 4, B: 3, C: 2, D: 1 };
export type Source = { id: string; kind: "pve" | "pvp"; name: string; url: string; date: string; version: string; scope: string; tiers: Partial<Record<Tier, string[]>> };

const L = (s: string) => s.split(",").map((x) => x.trim());
/** Tier lists as read on 28/12/2026 (Midnight, patch 12.1.7 = season 2 unless stated). Specs missing from a list are not rated by it. */
export const SOURCES: Source[] = [
  {
    id: "iv-dps", kind: "pve", name: "Icy Veins, Mythic+ DPS", url: "https://www.icy-veins.com/wow/mythic-dps-tier-list", date: "2026-12-01", version: "12.1.7", scope: "dps",
    tiers: {
      "S+": L("Rogue|Subtlety,Shaman|Elemental,Rogue|Assassination,Mage|Arcane,Warrior|Arms"),
      S: L("Paladin|Retribution,Druid|Feral,Rogue|Outlaw,Monk|Windwalker"),
      "A+": L("Demon Hunter|Devourer,Demon Hunter|Havoc,Hunter|Beast Mastery,Warlock|Demonology,Death Knight|Frost"),
      A: L("Shaman|Enhancement,Warrior|Fury,Druid|Balance,Death Knight|Unholy,Hunter|Survival,Hunter|Marksmanship"),
      B: L("Priest|Shadow,Warlock|Affliction,Warlock|Destruction,Mage|Frost,Evoker|Devastation,Mage|Fire"),
      C: L("Evoker|Augmentation"),
    },
  },
  {
    id: "iv-tank", kind: "pve", name: "Icy Veins, Mythic+ tanks", url: "https://www.icy-veins.com/wow/mythic-tank-tier-list", date: "2026-12-01", version: "12.1.7", scope: "tank",
    tiers: { S: L("Death Knight|Blood,Druid|Guardian"), "A+": L("Monk|Brewmaster,Demon Hunter|Vengeance"), A: L("Paladin|Protection,Warrior|Protection") },
  },
  {
    id: "iv-heal", kind: "pve", name: "Icy Veins, Mythic+ healers", url: "https://icy-veins.com/wow/mythic-healer-tier-list", date: "2026-12-01", version: "12.1.7", scope: "heal",
    tiers: { S: L("Paladin|Holy,Shaman|Restoration"), "A+": L("Druid|Restoration"), A: L("Monk|Mistweaver,Evoker|Preservation"), B: L("Priest|Holy,Priest|Discipline") },
  },
  {
    id: "iv-pvp", kind: "pvp", name: "Icy Veins, PvP DPS (arena)", url: "https://www.icy-veins.com/wow/pvp-dps-tier-list", date: "2026-10-24", version: "12.1.7 (prédiction)", scope: "dps",
    tiers: {
      S: L("Warrior|Arms,Rogue|Assassination,Warlock|Affliction,Mage|Fire"),
      "A+": L("Paladin|Retribution,Demon Hunter|Havoc,Rogue|Subtlety,Druid|Feral,Monk|Windwalker,Death Knight|Unholy,Hunter|Beast Mastery,Druid|Balance"),
      A: L("Rogue|Outlaw,Warrior|Fury,Shaman|Enhancement,Shaman|Elemental,Demon Hunter|Devourer,Warlock|Destruction,Mage|Frost,Hunter|Marksmanship"),
      B: L("Hunter|Survival,Death Knight|Frost,Mage|Arcane,Evoker|Devastation,Priest|Shadow"),
      C: L("Warlock|Demonology,Evoker|Augmentation"),
    },
  },
  {
    id: "sc-shuffle", kind: "pvp", name: "Skill-Capped, Solo Shuffle", url: "https://www.skill-capped.com/wowarticles/tier-lists/solo-shuffle/", date: "2026-09-01", version: "12.1",  scope: "all",
    tiers: {
      S: L("Rogue|Assassination,Warrior|Arms,Paladin|Retribution,Mage|Frost,Mage|Fire,Hunter|Beast Mastery,Druid|Restoration,Evoker|Preservation,Priest|Discipline"),
      "A+": L("Hunter|Survival,Monk|Windwalker,Demon Hunter|Havoc,Warrior|Fury"),
      A: L("Rogue|Subtlety,Rogue|Outlaw,Shaman|Enhancement,Death Knight|Frost,Druid|Feral"),
      B: L("Death Knight|Unholy"),
    },
  },
];

/** A game's specs with their estimates and the tier lists read for it (Retail and WoW Forever are two games). */
export type Dataset = { id: "retail" | "forever"; specs: Spec[]; estimates: Record<string, Estimate>; sources: Source[] };

export const tierOf = (src: Source, k: string): Tier | undefined => (Object.keys(src.tiers) as Tier[]).find((t) => src.tiers[t]?.includes(k));
/** Average of the opinions of one kind (S+ = 6 ... D = 1), with how many sources rate the spec; null when none does. Tanks have no PvP list. */
export function opinion(k: string, kind: "pve" | "pvp", ds: Dataset = RETAIL): { score: number; n: number } | null {
  const pts = ds.sources.filter((s) => s.kind === kind).flatMap((s) => { const t = tierOf(s, k); return t ? [POINTS[t]] : []; });
  return pts.length ? { score: pts.reduce((a, b) => a + b, 0) / pts.length, n: pts.length } : null;
}

const E = (cx: 1 | 2 | 3, melee: number, mobility: number, burst: number, role: Role, ...styles: Style[]): Estimate => ({ cx, melee, mobility, burst, role, styles });
/** 1DIFF's reading of each spec (estimates). Difficulty follows Skill-Capped's PvP difficulty list for the 13 melee DPS it rates, our own reading for the rest. */
export const ESTIMATES: Record<string, Estimate> = {
  "Death Knight|Blood": E(2, 5, 2, 2, "tank", "bruiser"), "Death Knight|Frost": E(1, 5, 3, 4, "dps", "bruiser"), "Death Knight|Unholy": E(1, 5, 2, 3, "dps", "pet"),
  "Demon Hunter|Havoc": E(2, 5, 5, 4, "dps"), "Demon Hunter|Vengeance": E(2, 5, 4, 2, "tank", "bruiser"), "Demon Hunter|Devourer": E(2, 2, 4, 3, "dps", "caster"),
  "Druid|Balance": E(2, 1, 3, 3, "dps", "caster"), "Druid|Feral": E(3, 5, 4, 4, "dps", "stealth"), "Druid|Guardian": E(2, 5, 3, 2, "tank", "bruiser"), "Druid|Restoration": E(2, 1, 4, 1, "heal", "support"),
  "Evoker|Devastation": E(2, 2, 4, 3, "dps", "caster"), "Evoker|Preservation": E(2, 1, 4, 1, "heal", "support"), "Evoker|Augmentation": E(3, 2, 4, 2, "dps", "support"),
  "Hunter|Beast Mastery": E(1, 1, 4, 3, "dps", "pet"), "Hunter|Marksmanship": E(2, 1, 3, 4, "dps"), "Hunter|Survival": E(3, 5, 4, 3, "dps", "pet"),
  "Mage|Arcane": E(2, 1, 2, 4, "dps", "caster"), "Mage|Fire": E(2, 1, 3, 4, "dps", "caster"), "Mage|Frost": E(2, 1, 2, 3, "dps", "caster"),
  "Monk|Brewmaster": E(2, 5, 4, 2, "tank", "bruiser"), "Monk|Windwalker": E(2, 5, 5, 4, "dps"), "Monk|Mistweaver": E(2, 3, 4, 1, "heal", "support"),
  "Paladin|Holy": E(2, 2, 2, 1, "heal", "support"), "Paladin|Protection": E(1, 5, 2, 2, "tank", "bruiser"), "Paladin|Retribution": E(1, 5, 3, 4, "dps", "bruiser"),
  "Priest|Discipline": E(3, 1, 2, 2, "heal", "support"), "Priest|Holy": E(2, 1, 2, 1, "heal", "support"), "Priest|Shadow": E(2, 1, 2, 3, "dps", "caster"),
  "Rogue|Assassination": E(2, 5, 4, 4, "dps", "stealth"), "Rogue|Outlaw": E(2, 5, 4, 4, "dps", "stealth"), "Rogue|Subtlety": E(3, 5, 4, 4, "dps", "stealth"),
  "Shaman|Elemental": E(2, 1, 3, 3, "dps", "caster"), "Shaman|Enhancement": E(3, 5, 3, 4, "dps", "bruiser"), "Shaman|Restoration": E(2, 1, 3, 1, "heal", "support"),
  "Warlock|Affliction": E(2, 1, 2, 3, "dps", "caster", "pet"), "Warlock|Demonology": E(2, 1, 2, 3, "dps", "pet"), "Warlock|Destruction": E(2, 1, 2, 4, "dps", "caster"),
  "Warrior|Arms": E(1, 5, 3, 4, "dps", "bruiser"), "Warrior|Fury": E(1, 5, 3, 4, "dps", "bruiser"), "Warrior|Protection": E(1, 5, 2, 2, "tank", "bruiser"),
};

export type Effect = { w?: Partial<Weights>; level?: 1 | 2 | 3; melee?: 1 | -1; role?: Role | "any"; style?: Style; mobile?: boolean; goal?: "pve" | "pvp" | "both" };
export type Question = { id: string; answers: Effect[] };
/** The 20 questions; texts are in messages (WowSpecMatch.q_<id> and q_<id>_<n>). */
export const QUESTIONS: Question[] = [
  { id: "experience", answers: [{ level: 1, w: { diff: 3 } }, { level: 2, w: { diff: 2 } }, { level: 3, w: { diff: 1 } }, { level: 3 }] },
  { id: "goal", answers: [{ goal: "pve", w: { pve: 4 } }, { goal: "pvp", w: { pvp: 4 } }, { goal: "both", w: { pve: 2, pvp: 2 } }, { goal: "pve", w: { pve: 2 } }] },
  { id: "role", answers: [{ role: "dps", w: { role: 5 } }, { role: "tank", w: { role: 5 } }, { role: "heal", w: { role: 5 } }, { role: "any" }] },
  { id: "range", answers: [{ melee: 1, w: { melee: 4 } }, { melee: -1, w: { melee: 4 } }, { melee: 1, w: { melee: 1 } }, {}] },
  { id: "complexity", answers: [{ level: 1, w: { diff: 4 } }, { level: 2, w: { diff: 2 } }, { level: 3, w: { diff: 1 } }, { level: 3 }] },
  { id: "burst", answers: [{ w: { burst: 4 } }, { w: { burst: 2 } }, { w: { burst: 1 } }, {}] },
  { id: "mobility", answers: [{ mobile: true, w: { mobility: 4 } }, { w: { mobility: 2 } }, { w: { mobility: 1 } }, {}] },
  { id: "style", answers: [{ style: "pet", w: { style: 4 } }, { style: "stealth", w: { style: 4 } }, { style: "caster", w: { style: 4 } }, { style: "bruiser", w: { style: 4 } }] },
  { id: "support", answers: [{ style: "support", w: { style: 3 } }, { w: { role: 1 } }, { w: { burst: 1 } }, {}] },
  { id: "pvpformat", answers: [{ w: { pvp: 1 } }, { w: { pvp: 1 } }, { w: { pvp: 1 } }, {}] },
  { id: "pressure", answers: [{ w: { diff: 1, burst: 1 } }, { w: { mobility: 2 } }, { w: { role: 1 } }, {}] },
  { id: "meta", answers: [{ w: { pve: 3, pvp: 1 } }, { w: { pve: 1, pvp: 3 } }, { w: { pve: 1 } }, {}] },
  { id: "reroll", answers: [{ w: { diff: 1 } }, { w: { pve: 1, pvp: 1 } }, {}, {}] },
  { id: "time", answers: [{ level: 1, w: { diff: 2 } }, { w: { diff: 1 } }, { level: 3 }, { level: 3 }] },
  { id: "group", answers: [{ w: { pve: 2 } }, { w: { pve: 1 } }, { w: { pvp: 2 } }, {}] },
  { id: "damage", answers: [{ w: { burst: 3, melee: 1 } }, { w: { burst: 2 } }, { w: { burst: 1 } }, {}] },
  { id: "utility", answers: [{ w: { role: 1 } }, { w: { style: 2 } }, {}, {}] },
  { id: "regret", answers: [{ w: { pve: 2, pvp: 2 } }, { w: { burst: 3 } }, { w: { diff: 3 } }, { w: { mobility: 3 } }] },
  { id: "fun", answers: [{ w: { style: 2, burst: 1 } }, { w: { mobility: 2 } }, { w: { melee: 2 } }, {}] },
  { id: "sure", answers: [{ w: { pve: 1, pvp: 1 } }, { w: { pve: 2 } }, { w: { pvp: 2 } }, {}] },
];

export type Answers = Record<string, number>;
export type Profile = { weights: Weights; level: number; pref: -1 | 0 | 1; role: Role | "any"; style: Style | null; mobile: boolean; goal: "pve" | "pvp" | "both" };
const ZERO = (): Weights => ({ pve: 0, pvp: 0, diff: 0, melee: 0, mobility: 0, burst: 0, role: 0, style: 0 });

export function profileOf(a: Answers): Profile {
  const p: Profile = { weights: { ...ZERO(), pve: 1, pvp: 1, diff: 1 }, level: 2, pref: 0, role: "any", style: null, mobile: false, goal: "both" };
  for (const q of QUESTIONS) {
    const e = q.answers[a[q.id]];
    if (!e) continue;
    for (const d of DIMS) p.weights[d] += e.w?.[d] ?? 0;
    if (e.level) p.level = e.level;
    if (e.melee) p.pref = e.melee;
    if (e.role) p.role = e.role;
    if (e.style) p.style = e.style;
    if (e.mobile) p.mobile = true;
    if (e.goal) p.goal = e.goal;
  }
  if (p.role === "any") p.weights.role = 0;
  if (p.style === null) p.weights.style = 0;
  for (const d of DIMS) p.weights[d] = Math.min(p.weights[d], 6);
  // What the player says about themselves counts more than the published opinions, which all agree on the same few specs.
  for (const d of DIMS) p.weights[d] *= OPINION_DIMS.includes(d) ? 0.5 : 2.4;
  return p;
}

export function shares(w: Weights): Weights {
  const total = DIMS.reduce((s, d) => s + w[d], 0) || 1;
  const out = ZERO();
  let used = 0;
  const order = [...DIMS].sort((x, y) => w[y] - w[x]);
  for (const d of order) { out[d] = Math.round((100 * w[d]) / total); used += out[d]; }
  out[order[0]] += 100 - used;
  return out;
}

export const difficultyFit = (cx: number, target: number): number => (cx === target ? 5 : cx < target ? 4 - (target - cx - 1) : Math.max(1, 5 - 2 * (cx - target)));

const raw = (k: string, d: Dim, p: Profile, ds: Dataset): number | null => {
  const e = ds.estimates[k];
  switch (d) {
    case "pve": return opinion(k, "pve", ds)?.score ?? null;
    case "pvp": return opinion(k, "pvp", ds)?.score ?? null;
    case "diff": return difficultyFit(e.cx, p.level);
    case "melee": return p.pref < 0 ? 6 - e.melee : e.melee;
    case "mobility": return e.mobility;
    case "burst": return e.burst;
    case "role": return p.role === "any" ? null : e.role === p.role || e.also?.includes(p.role) ? 5 : 1;
    case "style": return p.style === null ? null : e.styles.includes(p.style) ? 5 : 1;
  }
};

export type Scored = { cls: string; spec: string; score: number; why: Dim[]; detail: Record<Dim, number | null>; n: number };

/** The specs scored for a player, best first. Each criterion is compared between specs (distance from the average) so a criterion on which all specs are alike does not decide. */
export function matchSpecs(weights: Weights, p: Omit<Profile, "weights">, ds: Dataset = RETAIL): Scored[] {
  const SPECS = ds.specs;
  const prof = { ...p, weights };
  const table = new Map(SPECS.map((s) => [key(s), Object.fromEntries(DIMS.map((d) => [d, raw(key(s), d, prof, ds)])) as Record<Dim, number | null>]));
  const stats = Object.fromEntries(DIMS.map((d) => {
    const vals = SPECS.map((s) => table.get(key(s))![d]).filter((x): x is number => x !== null);
    const mean = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    return [d, { mean, sd: Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (vals.length || 1)) || 1 }];
  })) as Record<Dim, { mean: number; sd: number }>;
  const norm = (d: Dim, v: number) => 3 + Math.max(-2, Math.min(2, (v - stats[d].mean) / stats[d].sd));
  const out: Scored[] = SPECS.map((s) => {
    const detail = table.get(key(s))!;
    let sum = 0, wsum = 0;
    const gain: [Dim, number][] = [];
    for (const d of DIMS) {
      const v = detail[d];
      // A spec no list rates on a criterion (tanks have no PvP list) gets the lowest mark when the player wants that content.
      const val = v === null && OPINION_DIMS.includes(d) ? 1 : v;
      if (val === null || weights[d] <= 0) continue;
      const n = norm(d, val);
      sum += weights[d] * n; wsum += weights[d];
      gain.push([d, weights[d] * (n - 3)]);
    }
    const n = (opinion(key(s), "pve", ds)?.n ?? 0) + (opinion(key(s), "pvp", ds)?.n ?? 0);
    return { ...s, score: Math.round((wsum ? sum / wsum : 0) * 100) / 100, detail, n, why: gain.filter(([, g]) => g > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d]) => d) };
  });
  return out.sort((a, b) => b.score - a.score || a.spec.localeCompare(b.spec));
}
export const effectiveWeights = (p: Profile): Weights => shares(p.weights);

export const RETAIL: Dataset = { id: "retail", specs: SPECS, estimates: ESTIMATES, sources: SOURCES };

/** WoW Forever (Classic-era talent trees). Estimates reuse the Retail reading of each spec, with difficulty by class from Skill-Capped's Forever list. */
const FOREVER_CX: Record<string, 1 | 2 | 3> = { Druid: 3, Rogue: 3, Mage: 3, Paladin: 2, Priest: 2, Shaman: 2, Warlock: 2, Warrior: 2, Hunter: 1 };
const FOREVER_ALIAS: Record<string, string> = { Combat: "Outlaw" };
const FOREVER_SPECS_LIST = specsOf(FOREVER_SPECS);
const FOREVER_ESTIMATES: Record<string, Estimate> = Object.fromEntries(
  FOREVER_SPECS_LIST.map((s) => {
    const base = ESTIMATES[`${s.cls}|${FOREVER_ALIAS[s.spec] ?? s.spec}`];
    const e: Estimate = { ...base, cx: FOREVER_CX[s.cls] ?? base.cx };
    // A Feral druid is a cat in damage and a bear as tank: both roles count.
    if (key(s) === "Druid|Feral") { e.also = ["tank"]; }
    return [key(s), e];
  }),
);
const classTier = (m: Record<string, string>): Record<string, string[]> => {
  const out: Record<string, string[]> = {};
  for (const [cls, t] of Object.entries(m)) (out[t] ??= []).push(...(FOREVER_SPECS[cls] ?? []).map((sp) => `${cls}|${sp}`));
  return out;
};
export const FOREVER_SOURCES: Source[] = [
  {
    id: "ax-dps", kind: "pve", name: "Axeetech, raid DPS", url: "https://axeetech.com/wow-forever-dps-healer-tank-tier-list/", date: "2026-12-24", version: "Forever, raids de décembre", scope: "dps",
    tiers: {
      S: L("Rogue|Subtlety"),
      A: L("Shaman|Enhancement,Warrior|Fury,Warlock|Affliction,Rogue|Assassination,Mage|Arcane,Hunter|Marksmanship,Paladin|Retribution"),
      B: L("Rogue|Combat,Druid|Feral,Hunter|Survival,Warrior|Arms,Hunter|Beast Mastery,Warlock|Demonology,Mage|Fire"),
      C: L("Priest|Shadow,Shaman|Elemental,Druid|Balance,Warlock|Destruction,Mage|Frost"),
    },
  },
  { id: "ax-heal", kind: "pve", name: "Axeetech, raid soigneurs", url: "https://axeetech.com/wow-forever-dps-healer-tank-tier-list/", date: "2026-12-24", version: "Forever, raids de décembre", scope: "heal", tiers: { S: L("Druid|Restoration"), A: L("Priest|Holy,Shaman|Restoration"), C: L("Priest|Discipline,Paladin|Holy") } },
  { id: "ax-tank", kind: "pve", name: "Axeetech, raid tanks", url: "https://axeetech.com/wow-forever-dps-healer-tank-tier-list/", date: "2026-12-24", version: "Forever, raids de décembre", scope: "tank", tiers: { S: L("Druid|Feral"), A: L("Warrior|Protection"), B: L("Paladin|Protection") } },
  {
    id: "sc-pvp", kind: "pvp", name: "Skill-Capped, PvP (par classe)", url: "https://www.skill-capped.com/wowarticles/forever/tier-lists/forever-pvp/", date: "2026-11-30", version: "lancement 1.0", scope: "all",
    tiers: classTier({ Rogue: "S", Warlock: "S", Hunter: "S", Priest: "S", Mage: "A", Druid: "A", Paladin: "B", Shaman: "B", Warrior: "C" }),
  },
];
export const FOREVER: Dataset = { id: "forever", specs: FOREVER_SPECS_LIST, estimates: FOREVER_ESTIMATES, sources: FOREVER_SOURCES };
export const DATASETS: Record<string, Dataset> = { retail: RETAIL, forever: FOREVER };
