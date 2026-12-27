/**
 * Dofus PvP: the gear solver. Pure functions (no React, no fetch): a genetic search over the 17 places of a build, then a
 * hill-climb on the best ones. The player gives objectives ("at least 12 AP", "maximise Vitality"), locks and bans; we return
 * the ten best distinct builds. Written for 1DIFF from the idea "search the best gear for stated goals"; it shares no code with
 * any other solver.
 */
import { NO_MAGE, variants, worked, type MageOptions, type Variant } from "./mage";
import { canExo, CAPS, EXO_KEYS, capitalAt, capitalCost, computeBuild, costOf, fitsSlot, holds, PERCENT_KEYS, RES_CAP, SLOT_IDS, STAT_BY_ID, type Build, type CapKey, type ClassInfo, type Effect, type Exo, type Item, type ItemSet, type SlotId } from "./model";
import { passiveStats } from "./passives";

export type Objective = {
  /** A stat key of the build ("ap", "vit", "resFire"…) or "surv" (the survivability index). */
  stat: string;
  /** "atLeast": reach `value`; "maximize": the more the better, counted `weight` times. */
  mode: "atLeast" | "maximize";
  value: number;
  weight: number;
  /** For "atLeast": a miss costs far more than any gain (the build is only kept if nothing better exists). */
  strict: boolean;
};

export type PointsPlan = { element: "str" | "int" | "cha" | "agi"; vit: number };

export type SolverInput = {
  level: number;
  roll: Build["roll"];
  scrolls: boolean;
  cls?: ClassInfo;
  /** Points invested by hand. Ignored when `plan` is given. */
  points?: Build["points"];
  plan?: PointsPlan;
  locked: Partial<Record<SlotId, number>>;
  /** Exotic bonuses of locked items. */
  exo?: Build["exo"];
  /** Runes and dracorunes the player chose on locked items: kept as they are. */
  rune?: Build["rune"];
  draco?: Build["draco"];
  /** The magecraft La Forge may add by itself. */
  mage?: MageOptions;
  /** Passive effects to count, by item id. */
  passives?: Build["passives"];
  banned: ReadonlySet<number>;
  objectives: Objective[];
  items: Item[];
  byId: Map<number, Item>;
  setsById: Map<number, ItemSet>;
  population?: number;
  generations?: number;
  seed?: number;
};

export type SolvedBuild = {
  slots: Partial<Record<SlotId, number>>;
  score: number;
  /** Stat keys whose "atLeast" goal is missed. */
  unmet: string[];
  stats: Record<string, number>;
  /** Worn items whose equip condition is not met (only when a locked item leaves no way out). */
  blocked: number[];
  sets: { id: number; count: number }[];
  /** The magecraft it counts on. */
  exo?: Build["exo"];
  rune?: Build["rune"];
  draco?: Build["draco"];
};

export type Progress = { gen: number; of: number; best: number; unmet: number };

const mulberry32 = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Spends the capital: `vit` points in Vitality first, then everything left in the chosen element. */
export function distributePoints(level: number, cls: ClassInfo | undefined, plan: PointsPlan): Build["points"] {
  const total = capitalAt(level);
  const points: Build["points"] = { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 };
  let left = total;
  const spend = (k: CapKey, want: number) => {
    let n = 0;
    while (n < want && capitalCost(costOf(cls, k), n + 1) <= left) n++;
    points[k] = n;
    left -= capitalCost(costOf(cls, k), n);
  };
  spend("vit", Math.max(0, Math.floor(plan.vit)));
  spend(plan.element, 99999);
  return points;
}

/** The survivability index: life and flat resistances, divided by what is left after the average percent resistance. */
export function survivability(stats: Record<string, number>): number {
  const pct = ["resNeutral", "resEarth", "resFire", "resWater", "resAir"].map((k) => Math.min(RES_CAP, Math.max(0, stats[k] ?? 0)));
  const flat = ["flatResNeutral", "flatResEarth", "flatResFire", "flatResWater", "flatResAir"].map((k) => Math.max(0, stats[k] ?? 0));
  const avgPct = pct.reduce((a, b) => a + b, 0) / pct.length;
  const avgFlat = flat.reduce((a, b) => a + b, 0) / flat.length;
  return Math.round(((stats.vit ?? 0) + avgFlat * 10) / (1 - avgPct / 100));
}

const valueOf = (stats: Record<string, number>, stat: string) => {
  if (stat === "surv") return survivability(stats);
  const v = stats[stat] ?? 0;
  return PERCENT_KEYS.has(stat) && stat.startsWith("res") ? Math.min(RES_CAP, v) : v;
};

/** Score of a set of stats: gains of the "maximize" goals minus misses of the "atLeast" goals. Higher is better. */
export function scoreStats(stats: Record<string, number>, objectives: Objective[]): { score: number; unmet: string[] } {
  let score = 0;
  const unmet: string[] = [];
  for (const o of objectives) {
    const v = valueOf(stats, o.stat);
    if (o.mode === "maximize") score += v * o.weight;
    else if (v < o.value) {
      score -= (o.value - v) * (o.strict ? 1_000_000 : 20) * Math.max(1, o.weight);
      unmet.push(o.stat);
    }
  }
  return { score, unmet };
}

/** How much a single item is worth for the goals (used to seed and bias the search). */
function itemHeuristic(it: Item, objectives: Objective[]): number {
  let h = 0;
  for (const o of objectives) {
    const w = o.mode === "maximize" ? o.weight : o.strict ? 10 : 3;
    for (const e of it.f) {
      h += (STAT_OF[e[0]] === o.stat ? e[2] : 0) * w;
    }
  }
  return h;
}

const STAT_OF = STAT_BY_ID;

type Genome = (number | null)[];
type Craft = Pick<Build, "exo" | "rune" | "draco">;
/** A way to work on an item, and what it changes in the totals. */
type Work = Omit<Variant, "f"> & { d: [stat: string, n: number][]; gain: number };

const rollOf = (e: Effect, roll: Build["roll"]) => (roll === "max" ? e[2] : roll === "min" ? e[1] : Math.round((e[1] + e[2]) / 2));
const SURV_KEYS = ["vit", ...["Neutral", "Earth", "Fire", "Water", "Air"].flatMap((x) => [`res${x}`, `flatRes${x}`])];

/** The ways worth trying on an item: the best ones for what is maximised, and the best one for each goal to reach. */
function worksOf(it: Item, o: MageOptions, objectives: Objective[], wanted: ReadonlySet<number>, roll: Build["roll"], keep: number): Work[] {
  const all = variants(it, o, wanted).slice(1).map((v): Work => {
    const d: Record<string, number> = {};
    for (const [f, sign] of [[v.f, 1], [it.f, -1]] as const) for (const e of f) { const k = STAT_OF[e[0]]; if (k) d[k] = (d[k] ?? 0) + sign * rollOf(e, roll); }
    const gain = objectives.reduce((a, x) => a + (x.mode !== "maximize" ? 0 : x.weight * (x.stat === "surv" ? (d.vit ?? 0) + SURV_KEYS.slice(1).reduce((b, k) => b + (d[k] ?? 0) * (k.startsWith("res") ? 15 : 2), 0) : (d[x.stat] ?? 0))), 0);
    return { rune: v.rune, draco: v.draco, d: Object.entries(d).filter((x) => x[1] !== 0), gain };
  }).sort((a, b) => b.gain - a.gain);
  const out = new Set<Work>();
  // With and without each kind: an exo leaves no room for a rune, and dracorunes can run out.
  for (const ok of [() => true, (w: Work) => !w.rune, (w: Work) => !w.draco]) all.filter((w) => w.gain > 0 && ok(w)).slice(0, keep).forEach((w) => out.add(w));
  for (const x of objectives) {
    if (x.mode !== "atLeast") continue;
    for (const ok of [() => true, (w: Work) => !w.rune]) {
      let best: Work | null = null;
      let top = 0;
      for (const w of all) if (ok(w)) { const n = w.d.find((y) => y[0] === x.stat)?.[1] ?? 0; if (n > top) { top = n; best = w; } }
      if (best) out.add(best);
    }
  }
  return [...out];
}

/**
 * Runs the search. A generator: each `next()` is one generation (yielding the progress), the last one returns the ten best
 * builds. The page drives it in short slices so the screen stays alive and the curve can draw itself.
 */
export function* solve(input: SolverInput): Generator<Progress, SolvedBuild[], void> {
  const rnd = mulberry32(input.seed ?? 12345);
  const pop = input.population ?? 120;
  const gens = input.generations ?? 150;
  const points = input.plan ? distributePoints(input.level, input.cls, input.plan) : (input.points ?? { vit: 0, wis: 0, str: 0, int: 0, cha: 0, agi: 0 });
  const stats = new Set(input.objectives.map((o) => o.stat));
  const needsAll = stats.has("surv");
  const mage = input.mage ?? NO_MAGE;
  const works = mage.transcend || mage.over || (mage.dracoMax > 0 && (mage.dracoAttack || mage.dracoIvory));
  const wanted = new Set(Object.entries(STAT_OF).filter(([, k]) => stats.has(k) || (needsAll && SURV_KEYS.includes(k))).map(([id]) => Number(id)));
  const workCache = new Map<number, Work[]>();
  const workOf = (it: Item) => {
    let w = workCache.get(it.i);
    if (!w) workCache.set(it.i, (w = works ? worksOf(it, mage, input.objectives, wanted, input.roll, 3) : []));
    return w;
  };
  const useful = (it: Item) => workOf(it).length > 0 || it.f.some((e) => needsAll ? true : stats.has(STAT_OF[e[0]]) || (it.s != null)) || it.s != null;

  // Candidates by place: level, bans, usefulness; best first.
  const cands: Record<string, Item[]> = {};
  const scored = new Map<number, number>();
  for (const it of input.items) if (it.l <= input.level && !it.u && !input.banned.has(it.i) && useful(it)) scored.set(it.i, itemHeuristic(it, input.objectives) + Math.max(0, ...workOf(it).map((w) => w.gain)));
  for (const id of SLOT_IDS) {
    cands[id] = input.items.filter((it) => scored.has(it.i) && it.k !== "prysma" && fitsSlot(it, id)).sort((a, b) => (scored.get(b.i) ?? 0) - (scored.get(a.i) ?? 0));
  }
  // The other pieces of a locked item's set, by place: worth trying first, their bonuses only show once several are worn.
  const lockedSets = new Set(Object.values(input.locked).flatMap((id) => input.byId.get(id as number)?.s ?? []));
  const mates = Object.fromEntries(SLOT_IDS.map((s) => [s, lockedSets.size ? cands[s].filter((it) => it.s != null && lockedSets.has(it.s)) : []])) as Record<SlotId, Item[]>;
  const exo = Object.fromEntries(Object.entries(input.exo ?? {}).filter(([s]) => input.locked[s as SlotId] != null)) as Build["exo"];
  const free = SLOT_IDS.filter((s) => input.locked[s] == null);
  const lockedIds = new Set(Object.values(input.locked).filter((v): v is number => v != null));

  const pickFor = (slot: SlotId): number | null => {
    const list = cands[slot];
    if (!list.length || rnd() < 0.04) return null;
    if (mates[slot].length && rnd() < 0.2) return mates[slot][Math.floor(rnd() * mates[slot].length)].i;
    // Biased to the front of the list: the square of a uniform draw.
    const r = rnd();
    return list[Math.min(list.length - 1, Math.floor(r * r * list.length))].i;
  };
  const fresh = (): Genome => SLOT_IDS.map((s) => (input.locked[s] != null ? (input.locked[s] as number) : pickFor(s)));
  const repair = (g: Genome): Genome => {
    const seen = new Set<number>();
    // A pet and a mount share one place in the game: never both. A locked piece wins, then the pet.
    const mi = SLOT_IDS.indexOf("mount");
    const pi = SLOT_IDS.indexOf("pet");
    const dropMount = g[mi] != null && g[pi] != null && input.locked.mount == null;
    const dropPet = g[mi] != null && g[pi] != null && input.locked.mount != null && input.locked.pet == null;
    return g.map((v, i) => {
      if ((i === mi && dropMount) || (i === pi && dropPet)) return null;
      const slot = SLOT_IDS[i];
      if (v == null) return null;
      if (input.locked[slot] != null) return v;
      if (seen.has(v) || lockedIds.has(v)) {
        const alt = pickFor(slot);
        if (alt != null && !seen.has(alt) && !lockedIds.has(alt)) {
          seen.add(alt);
          return alt;
        }
        return null;
      }
      seen.add(v);
      return v;
    });
  };
  const fixedRune = Object.fromEntries(Object.entries(input.rune ?? {}).filter(([s]) => input.locked[s as SlotId] != null)) as Build["rune"];
  const fixedDraco = Object.fromEntries(Object.entries(input.draco ?? {}).filter(([s]) => input.locked[s as SlotId] != null)) as Build["draco"];
  const fixed: Craft = { exo, rune: fixedRune, draco: fixedDraco };
  const build = (g: Genome, craft: Craft = fixed): Build => ({
    id: "solver", at: "", name: "", cls: input.cls?.s ?? "", level: input.level, roll: input.roll, scrolls: input.scrolls, note: "", points, ...craft, passives: input.passives,
    slots: Object.fromEntries(SLOT_IDS.flatMap((s, i) => (g[i] == null ? [] : [[s, g[i] as number]]))) as Build["slots"],
  });
  // Every distinct genome met during the search, best kept: the ten finalists come from here, not only from the last generation
  // (which has often converged on one build).
  const archive = new Map<string, { g: Genome; score: number }>();
  // The search scores tens of thousands of stuffs. It only follows the stats the goals look at, in a flat array, and gives the same
  // totals as computeBuild (a test compares both). The ten builds shown are counted by computeBuild itself.
  const tracked = [...new Set([...EXO_KEYS, ...stats, ...(needsAll ? SURV_KEYS : [])])].filter((k) => k !== "surv");
  const at = new Map(tracked.map((k, i) => [k, i]));
  const v = new Float64Array(tracked.length);
  const [AP, MP] = [at.get("ap")!, at.get("mp")!];
  const pct = SURV_KEYS.filter((k) => k.startsWith("res")).map((k) => at.get(k) ?? -1);
  const flat = SURV_KEYS.filter((k) => k.startsWith("flat")).map((k) => at.get(k) ?? -1);
  const VIT = at.get("vit") ?? -1;
  const flatten = (list: [string, number][]) => list.flatMap(([k, n]) => (at.has(k) && n !== 0 ? [at.get(k)!, n] : []));
  const lines = (f: Effect[], roll: Build["roll"]) => flatten(f.map((e) => [STAT_OF[e[0]] ?? "", rollOf(e, roll)]));
  const add = (d: number[], sign: 1 | -1 = 1) => { for (let i = 0; i < d.length; i += 2) v[d[i]] += sign * d[i + 1]; };
  const goals = input.objectives.map((o) => ({ i: at.get(o.stat) ?? -1, surv: o.stat === "surv", capped: PERCENT_KEYS.has(o.stat) && o.stat.startsWith("res"), max: o.mode === "maximize", value: o.value, weight: o.weight, miss: (o.strict ? 1_000_000 : 20) * Math.max(1, o.weight) }));
  const surv = () => {
    let p = 0;
    let f = 0;
    for (let i = 0; i < 5; i++) { p += Math.min(RES_CAP, Math.max(0, v[pct[i]])); f += Math.max(0, v[flat[i]]); }
    return Math.round((v[VIT] + (f / 5) * 10) / (1 - p / 5 / 100));
  };
  const scoreNow = () => {
    let score = 0;
    for (const o of goals) {
      const n = o.surv ? surv() : o.i < 0 ? 0 : o.capped ? Math.min(RES_CAP, v[o.i]) : v[o.i];
      if (o.max) score += n * o.weight;
      else if (n < o.value) score -= (o.value - n) * o.miss;
    }
    return score;
  };

  const bare = computeBuild({ ...build(SLOT_IDS.map(() => null), {}), passives: undefined }, input.byId, input.setsById, input.cls).stats;
  const start = tracked.map((k) => bare[k] ?? 0);
  type Way = { w: Work; d: number[] };
  type Piece = { it: Item; d: number[]; ways: Way[]; loss: number; passive: number[] };
  const topGain = (list: Work[]) => Math.max(0, ...list.map((w) => w.gain));
  const pieceOf = (it: Item, f: Effect[]): Piece => {
    const ways = workOf(it);
    return { it, d: lines(f, input.roll), ways: ways.map((w) => ({ w, d: flatten(w.d) })), loss: topGain(ways) - topGain(ways.filter((w) => !w.rune)), passive: input.passives ? flatten(passiveStats(it.i, input.passives[it.i])) : [] };
  };
  const pieces = new Map<number, Piece | null>();
  const pieceAt = (id: number): Piece | null => {
    let p = pieces.get(id);
    if (p === undefined) { const it = input.byId.get(id); pieces.set(id, (p = it ? pieceOf(it, it.f) : null)); }
    return p;
  };
  // Locked pieces carry what the player chose on them.
  const own = SLOT_IDS.map((s) => {
    const it = input.locked[s] == null ? undefined : input.byId.get(input.locked[s] as number);
    return it ? pieceOf(it, worked(it, fixedRune?.[s], fixedDraco?.[s], exo?.[s] != null && canExo(it, exo[s] as Exo))) : null;
  });
  const setLines = new Map<string, number[]>();
  const setAt = (id: number, count: number) => {
    const key = `${id}x${count}`;
    let d = setLines.get(key);
    if (!d) setLines.set(key, (d = lines(input.setsById.get(id)?.b[String(count)] ?? [], "max")));
    return d;
  };
  const capital: Record<number, number> = {};
  for (const [id, k] of [[45, "str"], [13, "int"], [36, "agi"], [22, "cha"], [9, "vit"], [10, "wis"]] as const) capital[id] = Math.max(0, Math.floor(points[k] || 0)) + (input.scrolls ? 100 : 0);
  const fixedExos = Object.keys(exo ?? {}).length;
  const fixedDracos = Object.keys(fixedDraco ?? {}).length;
  const slotExo = SLOT_IDS.map((s) => exo?.[s]);
  const slotWorked = SLOT_IDS.map((s) => fixedRune?.[s] != null || fixedDraco?.[s] != null);
  type Used = { i: number; way: Way; gain: number };

  /** Scores a stuff worked on at its best: exos where a goal asks for one, then the best rune and dracorune of each item. */
  const workOn = (g: Genome): { score: number; exos: (Exo | undefined)[]; used: Used[] } => {
    v.set(start);
    const on: (Piece | null)[] = [];
    const perSet = new Map<number, number>();
    for (let i = 0; i < g.length; i++) {
      const id = g[i];
      const p = id == null ? null : (own[i] ?? pieceAt(id));
      on.push(p);
      if (!p) continue;
      add(p.d);
      if (p.it.s) perSet.set(p.it.s, (perSet.get(p.it.s) ?? 0) + 1);
    }
    for (const [id, n] of perSet) add(setAt(id, n));
    for (const k of EXO_KEYS) {
      if (slotExo.some((x, i) => x === k && on[i] && canExo(on[i]!.it, k))) v[at.get(k)!] += 1;
      v[at.get(k)!] = Math.min(v[at.get(k)!], CAPS[k]);
    }
    const gear = EXO_KEYS.map((k) => v[at.get(k)!]);
    let [ap, mp] = [v[AP], v[MP]];
    if (input.passives) for (let i = 0; i < on.length; i++) if (on[i]?.passive.length && g.indexOf(g[i]) === i) add(on[i]!.passive);

    let exos = slotExo;
    let left = mage.exo.max - fixedExos;
    for (let e = 0; e < EXO_KEYS.length; e++) {
      const k = EXO_KEYS[e];
      if (left <= 0 || !mage.exo[k] || gear[e] >= CAPS[k] || exos.includes(k)) continue;
      const now = v[at.get(k)!];
      if (!input.objectives.some((o) => o.stat === k && (o.mode === "maximize" || now < o.value))) continue;
      let place = -1;
      for (let i = 0; i < on.length; i++) {
        const p = on[i];
        if (p && !exos[i] && !fixedRune?.[SLOT_IDS[i]] && (mage.exo.ring || p.it.k !== "ring") && canExo(p.it, k) && (place < 0 || p.loss < on[place]!.loss)) place = i;
      }
      if (place < 0) continue;
      if (exos === slotExo) exos = [...slotExo];
      exos[place] = k;
      v[at.get(k)!] += 1;
      if (k === "ap") ap += 1;
      if (k === "mp") mp += 1;
      left--;
    }

    let score = scoreNow();
    const used: Used[] = [];
    if (works) {
      for (let i = 0; i < on.length; i++) {
        const p = on[i];
        if (!p || slotWorked[i]) continue;
        let best: Way | null = null;
        let top = score;
        for (const way of p.ways) {
          if (way.w.rune && exos[i]) continue;
          add(way.d);
          const n = scoreNow();
          add(way.d, -1);
          if (n > top) { top = n; best = way; }
        }
        if (!best) continue;
        add(best.d);
        used.push({ i, way: best, gain: top - score });
        score = top;
      }
      // Too many dracorunes: the ones that bring the least go, and their item takes its best rune instead.
      const drakes = used.filter((u) => u.way.w.draco);
      const room = Math.max(0, mage.dracoMax - fixedDracos);
      if (drakes.length > room) {
        for (const u of drakes.sort((a, b) => b.gain - a.gain).slice(room)) {
          add(u.way.d, -1);
          used.splice(used.indexOf(u), 1);
          const plain = exos[u.i] ? undefined : on[u.i]!.ways.find((x) => !x.w.draco && x.w.gain > 0);
          if (plain) { add(plain.d); used.push({ i: u.i, way: plain, gain: plain.w.gain }); }
        }
        score = scoreNow();
      }
    }
    // An item the build cannot wear (equip condition): worse than any missed goal.
    for (const p of on) if (p?.it.q && !holds(p.it.q, { ...capital, 12: ap, 8: mp })) score -= 100_000_000;
    return { score, exos, used };
  };
  // The same stuff comes back often, as a child of two alike or while polishing.
  const known = new Map<string, number>();
  const scoreOf = (g: Genome): number => {
    const key = g.join();
    let n = known.get(key);
    if (n === undefined) {
      if (known.size > 60_000) known.clear();
      known.set(key, (n = workOn(g).score));
    }
    return n;
  };
  const evaluate = (g: Genome): number => {
    const score = scoreOf(g);
    const sig = [...g].sort().join(",");
    if (!archive.has(sig)) {
      archive.set(sig, { g, score });
      if (archive.size > 600) {
        let worst = "";
        let low = Infinity;
        for (const [k, x] of archive) if (x.score < low) { low = x.score; worst = k; }
        archive.delete(worst);
      }
    }
    return score;
  };
  /** The build as it is shown: its magecraft written down, its totals counted by the same function as everywhere else. */
  const solved = (g: Genome): SolvedBuild => {
    const { exos, used } = workOn(g);
    const craft: { exo: NonNullable<Build["exo"]>; rune: NonNullable<Build["rune"]>; draco: NonNullable<Build["draco"]> } = { exo: {}, rune: { ...fixedRune }, draco: { ...fixedDraco } };
    exos.forEach((k, i) => { if (k) craft.exo[SLOT_IDS[i]] = k; });
    for (const { i, way } of used) {
      if (way.w.rune) craft.rune[SLOT_IDS[i]] = way.w.rune;
      if (way.w.draco) craft.draco[SLOT_IDS[i]] = way.w.draco;
    }
    const b = build(g, craft);
    const c = computeBuild(b, input.byId, input.setsById, input.cls);
    const sc = scoreStats(c.stats, input.objectives);
    return { slots: b.slots, score: sc.score - 100_000_000 * c.blocked.length, unmet: sc.unmet, stats: c.stats, blocked: c.blocked, sets: c.sets, ...worn(craft) };
  };

  const worn = (c: Craft): Craft => Object.fromEntries(Object.entries(c).filter(([, v]) => v && Object.keys(v).length));

  let popu: { g: Genome; score: number }[] = Array.from({ length: pop }, () => {
    const g = repair(fresh());
    return { g, score: evaluate(g) };
  });
  const tournament = () => {
    let best = popu[Math.floor(rnd() * popu.length)];
    for (let k = 0; k < 2; k++) {
      const c = popu[Math.floor(rnd() * popu.length)];
      if (c.score > best.score) best = c;
    }
    return best;
  };
  for (let gen = 1; gen <= gens; gen++) {
    popu.sort((a, b) => b.score - a.score);
    const next = popu.slice(0, 6);
    while (next.length < pop) {
      const a = tournament().g;
      const b = tournament().g;
      let child: Genome = a.map((v, i) => (rnd() < 0.5 ? v : b[i]));
      child = child.map((v, i) => (free.includes(SLOT_IDS[i]) && rnd() < 0.07 ? pickFor(SLOT_IDS[i]) : v));
      child = repair(child);
      next.push({ g: child, score: evaluate(child) });
    }
    popu = next;
    const top = popu.reduce((m, x) => (x.score > m.score ? x : m), popu[0]);
    yield { gen, of: gens, best: top.score, unmet: solved(top.g).unmet.length };
  }

  // The ten best distinct builds, each polished by swapping one place at a time.
  const finalists: Genome[] = [...archive.values()].sort((a, b) => b.score - a.score).slice(0, 20).map((x) => x.g);
  const out: SolvedBuild[] = [];
  for (const first of finalists) {
    let g = first;
    let cur = scoreOf(g);
    for (let pass = 0; pass < 2; pass++) {
      let improved = false;
      for (const slot of free) {
        const idx = SLOT_IDS.indexOf(slot);
        for (const it of [null, ...cands[slot].slice(0, 40)]) {
          const v = it ? it.i : null;
          if (v === g[idx] || (v != null && g.includes(v))) continue;
          const t = [...g];
          t[idx] = v;
          if (t[SLOT_IDS.indexOf("pet")] != null && t[SLOT_IDS.indexOf("mount")] != null) continue;
          const s = scoreOf(t);
          if (s > cur) {
            g = t;
            cur = s;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
    out.push(solved(g));
    // The polishing gives the screen a breath between two builds too.
    yield { gen: gens, of: gens, best: cur, unmet: out[0].unmet.length };
  }
  // Distinct again after polishing, best first.
  const uniq = new Map<string, SolvedBuild>();
  for (const b of out) uniq.set(Object.values(b.slots).sort().join(","), b);
  // Polishing can bring several finalists to the same build: fill up with the next best ones met during the search.
  if (uniq.size < 10) {
    for (const x of [...archive.values()].sort((a, b) => b.score - a.score)) {
      if (uniq.size >= 10) break;
      const b = solved(x.g);
      const sig = Object.values(b.slots).sort().join(",");
      if (!uniq.has(sig)) uniq.set(sig, b);
    }
  }
  return [...uniq.values()].sort((a, b) => b.score - a.score).slice(0, 10);
}

/** Runs the whole search at once (tests, scripts). */
export function solveAll(input: SolverInput): SolvedBuild[] {
  const it = solve(input);
  for (;;) {
    const r = it.next();
    if (r.done) return r.value;
  }
}
