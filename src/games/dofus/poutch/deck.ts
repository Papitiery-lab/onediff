/*
 * The twelve best spells of a class with a gear: which to take, and the turn to play with them.
 * Every spell is tried in the rules of our fights, on an opponent and on a friend, and kept for what it does best.
 */
import type { ElementKey } from "../modes";
import { per } from "./bonus";
import { solver } from "./chain";
import type { Element, Target } from "./damage";
import { castIn, heroId, newDuel, refusalIn, unitOf, unitsOf, usable, type Duel, type Hero } from "./duel";
import { at, type Cell } from "./grid";
import { NO_AID, type Sheet } from "./sheet";
import { spellsOf, type SimSpell } from "./spells";
import { isVial, vialIn } from "./vials";

export const DECK_SIZE = 12;
/** The classes whose twelve spells we checked one by one. */
export const DECK_CLASSES = ["iop", "eniripsa"] as const;
/** What a player wants of its spells. */
export const GOALS = ["strike", "even", "help"] as const;
export type Goal = (typeof GOALS)[number];
export const ROLES = ["hit", "heal", "boost", "hinder", "move", "hold"] as const;
export type Role = (typeof ROLES)[number];
/** What a spell brings in its role. `stat`: "hit", "heal", "full" (all the life), "vial", a kind of move, or a characteristic. */
export type Gain = { stat: string; value: number };
export type Pick = { spell: SimSpell; role: Role; gain: Gain };
export type TurnStep = { spell: SimSpell; gain: Gain; /** On the friend, the opponent, oneself or the ground. */ on: "ally" | "foe" | "self" | "ground" };
export type Mate = { cls: number; sheet: Sheet };
export type Deck = {
  picks: Pick[];
  /** How many spells there were to choose from. */
  among: number;
  /** For oneself: `damage` with these twelve spells, `all` with every spell of the class. `loan`: it borrows AP from the next turn. */
  own: { steps: TurnStep[]; damage: number; all: number; ap: number; loan: boolean } | null;
  /** For a friend: the damage of its best turn before and after, and what it gets if it strikes the vial. */
  help: { steps: TurnStep[]; before: number; after: number; ap: number; loan: boolean; vial: { heal: number; stat: string; value: number; ap: number } | null } | null;
};

/** How many spells of each role, those with the fewest to choose from first. */
const SHARE: Record<Goal, [Role, number][]> = {
  strike: [["move", 2], ["hit", 6], ["boost", 3], ["hold", 1], ["heal", 1], ["hinder", 2]],
  even: [["move", 2], ["hit", 4], ["boost", 2], ["heal", 2], ["hold", 1], ["hinder", 2]],
  help: [["move", 1], ["boost", 4], ["heal", 4], ["hinder", 3], ["hold", 1], ["hit", 3]],
};
const NO_RES: Target = { resistPct: per(() => 0), resistFlat: per(() => 0), taken: 0 } as Target;
const LETTER: Record<Element, string> = { neutral: "b", earth: "e", fire: "f", water: "w", air: "a" };
export const ELEMENT_OF: Record<ElementKey, Element> = { str: "earth", int: "fire", cha: "water", agi: "air" };
/** Worth of a point of each, for the one who gets it. */
const WORTH: Record<string, number> = { ap: 100, mp: 45, power: 1, str: 1, int: 1, cha: 1, agi: 1, dmg: 5, finalDmg: 18, crit: 5, critDmg: 2, range: 20, taken: 18, shield: 0.25, base: 4 };
export const MOVES: Record<string, number> = { jump: 5, swap: 5, throw: 4, carry: 4, slide: 3, advance: 3, back: 3, push: 2, pull: 2 };
/** AP that the next turn pays for. */
const PRECIPITATION = 13114;
const ALCHEMY = 25802;
const HALF = 0.5;

export type Facts = { spell: SimSpell; hit: number; heal: number; full: boolean; shield: number; ally: Gain[]; foe: Gain[]; self: Gain[]; move: string | null };
const pairOf = (s: SimSpell) => s.variantOf ?? s.id;
const A = at(4, 10);
const by = (x: number, y = 0): Cell => ({ x: A.x + x, y: A.y + y });
export const quiet = (sheet: Sheet): Sheet => ({ ...sheet, res: { pct: per(() => 0), flat: per(() => 0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: { ...sheet.aid, apDodge: 0, mpDodge: 0 } });
const DUMMY: Sheet = { atk: { chars: per(() => 0), power: 0, damage: 0, elementDamage: per(() => 0), critDamage: 0, spellPct: 0, weaponPct: 0, meleePct: 0, rangedPct: 0, level: 200 }, ap: 6, mp: 3, range: 0, crit: 0, life: 50000, summons: 1, init: 0, res: { pct: per(() => 0), flat: per(() => 0), push: 0, crit: 0, melee: 0, ranged: 0 }, aid: NO_AID };

/** The caster, a friend and two opponents who do nothing, everybody at half life, late enough for every spell. */
function field(cls: number, sheet: Sheet, spells: SimSpell[], mate: Mate | null, friend: Cell, foe: Cell): Duel {
  const me: Hero = { cls: String(cls), sheet, spells };
  // Some effects are a share of a life: the friend has a real one.
  const pal: Hero = mate ? { cls: String(mate.cls), sheet: quiet(mate.sheet), spells: spellsOf(mate.cls).filter((s) => !s.common) } : { cls: "0", sheet: { ...DUMMY, life: sheet.life }, spells: [] };
  const foes: Hero = { cls: "0", sheet: DUMMY, spells: [] };
  const d = newDuel({ heroes: [me, foes, pal, foes], cells: [A, foe, friend, by(8, 3)], walls: new Set(), first: 0 });
  return { ...d, turn: 9, players: d.players.map((p) => ({ ...p, hp: Math.max(1, Math.round(p.max * HALF)) })) };
}
const AIMS = [1, 2, 3, 4, 5, 6];
const SKIP = new Set(["hook", "mark", "unmark", "tune", "loose", "mute"]);
/** The bonuses someone got between two moments, the same ones together. */
function gained(was: Duel, d: Duel, who: number): Gain[] {
  const old = new Set(was.active);
  const sum = new Map<string, number>();
  for (const a of d.active) if (a.who === who && !old.has(a) && a.wait === 0 && !SKIP.has(a.stat)) sum.set(a.stat, (sum.get(a.stat) ?? 0) + a.value);
  return [...sum].map(([stat, value]) => ({ stat, value }));
}

/** What a spell does, tried on an opponent, on a friend and on oneself, as close as it can be cast. */
export function tried(cls: number, sheet: Sheet, spells: SimSpell[]): Facts[] {
  const rich = { ...sheet, ap: 40 };
  const rows = AIMS.map((n) => field(cls, rich, spells, null, by(0, n), by(n)));
  return spells.map((spell): Facts => {
    const cast = (aim: (n: number) => Cell) => {
      for (const n of AIMS) {
        const d = rows[n - 1];
        if (refusalIn(d, heroId(0), spell, aim(n)) !== null) continue;
        return { was: d, now: castIn(d, heroId(0), spell, aim(n), null).duel };
      }
      return null;
    };
    const [foe, ally, self] = [cast((n) => by(n)), cast((n) => by(0, n)), cast(() => A)];
    const life = (r: typeof foe, seat: number) => (r ? (unitOf(r.now, heroId(seat))?.hp ?? 0) - unitOf(r.was, heroId(seat))!.hp : 0);
    const got = ally ? gained(ally.was, ally.now, heroId(2)) : [];
    // More life to have is not a heal.
    const heal = got.some((g) => g.stat === "vit") ? 0 : Math.max(0, life(ally, 2));
    return {
      spell, hit: Math.max(0, -life(foe, 1)), heal, full: heal >= Math.floor(sheet.life * HALF) - 1, shield: got.find((g) => g.stat === "shield")?.value ?? 0,
      ally: got, foe: foe ? gained(foe.was, foe.now, heroId(1)) : [], self: self ? gained(self.was, self.now, heroId(0)) : [],
      move: spell.moves.map((m) => m.kind as string).sort((a, b) => (MOVES[b] ?? 0) - (MOVES[a] ?? 0))[0] ?? (foe || ally ? [foe, ally].some((r) => r && (["1", "2", "0"] as const).some((s) => { const [x, y] = [unitOf(r.was, heroId(Number(s))), unitOf(r.now, heroId(Number(s)))]; return x && y && (x.at.x !== y.at.x || x.at.y !== y.at.y); })) ? "swap" : null : null),
    };
  });
}

export const value = (l: Gain[], sign = 1) => l.reduce((n, g) => n + Math.max(0, sign * g.value) * (WORTH[g.stat] ?? 0), 0);
const main = (l: Gain[], sign = 1): Gain | undefined => l.filter((g) => WORTH[g.stat] && sign * g.value > 0).sort((a, b) => Math.abs(b.value) * WORTH[b.stat] - Math.abs(a.value) * WORTH[a.stat])[0];
export const cheap = (s: SimSpell) => Math.max(1, s.ap);

/** How good a spell is in a role, and what it shows there; null when it has no part in it. */
function part(f: Facts, role: Role, goal: Goal): { score: number; gain: Gain } | null {
  const { spell: s } = f;
  if (role === "hit") return f.hit > 0 ? { score: f.hit / cheap(s), gain: { stat: "hit", value: Math.round(f.hit) } } : null;
  if (role === "heal") return f.heal > 0 ? { score: f.full ? 1e6 : f.heal / cheap(s), gain: f.full ? { stat: "full", value: 0 } : { stat: "heal", value: Math.round(f.heal) } } : null;
  if (role === "boost") {
    if (s.id === ALCHEMY) return { score: 500, gain: { stat: "vial", value: 0 } };
    if (f.hit > 0) return null;
    const own = goal === "help" ? f.ally : [...f.self, ...f.ally.filter((g) => !f.self.some((x) => x.stat === g.stat))];
    const weak = f.foe.filter((g) => g.stat === "taken" && g.value > 0);
    const best = main([...own, ...weak].filter((g) => g.stat !== "shield"));
    return best ? { score: value([...own, ...weak]) / cheap(s), gain: best } : null;
  }
  if (role === "hinder") { const g = main(f.foe.filter((x) => ["ap", "mp", "range"].includes(x.stat)), -1); return g ? { score: -g.value * WORTH[g.stat] + f.hit / 100, gain: g } : null; }
  // A spell that strikes is taken for its blow, not for the cells it moves.
  if (role === "move") return f.move ? { score: (MOVES[f.move] ?? 1) * (f.hit > 0 ? 1 : 3) - s.ap / 10, gain: { stat: f.move, value: 0 } } : null;
  const armor = f.ally.concat(f.self).filter((g) => ["shield", "vit"].includes(g.stat) || g.stat.startsWith("res") || g.stat === "taken").find((g) => (g.stat === "taken" ? g.value < 0 : g.value > 0));
  return armor && !f.hit ? { score: Math.abs(armor.value), gain: { stat: armor.stat, value: Math.round(armor.value) } } : null;
}

const ME = at(2, 10);
/** The best turn on a target four cells away that resists nothing. */
function bestTurn(spells: SimSpell[], sheet: Sheet, more: Gain[] = []) {
  const add = (stat: string) => more.filter((g) => g.stat === stat).reduce((n, g) => n + g.value, 0);
  const { atk } = sheet;
  const chars = { ...atk.chars, earth: atk.chars.earth + add("str"), neutral: atk.chars.neutral + add("str"), fire: atk.chars.fire + add("int"), water: atk.chars.water + add("cha"), air: atk.chars.air + add("agi") };
  const s = solver(spells, { atk: { ...atk, chars, power: atk.power + add("power"), damage: atk.damage + add("dmg"), critDamage: atk.critDamage + add("critDmg") }, ap: sheet.ap + add("ap"), range: sheet.range + add("range"), crit: sheet.crit + add("crit") }, NO_RES, atk.level ?? 200);
  return s.walking({ places: { me: ME, dummy: { x: ME.x + 4, y: ME.y }, walls: new Set(), meBefore: null, dummyBefore: null, carried: false }, active: [], spent: 0, turn: 2, casts: [] }, sheet.mp + add("mp"));
}

/** The element someone hits hardest in. */
export const mainOf = ({ atk }: { atk: Sheet["atk"] }): ElementKey => {
  const worth = (k: ElementKey) => atk.chars[ELEMENT_OF[k]] + 5 * atk.elementDamage[ELEMENT_OF[k]];
  return (["str", "int", "cha", "agi"] as const).reduce((a, b) => (worth(b) > worth(a) ? b : a));
};

/** Twelve spells for this goal. `mate`: the friend to help. */
export function deckOf(cls: number, sheet: Sheet, goal: Goal, mate: Mate | null, all: SimSpell[] = spellsOf(cls)): Deck {
  const level = sheet.atk.level ?? 200;
  const spells = all.filter((s) => !s.common && !s.weapon && s.level <= level && usable(s));
  const facts = tried(cls, quiet(sheet), spells);
  const factOf = (id: number) => facts.find((f) => f.spell.id === id)!;
  const picks: Pick[] = [];
  const free = (s: SimSpell) => picks.length < DECK_SIZE && !picks.some((p) => pairOf(p.spell) === pairOf(s));
  const take = (f: Facts, role: Role) => { const p = part(f, role, goal); if (p && free(f.spell)) picks.push({ spell: f.spell, role, gain: p.gain }); return !!p; };

  const full = goal === "help" && mate ? null : bestTurn(spells, sheet);
  // The spells of the best turn come first, whatever they are.
  for (const { spell } of full?.steps ?? []) { const f = factOf(spell.id); for (const r of ["hit", "boost", "move"] as const) if (take(f, r)) break; }
  // A vial is only worth it filled with the element of the friend.
  const el = mate && goal === "help" ? ELEMENT_OF[mainOf(mate.sheet)] : null;
  const vial = facts.find((f) => f.spell.id === ALCHEMY);
  let filler: SimSpell | null = null;
  if (vial && el) {
    take(vial, "boost");
    const f = facts.filter((x) => x.spell.hits.some((h) => h.el === LETTER[el]) && x.spell.range.max > 0 && free(x.spell)).sort((a, b) => a.spell.ap - b.spell.ap || b.heal + b.shield - a.heal - a.shield)[0];
    if (f) { filler = f.spell; picks.push({ spell: f.spell, role: "boost", gain: { stat: "vial", value: 1 } }); }
  }
  for (const [role, n] of SHARE[goal]) {
    const list = facts.flatMap((f) => { const p = part(f, role, goal); return p ? [{ f, ...p }] : []; }).sort((a, b) => b.score - a.score);
    for (const { f } of list) if (picks.filter((p) => p.role === role).length < n) take(f, role);
  }
  for (const role of goal === "help" ? (["heal", "hinder", "hit", "boost", "hold", "move"] as const) : (["hit", "boost", "heal", "hold", "hinder", "move"] as const))
  {
    const most = Math.max(0, ...facts.map((f) => part(f, role, goal)?.score ?? 0));
    // A blow of another element than its own is no reason to take a spell.
    for (const f of facts.filter((x) => role !== "hit" || (part(x, role, goal)?.score ?? 0) > most * 0.3).sort((a, b) => (part(b, role, goal)?.score ?? 0) - (part(a, role, goal)?.score ?? 0))) take(f, role);
  }
  picks.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));

  const mine = picks.map((p) => p.spell);
  if (goal !== "help" || !mate) {
    const t = bestTurn(mine, sheet);
    const steps = t.steps.map((x): TurnStep => ({ spell: x.spell, on: x.damage > 0 ? "foe" : "self", gain: x.damage > 0 ? { stat: "hit", value: Math.round(x.damage) } : (picks.find((p) => p.spell.id === x.spell.id)?.gain ?? { stat: "hit", value: 0 }) }));
    return { picks, among: spells.length, own: { steps, damage: t.damage, all: (full ?? bestTurn(spells, sheet)).damage, ap: t.ap, loan: mine.some((s) => s.id === PRECIPITATION) && steps.some((s) => s.spell.id === PRECIPITATION) }, help: null };
  }
  return { picks, among: spells.length, own: null, help: helping(cls, sheet, mine, picks, factOf, mate, filler) };
}

/** Those that count in a turn: the ones played, the hardest hitting for their AP, and those that help it. */
function strongest(spells: SimSpell[], played: number[], sheet: Sheet): SimSpell[] {
  const worth = (s: SimSpell) => Math.max(0, ...(["neutral", "earth", "fire", "water", "air"] as const).map((e) => s.hits.filter((h) => h.el === LETTER[e]).reduce((n, h) => n + (((h.min + h.max) / 2) * (100 + sheet.atk.chars[e] + sheet.atk.power)) / 100 + sheet.atk.damage + sheet.atk.elementDamage[e], 0))) / cheap(s);
  const top = new Set([...spells].sort((a, b) => worth(b) - worth(a)).slice(0, 7));
  return spells.filter((s) => played.includes(s.id) || top.has(s) || (!s.hits.length && s.buffs.some((b) => b.min > 0 && WORTH[b.stat])));
}

/** A turn for a friend, played by the rules: the vial, the bonus that adds the most to its turn, then heals and hindrances with the AP left. */
function helping(cls: number, sheet: Sheet, mine: SimSpell[], picks: Pick[], factOf: (id: number) => Facts, mate: Mate, filler: SimSpell | null): Deck["help"] {
  const [FRIEND, FOE, SPOT] = [by(0, 2), by(3), by(1, 1)];
  const theirs = spellsOf(mate.cls).filter((s) => !s.common && usable(s) && s.level <= (mate.sheet.atk.level ?? 200));
  const first = bestTurn(theirs, mate.sheet);
  const before = first.damage;
  let d = field(cls, sheet, mine, mate, FRIEND, FOE);
  const start = unitOf(d, heroId(0))!.ap;
  const steps: TurnStep[] = [];
  const cast = (s: SimSpell, aim: Cell, on: TurnStep["on"], gain: Gain) => {
    if (steps.length >= 6 || refusalIn(d, heroId(0), s, aim) !== null) return false;
    d = castIn(d, heroId(0), s, aim, null).duel;
    steps.push({ spell: s, on, gain });
    return true;
  };
  const alchemy = mine.find((s) => s.id === ALCHEMY);
  if (alchemy && filler && cast(alchemy, SPOT, "ground", { stat: "vial", value: 0 })) cast(filler, SPOT, "ground", { stat: "vial", value: 1 });
  // Its bonuses, as many as add to the turn of the friend: some take the place of each other, so what it has in the end is what counts.
  const start0 = d;
  const useful = strongest(theirs, first.steps.map((x) => x.spell.id), mate.sheet);
  const left = picks.filter((p) => p.role === "boost" && p.spell !== alchemy && p.spell !== filler).map((p) => p.spell);
  let after = before;
  for (let n = 0; n < 2 && left.length; n++) {
    const tries = left.flatMap((s) => {
      if (refusalIn(d, heroId(0), s, FRIEND) !== null) return [];
      const more = gained(start0, castIn(d, heroId(0), s, FRIEND, null).duel, heroId(2)).filter((g) => WORTH[g.stat]);
      return [{ s, damage: bestTurn(useful, mate.sheet, more).damage }];
    }).sort((x, y) => y.damage - x.damage);
    const best = tries[0];
    if (!best || best.damage <= after || !cast(best.s, FRIEND, "ally", main(factOf(best.s.id).ally) ?? { stat: "hit", value: 0 })) break;
    after = best.damage;
    left.splice(left.indexOf(best.s), 1);
  }
  const rest = [...picks.filter((p) => p.role === "heal" && p.gain.stat !== "full"), ...picks.filter((p) => p.role === "hinder"), ...picks.filter((p) => p.role === "hit")];
  const once = new Set<Role>();
  for (const round of [0, 1]) for (const p of rest) if (round || !once.has(p.role)) { if (cast(p.spell, p.role === "heal" ? FRIEND : FOE, p.role === "heal" ? "ally" : "foe", p.gain)) once.add(p.role); }
  return { steps, before, after, ap: start, loan: steps.some((x) => x.spell.id === PRECIPITATION), vial: taken(d) };
}

/** What the friend gets when it strikes the full vial, with its cheapest blow that can. */
function taken(all: Duel): NonNullable<Deck["help"]>["vial"] {
  const vial = unitsOf(all).find((u) => u.mate && isVial(u.mate.creature.id));
  if (!vial || [null, "empty"].includes(vialIn(all, vial))) return null;
  const pal = unitOf(all, heroId(2))!;
  // Beside the vial, with all its AP, as when its own turn comes.
  const d: Duel = { ...all, playing: 2 };
  for (const s of [...pal.spells].filter((x) => x.hits.length).sort((a, b) => a.ap - b.ap)) {
    if (refusalIn(d, pal.id, s, vial.at) !== null) continue;
    const now = castIn(d, pal.id, s, vial.at, null).duel;
    const got = gained(d, now, pal.id).find((g) => ["str", "int", "cha", "agi"].includes(g.stat));
    if (got) return { heal: Math.round((unitOf(now, pal.id)?.hp ?? 0) - pal.hp), stat: got.stat, value: got.value, ap: s.ap };
  }
  return null;
}
