// The army each player should build, age by age, the way a good player would:
// 1. keep the civ's backbone: what top players really build with it (data/pro-armies.json, from
//    aoe4world game summaries of the top 100 in 1v1 and team games);
// 2. answer what the enemy civs really build: spearmen or pikemen against cavalry (every player when
//    a cavalry civ is in front: it reaches any lane), crossbows against heavy armour, heavy melee or
//    horsemen against archers, archers against light infantry;
// 3. stay balanced: always a melee line and shots behind it;
// 4. in a team, give each answer to the ally whose civ does it best, and say so.
// Unit roles come from the game data (classes and bonus damage of data.aoe4world): the caller
// passes the roster so this file stays pure.

/** What a unit is and what it is good against. */
export type UnitRole = {
  cav: boolean;
  ranged: boolean;
  infantry: boolean;
  heavy: boolean;
  antiCav: boolean;
  antiArmor: boolean;
  antiRanged: boolean;
  antiLight: boolean;
};

/** Land combat units of a civ in an age, with their roles. */
export type RosterOf = (civ: string, age: Age) => Map<string, UnitRole>;
export type Age = 2 | 3 | 4;
/** Units top players built with each civ between ages: unit id → count. */
export type ProArmies = Record<string, { games: number; 2?: Record<string, number>; 3?: Record<string, number> }>;
export type ArmyData = { roster: RosterOf; pro: ProArmies };

export type Need = "antiCav" | "antiArmor" | "antiRanged" | "antiLight";
export type Why = "core" | Need | "front" | "ranged" | "backbone";
/** An enemy unit, with its civ (names depend on the civ). */
export type Ref = { civ: string; id: string };
/** A unit in an army and why it is there. `duty`: the team counts on this player for that answer. */
export type UnitPick = { id: string; why: Why; against: Ref[]; share: number | null; duty: boolean; kind?: Kind };
export type AgeArmy = { age: Age; units: UnitPick[] };
/** Where a unit stands in the army: melee line, shots behind, cavalry on the flanks. */
export type Kind = "front" | "ranged" | "cav";
export const kindOf = (r: UnitRole | undefined): Kind => (!r ? "front" : r.ranged ? "ranged" : r.cav ? "cav" : "front");

// Support units, heroes and single landmark units: not an army to mass.
const NOT_AN_ARMY =
  /^(king|khan|lord_of_lancaster|batu_khan|daimyo|scout|warrior_scout|imam|scholar|prelate|monk|warrior_monk|buddhist_monk|shaolin_monk|healer_elephant|rus_tribute|shinobi|sultans_elite_tower_elephant|mehter|trader)$|^(hippodrome_|jeanne_darc_|jeannes_)|_levy$/;
export const isArmy = (id: string) => !NOT_AN_ARMY.test(id);

/** Structural slice of a data.aoe4world variation (data/counters.ts DataVariation). */
type Variation = {
  classes: string[];
  weapons?: { type: string; modifiers?: { property: string; effect: string; value: number; target: { class?: string[][] } }[] }[];
};

/** Roles of a unit from its classes and bonus damage. */
export function roleOf(v: Variation): UnitRole {
  const c = new Set(v.classes);
  const ranged = c.has("ranged");
  const bonus = (match: (cls: string[]) => boolean) =>
    Math.max(
      0,
      ...(v.weapons ?? []).flatMap((w) =>
        (w.modifiers ?? []).filter((m) => m.effect === "change" && /Attack$/.test(m.property) && (m.target.class ?? []).some(match)).map((m) => m.value),
      ),
    );
  const cav = c.has("cavalry");
  const heavy = c.has("heavy");
  return {
    cav,
    ranged,
    infantry: c.has("infantry"),
    heavy,
    antiCav: bonus((g) => g.length === 1 && g[0] === "cavalry") >= 10,
    antiArmor: bonus((g) => g.includes("heavy")) >= 8 || (ranged && c.has("gunpowder")),
    antiRanged: bonus((g) => g.length === 1 && g[0] === "ranged") >= 10 || (heavy && !ranged),
    antiLight: bonus((g) => g.includes("infantry") && (g.includes("light") || g.length === 1)) >= 4,
  };
}

/** Main units of a civ in an age, most built first, with their share of the army. */
export function backbone(pro: ProArmies, fallback: Record<string, Record<2 | 3, string[]>>, civ: string, age: Age, roster: Map<string, UnitRole>) {
  // Imperial armies are the Castle ones, upgraded: games rarely last long enough to count them apart.
  const from: 2 | 3 = age === 2 ? 2 : 3;
  const counts = Object.entries(pro[civ]?.[from] ?? {}).filter(([id]) => isArmy(id) && roster.has(id));
  const total = counts.reduce((s, [, n]) => s + n, 0);
  if ((pro[civ]?.games ?? 0) >= 3 && total >= 20)
    return counts
      .sort((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ id, share: n / total }))
      .filter((u) => u.share >= 0.05);
  // Few games with this civ at the top: the knowledge base's usual army.
  const ids = (fallback[civ]?.[from] ?? []).filter((id) => roster.has(id));
  return ids.map((id, i) => ({ id, share: i === 0 ? 0.5 : 0.25 }));
}
export type Core = ReturnType<typeof backbone>;

type Threat = "cav" | "ranged" | "heavy" | "light";
/** Share of each threat in one civ's army, and the units that carry it. */
export function threatsOf(core: Core, roster: Map<string, UnitRole>): Record<Threat, { share: number; units: string[] }> {
  const t: Record<Threat, { share: number; units: string[] }> = { cav: { share: 0, units: [] }, ranged: { share: 0, units: [] }, heavy: { share: 0, units: [] }, light: { share: 0, units: [] } };
  const add = (k: Threat, id: string, share: number) => {
    t[k].share += share;
    if (share >= 0.12 && !t[k].units.includes(id)) t[k].units.push(id);
  };
  for (const { id, share } of core) {
    const r = roster.get(id);
    if (!r) continue;
    if (r.cav && !r.ranged) add("cav", id, share);
    if (r.ranged) add("ranged", id, r.cav ? share * 0.6 : share);
    if (r.heavy) add("heavy", id, share);
    if (r.infantry && !r.ranged && !r.heavy) add("light", id, share);
  }
  return t;
}

const NEEDS: { need: Need; threat: Threat; min: number; fits: (r: UnitRole) => boolean }[] = [
  { need: "antiCav", threat: "cav", min: 0.3, fits: (r) => r.antiCav && !r.ranged && !r.cav },
  { need: "antiRanged", threat: "ranged", min: 0.35, fits: (r) => r.antiRanged && !r.ranged },
  { need: "antiArmor", threat: "heavy", min: 0.35, fits: (r) => r.antiArmor },
  { need: "antiLight", threat: "light", min: 0.4, fits: (r) => r.antiLight && r.ranged },
];
const fitsNeed = (need: Need) => NEEDS.find((n) => n.need === need)!.fits;

/** A need of our team: what it answers, and whether every player must cover it. */
export type TeamNeed = { need: Need; against: Ref[]; weight: number; everyone: boolean };

/** What the enemy civs' armies call for, biggest threat first. */
export function teamNeeds(enemies: { civ: string; core: Core; roster: Map<string, UnitRole> }[]): TeamNeed[] {
  const out: TeamNeed[] = [];
  for (const n of NEEDS) {
    const against: Ref[] = [];
    let weight = 0;
    let everyone = false;
    for (const e of enemies) {
      const t = threatsOf(e.core, e.roster)[n.threat];
      if (t.share < n.min) continue;
      weight += t.share;
      for (const id of t.units) against.push({ civ: e.civ, id });
      // A cavalry civ (half its army or more on horseback) can hit any player: everyone keeps spears.
      if (n.need === "antiCav" && t.share >= 0.5) everyone = true;
    }
    if (against.length) out.push({ need: n.need, against, weight, everyone: everyone || weight / enemies.length >= 0.6 });
  }
  return out.sort((a, b) => b.weight - a.weight);
}

/** Best unit of a civ for a need: one top players already build, else the strongest fit. */
export function answer(need: Need, core: Core, roster: Map<string, UnitRole>): string | null {
  const fits = fitsNeed(need);
  const played = core.find((u) => roster.get(u.id) && fits(roster.get(u.id)!));
  if (played) return played.id;
  const rank = (id: string, r: UnitRole) => (/pike|gilded|arbaletrier|genoese|crossbow|janissary/.test(id) ? 2 : 0) + (r.heavy ? 1 : 0);
  const options = [...roster.entries()].filter(([id, r]) => isArmy(id) && fits(r)).sort((a, b) => rank(b[0], b[1]) - rank(a[0], a[1]));
  return options[0]?.[0] ?? null;
}

/** How well a civ covers a need: share of its usual army that already does it. */
export function coverage(need: Need, core: Core, roster: Map<string, UnitRole>): number {
  const fits = fitsNeed(need);
  const played = core.filter((u) => roster.get(u.id) && fits(roster.get(u.id)!)).reduce((s, u) => s + u.share, 0);
  return played + (answer(need, core, roster) ? 0.05 : -1);
}

/** Each need goes to the ally who covers it best, spreading the duties (everyone-needs go to all). */
export function assignDuties(needs: TeamNeed[], cover: (player: number, need: Need) => number, players: number): Need[][] {
  const out: Need[][] = Array.from({ length: players }, () => []);
  for (const n of needs) {
    if (n.everyone || players === 1) {
      out.forEach((d) => d.push(n.need));
      continue;
    }
    let best = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < players; i++) {
      const score = cover(i, n.need) - out[i].length * 0.3;
      if (score > bestScore) [best, bestScore] = [i, score];
    }
    out[best].push(n.need);
  }
  return out;
}

/**
 * Army of one player in one age, `size` units: the civ's main unit, the answers they owe the team,
 * then balance (a melee line and shots), then the rest of the civ's backbone.
 */
export function playerArmy(core: Core, roster: Map<string, UnitRole>, needs: TeamNeed[], duties: Need[], shared: boolean, size = 3): UnitPick[] {
  const role = (id: string) => roster.get(id)!;
  const picks: UnitPick[] = [];
  const find = (id: string) => picks.find((p) => p.id === id);
  if (core[0]) picks.push({ id: core[0].id, why: "core", against: [], share: core[0].share, duty: false });

  for (const n of needs.filter((n) => duties.includes(n.need))) {
    const id = answer(n.need, core, roster);
    if (!id) continue;
    const duty = shared && !n.everyone;
    const have = find(id);
    if (have) {
      // The unit is already there: it now also answers this threat.
      if (have.why === "core") Object.assign(have, { why: n.need, against: n.against, duty });
      continue;
    }
    if (picks.length < size) picks.push({ id, why: n.need, against: n.against, share: core.find((u) => u.id === id)?.share ?? null, duty });
  }

  // Balance: a melee line and shots. When the army is full, the last pick that is not owed to the
  // team (or the last one) makes room.
  const ensure = (ok: (r: UnitRole) => boolean, why: "front" | "ranged") => {
    if (picks.some((p) => ok(role(p.id)))) return;
    const id =
      core.find((u) => ok(role(u.id)))?.id ??
      [...roster.keys()].filter((k) => isArmy(k) && ok(role(k))).sort((a, b) => Number(role(b).infantry) - Number(role(a).infantry))[0];
    if (!id) return;
    if (picks.length >= size) {
      const drop = [...picks].reverse().find((p) => p.why !== "core" && !p.duty && p.why !== "antiCav") ?? picks[picks.length - 1];
      picks.splice(picks.indexOf(drop), 1);
    }
    picks.push({ id, why, against: [], share: core.find((u) => u.id === id)?.share ?? null, duty: false });
  };
  ensure((r) => !r.ranged, "front");
  ensure((r) => r.ranged, "ranged");

  for (const u of core) if (picks.length < size && !find(u.id)) picks.push({ id: u.id, why: "backbone", against: [], share: u.share, duty: false });
  return picks;
}

const AGES = [2, 3, 4] as const;

/**
 * Armies of our team and of the enemy team, per age. Without enemies: each civ's backbone.
 * `fallback`: the knowledge base's usual army of each civ (teams.ts CIV_ARMY).
 */
export function teamArmies(ours: string[], theirs: string[], data: ArmyData, fallback: Record<string, Record<2 | 3, string[]>>): { ours: AgeArmy[][]; theirs: AgeArmy[][] } {
  const side = (civs: string[]) => civs.map((civ) => AGES.map((age) => ({ civ, age, roster: data.roster(civ, age), core: [] as Core })));
  const us = side(ours);
  const them = side(theirs);
  for (const p of [...us, ...them]) for (const a of p) a.core = backbone(data.pro, fallback, a.civ, a.age, a.roster);

  const plain = (a: (typeof us)[number][number]): AgeArmy => ({
    age: a.age,
    units: a.core.slice(0, 3).map((u, i) => ({ id: u.id, why: i === 0 ? "core" : "backbone", against: [], share: u.share, duty: false, kind: kindOf(a.roster.get(u.id)) })),
  });
  const kinds = (army: AgeArmy, roster: Map<string, UnitRole>): AgeArmy => ({ ...army, units: army.units.map((u) => ({ ...u, kind: kindOf(roster.get(u.id)) })) });
  const theirArmies = them.map((p) => p.map(plain));
  if (!theirs.length) return { ours: us.map((p) => p.map((a) => kinds({ age: a.age, units: playerArmy(a.core, a.roster, [], [], false) }, a.roster))), theirs: theirArmies };

  const ourArmies: AgeArmy[][] = us.map(() => []);
  AGES.forEach((age, ai) => {
    const needs = teamNeeds(them.map((p) => p[ai]));
    const duties = assignDuties(needs, (i, need) => coverage(need, us[i][ai].core, us[i][ai].roster), us.length);
    us.forEach((p, i) => ourArmies[i].push(kinds({ age, units: playerArmy(p[ai].core, p[ai].roster, needs, duties[i], us.length > 1) }, p[ai].roster)));
  });
  return { ours: ourArmies, theirs: theirArmies };
}
