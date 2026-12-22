import { civLabel } from "../aoe4world/labels";
import { ageName } from "../data/ages";
import { DATA_CIVS } from "../data/civs";
import type { QuizCosts, QuizFacts, QuizItem, QuizLevel, QuizQuestion, QuizUnit } from "./types";

/**
 * The AoE IV quiz (Martin, 22/12): 4-answer questions generated from the game data, so they follow the patches.
 * Pure: the same facts give the same questions (same ids, same answer order), on the server and in the tests.
 * Wrong answers are real values of other units or buildings close to the right one, so they stay credible.
 */

export type Lang = "fr" | "en";

/** FNV-1a: a stable number for a text (question ids, the day's seed). */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded random generator. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const RES = ["food", "wood", "gold", "stone", "oliveoil"] as const;
const TEXTS = {
  fr: {
    res: { food: "nourriture", wood: "bois", gold: "or", stone: "pierre", oliveoil: "huile d'olive" },
    cost: "quel coût ?",
    train: "quel temps de formation ?",
    build: "quel temps de construction ?",
    research: "quel temps de recherche ?",
    hp: "combien de points de vie ?",
    damage: (type: string) => (type === "ranged" ? "combien de dégâts par tir ?" : "combien de dégâts par coup ?"),
    armor: (type: string) => (type === "ranged" ? "quelle armure à distance ?" : "quelle armure de mêlée ?"),
    range: "quelle portée ?",
    bonus: (cls: string) => `combien de dégâts en plus contre ${cls} ?`,
    civ: "quelle civilisation y a accès ?",
    ageUp: (age: number) => `passage à l'${ageName(age, "fr").toLowerCase()}`,
    hpUnit: "PV",
    tiles: (n: string) => `${n} cases`,
    melee: "mêlée",
    ranged: "distance",
    armorShort: "armure",
    dmg: "dégâts",
    free: "gratuit",
    classes: {
      cavalry: "la cavalerie",
      siege: "les engins de siège",
      ranged: "les unités à distance",
      "war elephant": "les éléphants de guerre",
      "light melee infantry": "l'infanterie légère de mêlée",
      heavy: "les unités lourdes",
      scout: "les éclaireurs",
      building: "les bâtiments",
      infantry: "l'infanterie",
      "light gunpowder": "les unités à poudre légères",
      ship: "les navires",
    } as Record<string, string>,
  },
  en: {
    res: { food: "food", wood: "wood", gold: "gold", stone: "stone", oliveoil: "olive oil" },
    cost: "what does it cost?",
    train: "how long to train?",
    build: "how long to build?",
    research: "how long to research?",
    hp: "how many hit points?",
    damage: (type: string) => (type === "ranged" ? "how much damage per shot?" : "how much damage per hit?"),
    armor: (type: string) => (type === "ranged" ? "how much ranged armor?" : "how much melee armor?"),
    range: "what range?",
    bonus: (cls: string) => `how much bonus damage against ${cls}?`,
    civ: "which civilization has it?",
    ageUp: (age: number) => `advance to the ${ageName(age, "en")}`,
    hpUnit: "HP",
    tiles: (n: string) => `${n} tiles`,
    melee: "melee",
    ranged: "ranged",
    armorShort: "armor",
    dmg: "damage",
    free: "free",
    classes: {
      cavalry: "cavalry",
      siege: "siege",
      ranged: "ranged units",
      "war elephant": "war elephants",
      "light melee infantry": "light melee infantry",
      heavy: "heavy units",
      scout: "scouts",
      building: "buildings",
      infantry: "infantry",
      "light gunpowder": "light gunpowder units",
      ship: "ships",
    } as Record<string, string>,
  },
};

const num = (n: number, lang: Lang) => n.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 1 });
const civName = (code: string, lang: Lang) => civLabel(DATA_CIVS[code] ?? code, lang);
const costKey = (c: QuizCosts) => RES.map((r) => c[r]).join("/");
const hasCost = (c: QuizCosts) => RES.some((r) => c[r] > 0);

export function formatCost(c: QuizCosts, lang: Lang): string {
  const parts = RES.filter((r) => c[r] > 0).map((r) => `${num(c[r], lang)} ${TEXTS[lang].res[r]}`);
  return parts.length ? parts.join(" + ") : TEXTS[lang].free;
}

/** Round to a step that looks like the game's numbers (5, 10, 25…). */
function niceStep(v: number): number {
  const raw = Math.max(Math.abs(v) * 0.15, 1);
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Three wrong numbers: real values near the right one first, then made-up ones a step away. */
export function numericDistractors(value: number, pool: number[], rand: () => number, exclude: number[] = []): number[] {
  const near = [...new Set(pool)]
    .filter((x) => x !== value && x > 0 && !exclude.includes(x) && x >= value * 0.4 && x <= value * 2.5)
    .sort((a, b) => Math.abs(Math.log(a / value)) - Math.abs(Math.log(b / value)))
    .slice(0, 6);
  const picked = shuffle(near, rand).slice(0, 3);
  const step = niceStep(value);
  for (let k = 1; picked.length < 3 && k < 20; k++) {
    for (const x of [value + k * step, value - k * step]) if (picked.length < 3 && x > 0 && x !== value && !picked.includes(x) && !exclude.includes(x)) picked.push(x);
  }
  return picked;
}

/** Three wrong costs: real costs of other things close to the total, same resources first, then the right one scaled. */
export function costDistractors(value: QuizCosts, pool: QuizCosts[], rand: () => number, exclude: QuizCosts[] = []): QuizCosts[] {
  const total = RES.reduce((s, r) => s + value[r], 0);
  const sig = (c: QuizCosts) => RES.map((r) => (c[r] > 0 ? 1 : 0)).join("");
  const seen = new Set([costKey(value), ...exclude.map(costKey)]);
  const near: QuizCosts[] = [];
  for (const c of pool) {
    const t = RES.reduce((s, r) => s + c[r], 0);
    if (!hasCost(c) || seen.has(costKey(c)) || sig(c) !== sig(value) || t < total * 0.4 || t > total * 2.5) continue;
    seen.add(costKey(c));
    near.push(c);
  }
  near.sort((a, b) =>
    Math.abs(Math.log(RES.reduce((s, r) => s + a[r], 0) / total)) - Math.abs(Math.log(RES.reduce((s, r) => s + b[r], 0) / total)));
  const picked = shuffle(near.slice(0, 6), rand).slice(0, 3);
  for (const f of [1.5, 0.5, 2, 1.25, 0.75, 3]) {
    if (picked.length >= 3) break;
    const c = { ...value };
    for (const r of RES) c[r] = Math.max(Math.round((value[r] * f) / 5) * 5, value[r] > 0 ? 5 : 0);
    if (!seen.has(costKey(c))) {
      seen.add(costKey(c));
      picked.push(c);
    }
  }
  return picked;
}

/** Groups the civilizations by the value they get: one group means the question does not depend on the civ. */
function byValue<V>(entries: { civs: string[]; value: V }[], key: (v: V) => string): { civs: string[]; value: V }[] {
  const out = new Map<string, { civs: string[]; value: V }>();
  const taken = new Set<string>();
  for (const e of entries) {
    const civs = e.civs.filter((c) => !taken.has(c));
    if (!civs.length) continue;
    civs.forEach((c) => taken.add(c));
    const k = key(e.value);
    const g = out.get(k);
    if (g) g.civs.push(...civs);
    else out.set(k, { civs: [...civs], value: e.value });
  }
  return [...out.values()].sort((a, b) => b.civs.length - a.civs.length);
}

/**
 * Whether a group's question names its civilization: not when every civ has the same value, nor for the "standard"
 * value most civs share (the biggest group, with more civs than all the others together).
 */
const namesCiv = (groups: { civs: string[] }[], i: number) =>
  groups.length > 1 && !(i === 0 && groups[0].civs.length > groups.slice(1).reduce((s, g) => s + g.civs.length, 0));

type Draft = {
  id: string;
  level: QuizLevel;
  civs: string[];
  question: string;
  right: string;
  wrong: string[];
  explain: string;
  icon?: string;
};

function finish(d: Draft): QuizQuestion | null {
  const wrong = [...new Set(d.wrong.filter((w) => w !== d.right))].slice(0, 3);
  if (wrong.length < 3) return null;
  const answers = shuffle([d.right, ...wrong], seeded(hash(d.id)));
  return { id: d.id, level: d.level, civs: d.civs, question: d.question, answers, correct: answers.indexOf(d.right), explain: d.explain, icon: d.icon };
}

const primary = (u: QuizUnit) => u.weapons.find((w) => w.damage > 0);

function unitCard(u: QuizUnit, lang: Lang): string {
  const t = TEXTS[lang];
  const name = lang === "en" ? u.nameEn : u.name;
  const w = primary(u);
  const parts = [`${num(u.hp, lang)} ${t.hpUnit}`];
  if (w) parts.push(`${num(w.damage, lang)} ${t.dmg} (${w.type === "ranged" ? t.ranged : t.melee})`);
  parts.push(`${t.armorShort} ${u.armor.melee}/${u.armor.ranged}`, formatCost(u.costs, lang), `${num(u.costs.time, lang)} s`);
  return `${name} · ${ageName(u.age, lang)} : ${parts.join(", ")}.`.replace(" :", lang === "en" ? ":" : " :");
}

function itemCard(it: QuizItem, lang: Lang): string {
  const t = TEXTS[lang];
  const name = lang === "en" ? it.nameEn : it.name;
  const parts = [formatCost(it.costs, lang), `${num(it.costs.time, lang)} s`];
  if (it.hp) parts.push(`${num(it.hp, lang)} ${t.hpUnit}`);
  return `${name}${lang === "en" ? ":" : " :"} ${parts.join(", ")}.`;
}

/** Every question the data allows, in one language. */
export function generateQuestions(facts: QuizFacts, lang: Lang): QuizQuestion[] {
  const t = TEXTS[lang];
  const out: QuizQuestion[] = [];
  const add = (d: Draft) => {
    const q = finish(d);
    if (q) out.push(q);
  };
  const ask = (subject: string, what: string) => `${subject}${lang === "en" ? ":" : " :"} ${what}`;
  const allCivs = Object.keys(DATA_CIVS);

  // ---- Units ----
  const units = facts.units.filter((u) => u.civs.some((c) => c in DATA_CIVS));
  const bases = new Map<string, QuizUnit[]>();
  for (const u of units) bases.set(u.baseId, [...(bases.get(u.baseId) ?? []), u]);
  const civCount = (vs: { civs: string[] }[]) => new Set(vs.flatMap((v) => v.civs)).size;
  const pools = {
    hp: units.map((u) => u.hp),
    damage: units.map((u) => primary(u)?.damage ?? 0),
    armor: units.flatMap((u) => [u.armor.melee, u.armor.ranged]),
    range: units.map((u) => primary(u)?.range ?? 0),
    bonus: units.flatMap((u) => primary(u)?.mods.map((m) => m.value) ?? []),
    time: [...units.map((u) => u.costs.time), ...facts.items.map((i) => i.costs.time)],
    costs: units.map((u) => u.costs),
  };
  const subject = (u: QuizUnit, civs: string[] | null, withAge: boolean) => {
    const name = lang === "en" ? u.nameEn : u.name;
    const civ = civs ? ` (${civName(civs[0], lang)})` : "";
    return `${name}${civ}${withAge ? ` · ${ageName(u.age, lang)}` : ""}`;
  };

  for (const [baseId, vs] of bases) {
    const common = civCount(vs) >= 10;
    const isVillager = baseId === "villager";
    const combat = vs.some((v) => primary(v));
    // Cost and training time: the first age each civ has the unit.
    const first = [...vs].sort((a, b) => a.age - b.age);
    for (const fam of ["cost", "train"] as const) {
      const groups = fam === "cost"
        ? byValue(first.map((v) => ({ civs: v.civs, value: v })), (v) => costKey(v.costs))
        : byValue(first.map((v) => ({ civs: v.civs, value: v })), (v) => String(v.costs.time));
      for (const [gi, g] of groups.entries()) {
        const u = g.value;
        if (fam === "cost" ? !hasCost(u.costs) : !u.costs.time) continue;
        const civs = namesCiv(groups, gi) ? g.civs : null;
        const others = groups.filter((x) => x !== g).map((x) => x.value);
        const rand = seeded(hash(`${fam}:${baseId}:${g.civs.join(",")}`));
        const level: QuizLevel = civs ? (common ? 2 : 3) : isVillager || (common && u.age <= 2) ? 1 : common ? 2 : 3;
        add({
          id: `${fam}:${baseId}:${civs ? [...civs].sort().join(",") : "all"}`,
          level,
          civs: g.civs,
          question: ask(subject(u, civs, false), fam === "cost" ? t.cost : t.train),
          right: fam === "cost" ? formatCost(u.costs, lang) : `${num(u.costs.time, lang)} s`,
          wrong: fam === "cost"
            ? costDistractors(u.costs, pools.costs, rand, others.map((o) => o.costs)).map((c) => formatCost(c, lang))
            : numericDistractors(u.costs.time, pools.time, rand, others.map((o) => o.costs.time)).map((x) => `${num(x, lang)} s`),
          explain: unitCard(u, lang),
          icon: u.icon,
        });
      }
    }
    if (!combat) continue;
    // Stats by age.
    const ages = [...new Set(vs.map((v) => v.age))].sort();
    for (const age of ages) {
      const at = vs.filter((v) => v.age === age);
      type Stat = { fam: string; value: (u: QuizUnit) => number | undefined; what: (u: QuizUnit) => string; fmt: (n: number) => string; pool: number[]; level: QuizLevel };
      const w0 = primary(at[0]);
      const stats: Stat[] = [
        { fam: "hp", value: (u) => u.hp, what: () => t.hp, fmt: (n) => `${num(n, lang)} ${t.hpUnit}`, pool: pools.hp, level: common ? 2 : 3 },
        { fam: "dmg", value: (u) => primary(u)?.damage, what: (u) => t.damage(primary(u)?.type ?? "melee"), fmt: (n) => num(n, lang), pool: pools.damage, level: common ? 2 : 3 },
        { fam: "armor-m", value: (u) => u.armor.melee, what: () => t.armor("melee"), fmt: (n) => num(n, lang), pool: pools.armor, level: 3 },
        { fam: "armor-r", value: (u) => u.armor.ranged, what: () => t.armor("ranged"), fmt: (n) => num(n, lang), pool: pools.armor, level: 3 },
      ];
      if (w0?.type === "ranged") stats.push({ fam: "range", value: (u) => primary(u)?.range, what: () => t.range, fmt: (n) => t.tiles(num(n, lang)), pool: pools.range, level: 3 });
      for (const s of stats) {
        const groups = byValue(at.map((v) => ({ civs: v.civs, value: v })), (v) => String(s.value(v) ?? ""));
        for (const [gi, g] of groups.entries()) {
          const v = s.value(g.value);
          if (!v) continue;
          const civs = namesCiv(groups, gi) ? g.civs : null;
          const others = groups.filter((x) => x !== g).map((x) => s.value(x.value) ?? 0);
          add({
            id: `${s.fam}:${baseId}:${age}:${civs ? [...civs].sort().join(",") : "all"}`,
            // The hit points of a common unit in its first age are the easy ones.
            level: civs ? 3 : s.fam === "hp" && common && age === ages[0] && age <= 2 ? 1 : s.level,
            civs: g.civs,
            question: ask(subject(g.value, civs, true), s.what(g.value)),
            right: s.fmt(v),
            wrong: numericDistractors(v, s.pool.filter((x) => x > 0), seeded(hash(`${s.fam}:${baseId}:${age}:${g.civs.join(",")}`)), others).map(s.fmt),
            explain: unitCard(g.value, lang),
            icon: g.value.icon,
          });
        }
      }
      // Bonus damage: the counters, the hardest level.
      const u = at[0];
      for (const m of primary(u)?.mods ?? []) {
        const cls = t.classes[m.classes.map((c) => c.join(" ")).join(" ")];
        if (!cls || m.value <= 0 || at.some((x) => !primary(x)?.mods.some((y) => JSON.stringify(y) === JSON.stringify(m)))) continue;
        const key = m.classes.map((c) => c.join("-")).join("_");
        add({
          id: `bonus:${baseId}:${age}:${key}`,
          level: 3,
          civs: [...new Set(at.flatMap((x) => x.civs))],
          question: ask(subject(u, null, true), t.bonus(cls)),
          right: `+${num(m.value, lang)}`,
          wrong: numericDistractors(m.value, pools.bonus, seeded(hash(`bonus:${baseId}:${age}:${key}`))).map((x) => `+${num(x, lang)}`),
          explain: unitCard(u, lang),
          icon: u.icon,
        });
      }
    }
  }

  // Which civilization: the units of one or two civilizations.
  for (const [baseId, vs] of bases) {
    const civs = [...new Set(vs.flatMap((v) => v.civs))].filter((c) => c in DATA_CIVS);
    if (!civs.length || civs.length > 2) continue;
    const u = [...vs].sort((a, b) => a.age - b.age)[0];
    const rand = seeded(hash(`civ:${baseId}`));
    add({
      id: `civ:${baseId}`,
      level: 2,
      civs,
      question: ask(lang === "en" ? u.nameEn : u.name, t.civ),
      right: civName(civs[0], lang),
      wrong: shuffle(allCivs.filter((c) => !civs.includes(c)), rand).slice(0, 3).map((c) => civName(c, lang)),
      explain: unitCard(u, lang),
      icon: u.icon,
    });
  }

  // ---- Buildings and technologies ----
  const items = facts.items.filter((i) => i.civs.some((c) => c in DATA_CIVS));
  const itemBases = new Map<string, QuizItem[]>();
  for (const it of items) itemBases.set(`${it.kind}:${it.baseId}`, [...(itemBases.get(`${it.kind}:${it.baseId}`) ?? []), it]);
  const itemCosts = items.map((i) => i.costs);
  const buildingHp = items.filter((i) => i.hp).map((i) => i.hp!);
  for (const [key, vs] of itemBases) {
    const first = [...vs].sort((a, b) => a.age - b.age);
    const sample = first[0];
    const common = civCount(vs) >= 10;
    const ageUp = sample.ageUp;
    const fams = sample.kind === "building" ? (["cost", "time", "hp"] as const) : (["cost", "time"] as const);
    for (const fam of fams) {
      const val = (i: QuizItem) => (fam === "cost" ? costKey(i.costs) : fam === "time" ? String(i.costs.time) : String(i.hp ?? ""));
      const groups = byValue(first.map((v) => ({ civs: v.civs, value: v })), val);
      for (const [gi, g] of groups.entries()) {
        const it = g.value;
        if (fam === "cost" ? !hasCost(it.costs) : fam === "time" ? !it.costs.time : !it.hp) continue;
        // Landmarks and age-ups always name the civ: the question makes no sense without it.
        const civs = namesCiv(groups, gi) || ageUp || it.landmark ? g.civs : null;
        const others = groups.filter((x) => x !== g).map((x) => x.value);
        const name = lang === "en" ? it.nameEn : it.name;
        const subj = `${name}${civs ? ` (${civName(civs[0], lang)}${ageUp ? `, ${t.ageUp(ageUp)}` : ""})` : ""}`;
        const level: QuizLevel = fam === "cost" ? (common && !civs && it.kind === "building" && it.age <= 1 ? 1 : common || ageUp ? 2 : 3) : fam === "time" ? (common && it.kind === "building" && it.age <= 1 ? (civs ? 2 : 1) : 3) : common ? 2 : 3;
        const what = fam === "cost" ? t.cost : fam === "hp" ? t.hp : it.kind === "tech" ? t.research : t.build;
        const rand = seeded(hash(`${fam}:${key}:${g.civs.join(",")}`));
        add({
          id: `${fam}:${key}:${civs ? [...civs].sort().join(",") : "all"}`,
          level,
          civs: g.civs,
          question: ask(subj, what),
          right: fam === "cost" ? formatCost(it.costs, lang) : fam === "time" ? `${num(it.costs.time, lang)} s` : `${num(it.hp!, lang)} ${t.hpUnit}`,
          wrong: fam === "cost"
            ? costDistractors(it.costs, itemCosts, rand, others.map((o) => o.costs)).map((c) => formatCost(c, lang))
            : fam === "time"
              ? numericDistractors(it.costs.time, pools.time, rand, others.map((o) => o.costs.time)).map((x) => `${num(x, lang)} s`)
              : numericDistractors(it.hp!, buildingHp, rand, others.map((o) => o.hp ?? 0)).map((x) => `${num(x, lang)} ${t.hpUnit}`),
          explain: itemCard(it, lang),
          icon: it.icon,
        });
      }
    }
  }

  // One question per id (two data rows can lead to the same question).
  const seen = new Set<string>();
  return out.filter((q) => !seen.has(q.id) && seen.add(q.id));
}

/** The questions for one civilization (every question that applies to it), or all. */
export const forCiv = (qs: QuizQuestion[], civ: string | null) => (civ ? qs.filter((q) => q.civs.includes(civ)) : qs);

/** Day of the quiz, in Paris time: everyone gets the same quiz on the same day. */
export function quizDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const DAILY_SHAPE: QuizLevel[] = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];

/** The quiz of the day: 3 easy, 4 medium, 3 expert, the same for everyone. Questions are picked by id, so both languages match. */
export function dailyQuestions(qs: QuizQuestion[], day: string): QuizQuestion[] {
  const rand = seeded(hash(`quiz:${day}`));
  const sorted = [...qs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const picked: QuizQuestion[] = [];
  for (const level of DAILY_SHAPE) {
    const left = sorted.filter((q) => q.level === level && !picked.includes(q));
    if (left.length) picked.push(left[Math.floor(rand() * left.length)]);
  }
  return picked;
}

/** A practice series: up to 3 earlier mistakes first, then random questions of the level (and civ). */
export function practiceSeries(qs: QuizQuestion[], opts: { level: QuizLevel | 0; civ: string | null; mistakes?: string[]; size?: number }, rand = Math.random): QuizQuestion[] {
  const size = opts.size ?? 10;
  const pool = forCiv(qs, opts.civ).filter((q) => !opts.level || q.level === opts.level);
  const byId = new Map(forCiv(qs, opts.civ).map((q) => [q.id, q]));
  const again = (opts.mistakes ?? []).map((id) => byId.get(id)).filter((q): q is QuizQuestion => !!q).slice(0, 3);
  const rest = shuffle(pool.filter((q) => !again.includes(q)), rand).slice(0, size - again.length);
  return shuffle([...again, ...rest], rand);
}
