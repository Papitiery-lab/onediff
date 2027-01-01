// Builds src/games/dofus/data/spell-scripts.json: the real effect lines of the spells that the simulator runs one by one (what only draws the tooltip is left out).
// Run after dofus-snapshot.mjs: DOFUS_RAW=/folder/of/the/raw/files node scripts/dofus-spell-scripts.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { rowsOf } from "./dofus-raw.mjs";

const DATA = new URL("../src/games/dofus/data/", import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, DATA), "utf8"));
/** Classes whose spells were read by hand, and played by rules of their own: Féca, Osamodas, Iop, Sacrieur, Forgelance. */
const BY_HAND = new Set([1, 2, 8, 11, 20]);
/** Lines that launch another spell (its id, its rank), and lines that lay something down that casts one. */
const LAUNCH = new Set([792, 793, 1160, 1017, 1018, 1019, 2017, 2160, 2792, 2793, 2794, 2795, 2960, 400, 401, 402, 1091, 1165, 2022]);
const SUMMON = new Set([181, 405, 1008, 1011, 2796]);
/** Drawings, tooltips and the like. A random line stays: it takes its share of the draw. */
const IDLE = new Set([666, 149, 335, 1060, 2048, 2188, 2868, 3792, 3793, 4074]);

const known = new Map();
function ranks(ids) {
  for (const i of new Set(ids)) if (!known.has(i)) known.set(i, rowsOf("spell_levels", "spellId", [i]).sort((a, b) => a.grade - b.grade));
}
const idOf = (e) => e.actionId || e.effectId;
const kept = (e) => !e.forClientOnly && !(idOf(e) === 1160 && e.diceNum === COUNTED) && (!IDLE.has(idOf(e)) || e.random > 0);

/** "Sorts initiaux": what each class casts on itself when the fight begins, by its type in the data. */
const FIRST = { 684: 6, 692: 3, 698: 10, 1333: 14, 1992: 9, 1993: 12, 1995: 4, 1998: 7, 1999: 5, 2000: 17, 2002: 15, 2003: 16, 2004: 13, 2598: 12, 4383: 21, 4385: 21, 4438: 21 };
/** The passives of a class whose name in the data does not say so. */
const PASSIVE = new Map([[14377, 1], [21982, 1], [20488, 1], [14631, 1], [32780, 1], [21978, 1], [33268, 1]]);
/** The Bellaura a Bellaphone starts with comes with its great spell. */
const BELLS = { 33262: 33233, 33263: 33227, 33264: 33220, 33265: 33208, 33266: 33214, 33267: 33202 };
/** What the Bellauras do to who comes in or goes out (duel-bells.ts). */
const RINGS = [[33270, 1], [33271, 1], [33272, 1], [33273, 1], [33274, 1], [33275, 1], [33254, 2], [33256, 2], [33258, 1]];
/** The simulator counts by itself who stands in a Bellaura. */
const COUNTED = 33283;
const creatures = read("creatures.json");
const roots = [...read("spells.json").filter((s) => !BY_HAND.has(s.c)), ...read("common-spells.json")].map((s) => s.i);
/**
 * The rank a passive starts the fight with. The ranks of some are not levels but steps, one setting off the next (Marée: low tide, then the change of tide, ...): the best
 * rank that no other one sets off, and the first one when they go round in circles (Périscope). Marée is told by hand: two of its steps are set off by the spell itself.
 */
const HEAD = { 29129: 1 };
function headOf(i) {
  ranks([i]);
  const l = known.get(i);
  if (HEAD[i] || l.length < 2) return HEAD[i] ?? null;
  const set = new Set(l.flatMap((r) => r.effects.filter((e) => [...LAUNCH, 1406].includes(idOf(e)) && e.diceNum === i && e.diceSide !== r.grade).map((e) => e.diceSide)));
  // A spell nobody steps through keeps its best rank.
  return set.size ? (l.findLast((r) => !set.has(r.grade)) ?? l[0]).grade : null;
}
/** Class -> [spell, name]: the name of the spell one must know, or null when the whole class has it. */
const firsts = {};
const openers = [];
{
  const names = new Map(read("spells.json").map((s) => [`${s.c} ${s.n.toLowerCase()}`, s.i]));
  const own = (rowsOf("spells", "typeId", Object.keys(FIRST))).filter((s) => s.adminName?.startsWith("Sort initial") || PASSIVE.has(s.id)).sort((a, b) => a.id - b.id);
  for (const s of own) (firsts[FIRST[s.typeId]] ??= []).push([s.id, BELLS[s.id] ?? names.get(`${FIRST[s.typeId]} ${s.name.fr.toLowerCase()}`) ?? 0, ...(PASSIVE.has(s.id) ? [PASSIVE.get(s.id)] : FIRST[s.typeId] === 21 ? [1] : headOf(s.id) ? [headOf(s.id)] : [])]);
  openers.push(...own.filter((s) => !PASSIVE.has(s.id) && FIRST[s.typeId] !== 21).map((s) => [s.id, headOf(s.id)]));
  RINGS.push(...own.filter((s) => FIRST[s.typeId] === 21).map((s) => [s.id, 1]));
}
// The bombs of a Roublard: explosion, thrown on somebody, wall (duel-bombs.ts), at every rank a bomb can have.
const BOMBS = [13455, 13456, 13458, 13467, 13459, 13461, 13462, 13463, 13465, 13504, 13503, 13501];
const states = new Map();
const missing = new Set();
/** One line: [action, dice, side, value, who, shape, p1, p2, more]. */
function line(e) {
  const z = e.zoneDescr ?? {};
  const more = {
    ...(e.duration ? { t: e.duration } : {}), ...(e.delay ? { w: e.delay } : {}), ...((e.triggers || "I") !== "I" ? { g: e.triggers } : {}), ...(e.effectTriggerDuration ? { e: e.effectTriggerDuration } : {}),
    ...(e.dispellable !== 1 ? { f: 1 } : {}), ...(e.random ? { r: Math.round(e.random * 100) / 100, ...(e.group ? { h: e.group } : {}) } : {}), ...(z.isStopAtTarget ? { s: 1 } : {}), ...(z.includeCarried ? { c: 1 } : {}), ...(z.onlyAffectIfInSightLine ? { v: 1 } : {}),
    ...(z.damageDecreaseStepPercent ? { d: [z.damageDecreaseStepPercent, z.maxDamageDecreaseApplyCount] } : {}),
  };
  const shape = z.shape || 80;
  if (String.fromCharCode(shape) === "P") delete more.d;
  const flat = String.fromCharCode(shape) === "P" ? [0] : [shape, z.param1 ?? 0, z.param2 ?? 0];
  const all = [idOf(e), e.diceNum, e.diceSide, e.value, e.targetMask ?? "", ...(flat.length === 1 && !Object.keys(more).length ? [] : flat), ...(Object.keys(more).length ? [more] : [])];
  return all;
}
const out = {};
const done = new Set();
/** `grade` null = the best one. */
let queue = [...roots.map((i) => [i, null]), ...openers, ...[...PASSIVE].map(([i, grade]) => [i, grade]), ...RINGS, ...BOMBS.flatMap((i) => [[i, 1], [i, 2], [i, 3]])];
/** Creature -> its ranks on the board; then what it casts on itself as it comes. */
const spawned = new Map();
const starts = {};
function starters(list) {
  const monsters = rowsOf("monsters", "id", [...new Set(list.map(([c]) => c))]);
  const wanted = list.flatMap(([c, grade]) => { const m = monsters.find((x) => x.id === c); const g = m?.grades.find((x) => x.grade === grade) ?? m?.grades.at(-1); return g?.startingSpellId ? [[c, grade, g.startingSpellId]] : []; });
  const levels = rowsOf("spell_levels", "id", [...new Set(wanted.map((w) => w[2]))]);
  return wanted.flatMap(([c, grade, id]) => { const l = levels.find((x) => x.id === id); if (!l) return []; (starts[c] ??= {})[grade] = [l.spellId, l.grade]; return [[l.spellId, l.grade]]; });
}
while (queue.length) {
  ranks(queue.map(([i]) => i));
  const next = [];
  const born = [];
  for (const [i, grade] of queue) {
    const l = known.get(i);
    const r = l.find((x) => x.grade === grade) ?? l.at(-1);
    if (!r) { missing.add(i); continue; }
    if (done.has(`${i}.${r.grade}`)) continue;
    done.add(`${i}.${r.grade}`);
    const lines = r.effects.filter(kept);
    const crit = (r.criticalEffect ?? []).filter(kept);
    const limits = {
      ...(r.maxCastPerTurn > 0 ? { t: r.maxCastPerTurn } : {}), ...(r.maxCastPerTarget > 0 ? { g: r.maxCastPerTarget } : {}), ...(r.minCastInterval > 0 ? { c: r.minCastInterval } : {}), ...(r.maxStack > 0 ? { s: r.maxStack } : i >= 33270 && i <= 33275 ? { s: 1 } : {}),
      ...(r.statesCriterion ? { h: r.statesCriterion } : {}), ...(r.portalProjectionForbidden ? { x: 1 } : {}), ...(r.needCellWithoutPortal ? { y: 1 } : {}),
    };
    (out[i] ??= []).push([r.grade, limits, lines.map(line), ...(crit.length ? [crit.map(line)] : [])]);
    for (const e of [...lines, ...crit]) {
      const a = idOf(e);
      if (LAUNCH.has(a)) next.push([e.diceNum, e.diceSide]);
      if (a === 950 || a === 951 || a === 952) states.set(e.value, null);
      if (SUMMON.has(a) && !spawned.has(`${e.diceNum}.${e.diceSide}`)) {
        spawned.set(`${e.diceNum}.${e.diceSide}`, true);
        born.push([e.diceNum, e.diceSide]);
        const c = creatures[e.diceNum];
        if (!c) console.log("créature inconnue", e.diceNum, "sort", i);
        else next.push(...c.s.map((s) => [s, null]));
      }
    }
    for (const m of [...lines, ...crit].flatMap((e) => (e.targetMask ?? "").match(/[eE]\d+/g) ?? [])) states.set(Number(m.slice(1)), null);
    for (const m of (r.statesCriterion ?? "").match(/\d+/g) ?? []) states.set(Number(m), null);
  }
  if (born.length) next.push(...starters(born));
  queue = next;
}
/** What a state does, by the names of the simulator. */
const FLAGS = { cantBePushed: "steady", cantSwitchPosition: "grounded", cantBeMoved: "fixed", cantTackle: "loose", cantBeTackled: "free", cantDealDamage: "peaceful", incurable: "unhealable", preventsSpellCast: "mute", preventsFight: "disarmed", invulnerable: "safe", invulnerableMelee: "safeNear", invulnerableRange: "safeFar" };
/** Then its icon over the heads, and whether the game writes the turns left on it. The pictures: public/games/dofus/ankama/states. */
const table = {};
/** States given by the classes read by hand: only their name and icon are used (lineState in poutch/script.ts). */
for (const i of [269, 375, 376, 590, 591, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 1241, 2742, 3378, 3680, 5184, 6291, 6990, 7215]) states.set(i, null);
const ids = [...states.keys()].filter((i) => i > 0).sort((a, b) => a - b);
const rows = rowsOf("spell_states", "id", ids);
const clean = (s) => (s ?? "").replace(/<[^>]*>/g, "").replace(/\{\{[^,}]*(?:,[^,}]*)*::?([^}]*)\}\}/g, "$1").trim();
for (const s of rows) if (states.has(s.id)) table[s.id] = [clean(s.name?.fr), clean(s.name?.en), Object.keys(FLAGS).filter((f) => s[f]).map((f) => FLAGS[f]).join() || 0, s.isSilent ? 1 : 0, ...(s.icon ? [s.icon.replace(/^state/, ""), s.displayTurnRemaining ? 1 : 0, ...(s.isSilent && s.iconVisibilityMask === 1 ? [1] : [])] : [])];
writeFileSync(new URL("spell-scripts.json", DATA), JSON.stringify(out).replace(/\],"(\d)/g, '],\n"$1') + "\n");
writeFileSync(new URL("spell-states.json", DATA), JSON.stringify({ states: table, starts, firsts }).replace(/\],"/g, '],\n"') + "\n");
console.log(Object.keys(out).length, "sorts,", done.size, "rangs,", Object.values(out).flat().reduce((n, r) => n + r[2].length, 0), "lignes,", Object.keys(table).length, "états,", Object.keys(starts).length, "créatures avec un sort de départ ; sans données :", [...missing].join());
