/**
 * Dofus PvP: the gear solver. Pure functions (no React, no fetch): a genetic search over the 17 places of a build, then a
 * hill-climb on the best ones. The player gives objectives ("at least 12 AP", "maximise Vitality"), locks and bans; we return
 * the ten best distinct builds. Written for 1DIFF from the idea "search the best gear for stated goals"; it shares no code with
 * any other solver.
 */
import { capitalAt, capitalCost, computeBuild, costOf, fitsSlot, PERCENT_KEYS, RES_CAP, SLOT_IDS, STAT_BY_ID, type Build, type CapKey, type ClassInfo, type Item, type ItemSet, type SlotId } from "./model";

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
  const useful = (it: Item) => it.f.some((e) => needsAll ? true : stats.has(STAT_OF[e[0]]) || (it.s != null)) || it.s != null;

  // Candidates by place: level, bans, usefulness; best first.
  const cands: Record<string, Item[]> = {};
  const scored = new Map<number, number>();
  for (const it of input.items) if (it.l <= input.level && !it.u && !input.banned.has(it.i) && useful(it)) scored.set(it.i, itemHeuristic(it, input.objectives));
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
  const build = (g: Genome): Build => ({
    id: "solver", at: "", name: "", cls: input.cls?.s ?? "", level: input.level, roll: input.roll, scrolls: input.scrolls, note: "", points, exo,
    slots: Object.fromEntries(SLOT_IDS.flatMap((s, i) => (g[i] == null ? [] : [[s, g[i] as number]]))) as Build["slots"],
  });
  // Every distinct genome met during the search, best kept: the ten finalists come from here, not only from the last generation
  // (which has often converged on one build).
  const archive = new Map<string, { g: Genome; score: number }>();
  const evalG = (g: Genome, remember = false) => {
    const c = computeBuild(build(g), input.byId, input.setsById, input.cls);
    const sc = scoreStats(c.stats, input.objectives);
    // An item the build cannot wear (equip condition): worse than any missed goal.
    if (c.blocked.length) sc.score -= 100_000_000 * c.blocked.length;
    if (remember) {
      const sig = [...g].sort().join(",");
      if (!archive.has(sig)) {
        archive.set(sig, { g, score: sc.score });
        if (archive.size > 600) {
          const worst = [...archive.entries()].sort((a, b) => a[1].score - b[1].score)[0];
          archive.delete(worst[0]);
        }
      }
    }
    return { ...sc, stats: c.stats, blocked: c.blocked, sets: c.sets };
  };

  let popu: { g: Genome; score: number }[] = Array.from({ length: pop }, () => {
    const g = repair(fresh());
    return { g, score: evalG(g, true).score };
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
      next.push({ g: child, score: evalG(child, true).score });
    }
    popu = next;
    const top = popu.reduce((m, x) => (x.score > m.score ? x : m), popu[0]);
    yield { gen, of: gens, best: top.score, unmet: scoreStats(evalG(top.g).stats, input.objectives).unmet.length };
  }

  // The ten best distinct builds, each polished by swapping one place at a time.
  const finalists: Genome[] = [...archive.values()].sort((a, b) => b.score - a.score).slice(0, 20).map((x) => x.g);
  const out: SolvedBuild[] = [];
  for (const start of finalists) {
    let g = start;
    let cur = evalG(g).score;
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
          const s = evalG(t).score;
          if (s > cur) {
            g = t;
            cur = s;
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
    const e = evalG(g);
    out.push({ slots: build(g).slots, score: e.score, unmet: e.unmet, stats: e.stats, blocked: e.blocked, sets: e.sets });
  }
  // Distinct again after polishing, best first.
  const uniq = new Map<string, SolvedBuild>();
  for (const b of out) uniq.set(Object.values(b.slots).sort().join(","), b);
  // Polishing can bring several finalists to the same build: fill up with the next best ones met during the search.
  if (uniq.size < 10) {
    for (const x of [...archive.values()].sort((a, b) => b.score - a.score)) {
      if (uniq.size >= 10) break;
      const e = evalG(x.g);
      const b: SolvedBuild = { slots: build(x.g).slots, score: e.score, unmet: e.unmet, stats: e.stats, blocked: e.blocked, sets: e.sets };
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
