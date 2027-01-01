import rawScripts from "../data/spell-scripts.json";
import rawStates from "../data/spell-states.json";
import type { BuffStat } from "../spell-damage";
import { inZone, type Cell } from "./grid";

/**
 * The real rules of the spells, as the game data give them: for each rank of a spell, its lines one by one (what it does, to whom, where, for how long, on what event).
 * duel-script.ts runs them. Written for the classes whose spells hang together by dozens of states (masks, bombs, cards, runes, Téléfrags...), where reading each one by hand would fail.
 */
export type Line = {
  /** Its rank in the spell, for the bonuses that stack. */
  n: number;
  /** What it does: an effect id of the game (effects). */
  a: number; dice: number; side: number; value: number;
  who: Mask; shape: number; p1: number; p2: number;
  /** Turns it lasts, turns before it starts, and those of an effect that waits for something. */
  turns: number; wait: number; held: number;
  /** The events it waits for; null = at once. */
  on: string[] | null;
  /** States that keep it from being laid, when that is only read as the spell is cast. */
  unless?: number[];
  /** Nothing makes it shorter. */
  firm: boolean;
  /** One line at random among those of a group, by weight. */
  odds: number; group: number;
  /** The zone ends at the first one met. */
  stop: boolean;
  /** Only those its centre sees. */
  seen: boolean;
  /** Also those who are carried. */
  high: boolean;
  /** % lost per cell from the centre, at most this many times. */
  fade: [number, number] | null;
};
/** Who a line is for. `side`: letters of the sides and kinds; `own`: only the caster's side of the board (its summoner, its summons); the rest: states and creatures asked for or refused. */
export type Mask = {
  /** a, A, g, c, C, h, l, m, d, i, j, s and the same in capitals. */
  kinds: string; own: boolean | null; with: number[]; without: number[]; byWith: number[]; byWithout: number[];
  /** Creatures: one of these; none of these. Also for the caster. */
  only: number[]; but: number[]; byOnly: number[]; byBut: number[];
  /** Classes, by their number in the game. */
  breed: number[]; notBreed: number[];
  /** Life left, in %: at most, or more than. */
  under: number | null; over: number | null; byUnder: number | null; byOver: number | null;
  /** T: swapped by the teleport just before. U: just summoned. O: who set the effect off. K: carried by the caster. R, r: through a portal or not. */
  just: boolean; born: boolean; source: boolean | null; carried: boolean; portal: boolean | null;
  /** With a shield, or without. */
  shielded: boolean | null;
  /** The auras of a Bellaphone: one stands in one of these, bears one of them, or not. `by`: asked of the caster. */
  aura: { ids: number[]; in: boolean; on: boolean; by: boolean }[];
  /** Counters of the caster. */
  counts: { id: number; op: string; n: number }[];
  /** What nobody reads yet. */
  extra: string[];
};
export type Rank = { spell: number; grade: number; perTurn: number | null; perTarget: number | null; cooldown: number; maxStack: number | null; needs: Need | null; /** It cannot be cast through a portal; or on a cell that has one. */ direct?: true; bare?: true; lines: Line[]; crit: Line[] | null };
/** States a caster must have or not: "one of these lists", each "all of these". */
export type Need = { state: number; on: boolean }[][];

type RawMore = { t?: number; w?: number; g?: string; e?: number; f?: 1; r?: number; h?: number; s?: 1; v?: 1; c?: 1; d?: [number, number] };
type RawLine = (number | string | RawMore)[];
type RawRank = [number, { t?: number; g?: number; c?: number; s?: number; h?: string; x?: 1; y?: 1 }, RawLine[], RawLine[]?];
const DATA = rawScripts as unknown as Record<string, RawRank[]>;
const { states: STATES, starts: STARTS, firsts: FIRSTS } = rawStates as unknown as { firsts: Record<string, [number, number, number?][]>; states: Record<string, [string, string, string | 0, 0 | 1, string?, (0 | 1)?, 1?]>; starts: Record<string, Record<string, [number, number]>> };

const masks = new Map<string, Mask>();
function maskOf(text: string): Mask {
  const known = masks.get(text);
  if (known) return known;
  const m: Mask = { kinds: "", own: null, with: [], without: [], byWith: [], byWithout: [], only: [], but: [], byOnly: [], byBut: [], breed: [], notBreed: [], under: null, over: null, byUnder: null, byOver: null, just: false, born: false, source: null, carried: false, portal: null, shielded: null, aura: [], counts: [], extra: [] };
  // Braces hold commas of their own.
  for (const raw of text.match(/[^,{]+(\{[^}]*\})?/g) ?? []) {
    const by = raw.startsWith("*");
    const t = by ? raw.slice(1) : raw;
    const n = Number(t.slice(1));
    const aura = /^([IiHh])(?:CH|ch)\{?([\d,]+)\}?$/.exec(t);
    const count = by && /^Ct(\d+)([=<>!])(\d+)$/.exec(t);
    if (aura) m.aura.push({ ids: aura[2].split(",").map(Number), in: aura[1].toUpperCase() === "I", on: aura[1] < "a", by });
    else if (count) m.counts.push({ id: Number(count[1]), op: count[2], n: Number(count[3]) });
    else if (/^[a-zA-Z]$/.test(t)) {
      if (t === "P" || t === "p") m.own = t === "P";
      else if (t === "T") m.just = true;
      else if (t === "U") m.born = true;
      else if (t === "O" || t === "o") m.source = t === "O";
      else if (t === "K") m.carried = true;
      else if (t === "R" || t === "r") m.portal = t === "R";
      else if ("uxqQ".includes(t)) continue;
      else m.kinds += t;
    } else if (t[0] === "E") (by ? m.byWith : m.with).push(n);
    else if (t[0] === "e") (by ? m.byWithout : m.without).push(n);
    else if (t[0] === "F") (by ? m.byOnly : m.only).push(n);
    else if (t[0] === "f") (by ? m.byBut : m.but).push(n);
    else if (t === "PB" || t === "pb") m.shielded = t === "PB";
    else if (t[0] === "B") m.breed.push(n);
    else if (t[0] === "b") m.notBreed.push(n);
    else if (t[0] === "V") { if (by) m.byUnder = n; else m.under = n; }
    else if (t[0] === "v") { if (by) m.byOver = n; else m.over = n; }
    else m.extra.push(raw);
  }
  masks.set(text, m);
  return m;
}
export const POINT = 80;
function lineOf(r: RawLine, n: number): Line {
  const last = r.at(-1);
  const more: RawMore = typeof last === "object" ? last : {};
  const [a, dice, side, value, who, shape = 0, p1 = 0, p2 = 0] = (typeof last === "object" ? r.slice(0, -1) : r) as [number, number, number, number, string, number?, number?, number?];
  return {
    n, a, dice, side, value, who: maskOf(who), shape: shape || POINT, p1, p2, turns: more.t ?? 0, wait: more.w ?? 0, held: more.e ?? 0, on: more.g ? more.g.split("|") : null,
    firm: !!more.f, odds: more.r ?? 0, group: more.h ?? 0, stop: !!more.s, seen: !!more.v, high: !!more.c, fade: more.d && shape && shape !== POINT ? more.d : null,
  };
}
/** "HS=98|(HS=99&HS!7)" */
function needOf(text: string): Need {
  const parse = (s: string): Need => {
    let depth = 0;
    const cut = (sep: string) => { const out = [""]; for (const c of s) { if (c === "(") depth++; if (c === ")") depth--; if (c === sep && !depth) out.push(""); else out[out.length - 1] += c; } return out; };
    const or = cut("|");
    if (or.length > 1) return or.flatMap(parse);
    const and = cut("&");
    if (and.length > 1) return and.map(parse).reduce((all, x) => all.flatMap((l) => x.map((y) => [...l, ...y])));
    if (s.startsWith("(")) return parse(s.slice(1, -1));
    const m = /^HS([=!])(\d+)$/.exec(s);
    return [m ? [{ state: Number(m[2]), on: m[1] === "=" }] : []];
  };
  return parse(text);
}

/** A line that waits for a blow, "while this state is not there", beside the one that brings the state: it is read when the spell is cast, or it would never go off (what a full vial holds). */
function settled(lines: Line[]): Line[] {
  const brought = new Set(lines.flatMap((l) => (l.a === 950 && !l.on ? [l.value] : [])));
  return lines.map((l) => {
    const own = l.on?.includes("D") ? l.who.without.filter((s) => brought.has(s)) : [];
    return own.length ? { ...l, unless: own, who: { ...l.who, without: l.who.without.filter((s) => !own.includes(s)) } } : l;
  });
}

const ranks = new Map<string, Rank | null>();
/** A rank of a spell; without a rank, or when it has no such one, its best. */
export function rankOf(spell: number, grade?: number): Rank | null {
  const id = `${spell}.${grade ?? ""}`;
  let r = ranks.get(id);
  if (r === undefined) {
    const l = DATA[spell];
    const raw = l && (l.find((x) => x[0] === grade) ?? l.reduce((a, b) => (b[0] > a[0] ? b : a)));
    r = raw ? { spell, grade: raw[0], perTurn: raw[1].t ?? null, perTarget: raw[1].g ?? null, cooldown: raw[1].c ?? 0, maxStack: raw[1].s ?? null, needs: raw[1].h ? needOf(raw[1].h) : null, ...(raw[1].x ? { direct: true as const } : {}), ...(raw[1].y ? { bare: true as const } : {}), lines: settled(raw[2].map((l, i) => lineOf(l, raw[0] * 1000 + i))), crit: raw[3] ? settled(raw[3].map((l, i) => lineOf(l, raw[0] * 1000 + i))) : null } : null;
    ranks.set(id, r);
  }
  return r;
}
/** Is this spell played line by line? */
export const isScripted = (spell: number) => spell in DATA;
/** What a creature casts on itself when it comes: its passives. */
export const startOf = (creature: number, rank: number): [number, number] | null => STARTS[creature]?.[rank] ?? null;

/** What a fighter casts on itself when the fight begins: the passives of its class, and those of the spells it knows. */
/** The Bellauras: one only, that of the lineage spell. */
const LINEAGE = [33262, 33263, 33264, 33265, 33266, 33267];
export const firstsOf = (cls: string, spells: { id: number }[]) => (FIRSTS[breedOf(cls)] ?? []).filter(([, of]) => !of || spells.some((s) => s.id === of)).filter(([id], i, l) => !LINEAGE.includes(id) || l.findIndex((x) => LINEAGE.includes(x[0])) === i).sort((a, b) => Number(a[1] !== 0) - Number(b[1] !== 0)).map(([id, , grade]) => [id, grade] as const);

export type Flag = "steady" | "grounded" | "fixed" | "loose" | "free" | "peaceful" | "unhealable" | "mute" | "disarmed" | "safe" | "safeNear" | "safeFar";
const flags = new Map<number, Flag[]>();
/** What a state of the game does by itself. */
export function flagsOf(state: number): Flag[] {
  let f = flags.get(state);
  if (!f) flags.set(state, (f = STATES[state]?.[2] ? (String(STATES[state][2]).split(",") as Flag[]) : []));
  return f;
}
export const stateName = (state: number): [string, string] | null => (STATES[state] ? [STATES[state][0], STATES[state][1] && !STATES[state][1].startsWith("[!]") ? STATES[state][1] : STATES[state][0]] : null);
/** The icon the game shows over whoever is in that state, when there is one, and whether it counts the turns. */
export const stateIcon = (state: number): { icon: string; timed: boolean; /** Only its bearer sees it. */ own: boolean } | null => (STATES[state]?.[4] ? { icon: STATES[state][4], timed: STATES[state][5] === 1, own: STATES[state][6] === 1 } : null);
/** The same for the classes played by rules of their own (Féca, Osamodas, Iop, Sacrieur, Forgelance): the state of the game behind a line of the simulator. */
const OF_LINE: Partial<Record<BuffStat, number>> = { condemned: 5184, sentence: 7215, ataraxia: 2742, relay: 6291, ritual: 1241, parade: 3378, embrace: 3680, noa: 6990 };
export const lineState = (a: { stat: BuffStat; value?: number; mark?: number }): number | null => (a.stat === "mark" ? (a.mark ?? null) : a.stat === "storm" ? (a.value! > 1 ? 591 : 590) : (OF_LINE[a.stat] ?? null));
/** Souffrance 1 to 10, one after the other. */
export const painState = (level: number) => 615 + Math.min(10, level);
/** "Tour Roublard" comes back every turn, and only times its bombs. */
const CLOCKS = new Set([2483]);
/** States the game keeps to itself. */
export const isSilent = (state: number) => !STATES[state] || STATES[state][3] === 1 || CLOCKS.has(state);

/** States that no spell gives: they only say that a fighter knows a spell, at which rank ("Mot de Jouvence rang 3", "Téléportation (sélection)", "Karcham"). By the name of the spell, lower case. */
let known: Map<string, number[]> | null = null;
/** The states of who knows this spell at its best. */
export function knows(name: string): number[] {
  if (!known) {
    known = new Map();
    const given = new Set<number>();
    const asked = new Set<number>();
    for (const list of Object.values(DATA)) for (const r of list) {
      for (const l of [...r[2], ...(r[3] ?? [])]) { if (l[0] === 950) given.add(Number(l[3])); for (const m of String(l[4]).matchAll(/(?:^|,)\*?E(\d+)/g)) asked.add(Number(m[1])); }
      for (const m of (r[1].h ?? "").matchAll(/HS=(\d+)/g)) asked.add(Number(m[1]));
    }
    const best = new Map<string, { rank: number; state: number }>();
    for (const s of asked) {
      const text = STATES[s]?.[0];
      const m = text && /^(.+?)(?: rang (\d+)| \(sélection\))?$/i.exec(text);
      if (!m) continue;
      const k = m[1].toLowerCase();
      if (!m[2] && given.has(s)) continue;
      if (!m[2]) known.set(k, [...(known.get(k) ?? []), s]);
      else if (Number(m[2]) > (best.get(k)?.rank ?? 0)) best.set(k, { rank: Number(m[2]), state: s });
    }
    // Its best rank is given at the start of the fight: a lower one beside it would play the spell twice.
    for (const [k, b] of best) if (!given.has(b.state)) known.set(k, [...(known.get(k) ?? []), b.state]);
  }
  return known.get(name.toLowerCase()) ?? [];
}
/** Everybody, wherever they stand. */
export const EVERYWHERE = new Set([97, 65]);
export const inLine = (l: Pick<Line, "shape" | "p1" | "p2">, from: Cell, aim: Cell, c: Cell) => EVERYWHERE.has(l.shape) || inZone(l.shape, l.p1, l.p2, from, aim, c);

/** Lines that lay a trap, a glyph or a rune that casts a spell. */
export const LAYS = new Set([400, 401, 402, 1091, 1165, 2022]);

/** One rule asked by its caster, kept until something happens to who bears it. */
export type Hook = { line: Line; spell: number; grade: number; by: number; crit: boolean; /** The spell its caster chose. */ root: number; /** The cell it was cast on. */ aim: Cell };
/** What changes a spell for a while: an action of the game and its number. */
export type Tune = { a: number; n: number; /** The bounds of a counter. */ span?: [number, number] };
/** An aura and its size, an aura put out, a counter, a threshold of life: held as tunes. */
export const AURA = 403;
export const HUSH = 404;
export const COUNTER = 4070;
export const FLOOR = 2872;
export const TUNES = new Set([280, 281, 285, 287, 289, 290, 291, 293, 294, 295, 296, 297, 299, 314, 798, 2905, 2906, 2935]);
/** The classes of the game, by the name of their page. */
const BREEDS: Record<string, number> = { feca: 1, osamodas: 2, enutrof: 3, sram: 4, xelor: 5, ecaflip: 6, eniripsa: 7, iop: 8, cra: 9, sadida: 10, sacrieur: 11, pandawa: 12, roublard: 13, zobal: 14, steamer: 15, eliotrope: 16, huppermage: 17, ouginak: 18, forgelance: 20, bellaphone: 21 };
export const breedOf = (cls: string) => BREEDS[cls] ?? (Number(cls) || 0);
/** Classes played line by line. */
export const SCRIPTED = new Set([3, 4, 5, 6, 7, 9, 10, 12, 13, 14, 15, 16, 17, 18, 21]);

export const EL: Record<number, "w" | "e" | "a" | "f" | "n" | "b" | "z"> = { 96: "w", 97: "e", 98: "a", 99: "f", 100: "n", 2822: "b", 2832: "z", 91: "w", 92: "e", 93: "a", 94: "f", 95: "n", 2828: "b" };
export const STEALS = new Set([91, 92, 93, 94, 95, 2828]);
export const HEALS: Record<number, "w" | "e" | "a" | "f" | "b"> = { 108: "f", 2998: "w", 2999: "a", 3000: "e", 3002: "b" };
/** Life in %: whose, and which part. */
export const FLESH: Record<number, ["now" | "gone" | "eroded", "n" | "w" | "e"]> = { 89: ["now", "n"], 86: ["now", "e"], 279: ["gone", "n"], 275: ["gone", "w"], 1092: ["eroded", "n"] };
/** Characteristics up or down. */
export const STATS: Record<number, [BuffStat, 1 | -1]> = {
  111: ["ap", 1], 120: ["ap", 1], 128: ["mp", 1], 116: ["range", -1], 117: ["range", 1], 112: ["dmg", 1], 145: ["dmg", -1], 138: ["power", 1], 186: ["power", -1], 115: ["crit", 1], 171: ["crit", -1],
  118: ["str", 1], 119: ["agi", 1], 123: ["cha", 1], 126: ["int", 1], 125: ["vit", 1], 752: ["flee", 1], 754: ["flee", -1], 753: ["lock", 1], 755: ["lock", -1], 160: ["apDodge", 1], 162: ["apDodge", -1], 161: ["mpDodge", 1], 163: ["mpDodge", -1],
  410: ["apLoss", 1], 411: ["apLoss", -1], 412: ["mpLoss", 1], 413: ["mpLoss", -1], 414: ["pushDmg", 1], 2415: ["pushDmg", -1], 416: ["pushRes", 1], 417: ["pushRes", -1], 418: ["critDmg", 1], 419: ["critDmg", -1], 420: ["critRes", 1], 421: ["critRes", -1], 178: ["heal", 1],
  776: ["erosion", 1], 1076: ["res", 1], 215: ["resEarth", -1], 216: ["resWater", -1], 217: ["resAir", -1], 218: ["resFire", -1], 219: ["res", -1], 1171: ["finalDmg", 1], 1172: ["finalDmg", -1], 2800: ["meleeDmg", 1], 2801: ["meleeDmg", -1], 2804: ["rangedDmg", 1], 2805: ["rangedDmg", -1],
  2803: ["meleeRes", 1], 2802: ["meleeRes", -1], 2806: ["rangedRes", -1], 2807: ["rangedRes", 1], 2812: ["spellDmg", 1], 2809: ["weaponDmg", -1], 1144: ["weaponPower", 1], 2971: ["finalHeal", 1], 182: ["summons", 1],
};
export const THEFT: Record<number, BuffStat> = { 266: "cha", 268: "agi", 269: "int", 271: "str", 320: "range" };
/** AP and MP taken: the stat, whether it can be dodged, whether the caster gets them. */
export const TAKEN: Record<number, ["ap" | "mp", boolean, boolean]> = { 168: ["ap", false, false], 169: ["mp", false, false], 1079: ["ap", true, false], 1080: ["mp", true, false], 84: ["ap", true, true], 77: ["mp", true, true] };
/** Changes to the damage taken, which look at the blow: they never go off by themselves. */
export const SOFT = new Set([1163, 265, 215, 216, 217, 218, 219]);
/** They work on a cell, whoever stands there or not. */
export const ON_CELL = new Set([4, 51, 181, 180, 1008, 1011, 400, 401, 402, 1091, 1165, 2022, 2960, 783, 1043, 1026, 2023, 1097, 1181, 1183]);
export const LAUNCHES = new Set([792, 793, 1160, 1017, 1018, 1019, 2017, 2160, 2792, 2793, 2794, 2795, 2960]);
/** Everything the fight can play. The rest is told on the screen as left out. */
const KNOWN = new Set([...[EL, HEALS, FLESH, STATS, THEFT, TAKEN].flatMap((t) => Object.keys(t).map(Number)), ...SOFT, ...ON_CELL, ...LAUNCHES, ...TUNES,
  5, 6, 8, 50, 51, 141, 150, 202, 405, 406, 1406, 765, 786, 90, 950, 951, 952, 1016, 1020, 1031, 1033, 1036, 1040, 1041, 1042, 1045, 1048, 1061, 1075, 1078, 1099, 1100, 1103, 1104, 1105, 1106, 1109, 1159, 1223, 2796, 2973, 781, 782, 1026, 1101, 2023, 2027, 1009, 1027, 1097, 1181, 1182, 1183, AURA, HUSH, 434, COUNTER, 4071, 4072, 4073, 2184, FLOOR, 2853]);

const wholes = new Map<number, boolean>();
/** Is every line of this spell played, and of those it launches? */
export function isWhole(spell: number, on = new Set<string>()): boolean {
  const known = wholes.get(spell);
  if (known !== undefined) return known;
  const all = (id: number, grade?: number): boolean => {
    const r = rankOf(id, grade);
    if (!r) return false;
    const k = `${id}.${r.grade}`;
    if (on.has(k)) return true;
    on.add(k);
    return r.lines.every((l) => KNOWN.has(l.a) && !l.who.extra.length && (!(LAUNCHES.has(l.a) || LAYS.has(l.a)) || all(l.dice, l.side)));
  };
  const ok = all(spell);
  wholes.set(spell, ok);
  return ok;
}


/** The creatures a spell puts on the board, itself or through those it sets off. */
export function bredBy(spell: number, on = new Set<string>(), grade?: number): number[] {
  const r = rankOf(spell, grade);
  if (!r || on.has(`${spell}.${r.grade}`)) return [];
  on.add(`${spell}.${r.grade}`);
  return r.lines.flatMap((l) => ([181, 1008, 1011, 405, 2796].includes(l.a) ? [l.dice] : LAUNCHES.has(l.a) || LAYS.has(l.a) ? bredBy(l.dice, on, l.side || undefined) : []));
}

/** What stops a spell from being whole: the effects nobody plays, and the parts of masks nobody reads. For the tests. */
export function gaps(spell: number, grade?: number, on = new Set<string>()): string[] {
  const r = rankOf(spell, grade);
  if (!r) return [`${spell}.${grade ?? ""}?`];
  if (on.has(`${spell}.${r.grade}`)) return [];
  on.add(`${spell}.${r.grade}`);
  return [...new Set(r.lines.flatMap((l) => [...(KNOWN.has(l.a) ? [] : [String(l.a)]), ...l.who.extra, ...(LAUNCHES.has(l.a) || LAYS.has(l.a) ? gaps(l.dice, l.side, on) : [])]))];
}
