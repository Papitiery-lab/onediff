// Turns DofusDB's raw effect lines into base damage we can stand behind. Pure functions, tested in src/games/dofus/spell-decode.test.ts.
// Rule: a number is kept only when it always lands, at once, on an enemy in the targeted cell. Everything else is flagged, never summed.

/** Effect id -> [element, kind]; labels checked on DofusDB /effects. b = best element, z = worst element. */
export const DMG = {
  96: ["w", "d"], 97: ["e", "d"], 98: ["a", "d"], 99: ["f", "d"], 100: ["n", "d"], 2822: ["b", "d"], 2832: ["z", "d"],
  91: ["w", "s"], 92: ["e", "s"], 93: ["a", "s"], 94: ["f", "s"], 95: ["n", "s"], 2828: ["b", "s"],
};
/** Damage that depends on life, eroded life, MP left, damage taken: never a fixed number. */
export const SCALING = new Set([86, 89, 90, 279, 1013, 1016, 1048, 1092, 1118, 1223]);
/** Effects that cast another spell (diceNum = its id): sub-spells, traps, glyphs, auras, runes. */
export const LAUNCH = new Set([792, 1160, 2160, 2794, 2795, 2960, 1017, 1019, 3792, 3793, 400, 401, 402, 403, 1091, 1165, 2022]);
/** Bonuses on the caster. */
export const BUFF = { 111: "ap", 128: "mp", 112: "dmg", 117: "range", 138: "power", 118: "str", 119: "agi", 123: "cha", 126: "int" };

const id = (e) => e.actionId ?? e.effectId;
const tokens = (e) => (e.targetMask ?? "").split(",").map((t) => t.trim()).filter(Boolean);
// Tokens that only say WHO is hit (side, kind of fighter, a given summon). Any other token is a condition: a state, a counter, a position...
const WHO = /^(?:[aAgGcCjJmMlLkKiIsSdDhH]|[Ff]\d+)$/;
export const conditional = (e) => tokens(e).some((t) => !WHO.test(t));
const immediate = (e) => (e.triggers ?? "I") === "I" && !e.delay;
const onEnemy = (e) => tokens(e).includes("A") || tokens(e).length === 0;
const onAllyOnly = (e) => !conditional(e) && tokens(e).length > 0 && tokens(e).every((t) => /^[agCc]$/.test(t));
const zoneKey = (e) => `${e.zoneDescr?.shape ?? 0}/${e.zoneDescr?.param1 ?? 0}/${e.zoneDescr?.param2 ?? 0}`;
const row = (e) => {
  const [el, kind] = DMG[id(e)];
  return [kind, el, e.diceNum, Math.max(e.diceNum, e.diceSide), e.zoneDescr?.shape ?? 0, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0];
};

/**
 * @param effects raw effect lines of one rank
 * @param hits (spellId) => does that sub-spell deal damage?
 * @returns {{ hits: any[][], random: any[][], other: boolean, buffs: any[][] }} `other`: some damage exists that `hits` does not contain
 */
export function decode(effects, subDamage = () => false) {
  const sure = [];
  const random = [];
  const buffs = [];
  let other = false;
  for (const e of effects ?? []) {
    const a = id(e);
    if (DMG[a]) {
      if (!(Math.max(e.diceNum, e.diceSide) > 0)) continue; // a 0-damage line only reveals or triggers something
      if (onAllyOnly(e)) continue; // hurts the caster's side only
      if (e.random > 0) {
        if (immediate(e) && onEnemy(e) && !conditional(e)) random.push(e);
        else other = true;
      } else if (immediate(e) && onEnemy(e) && !conditional(e)) sure.push(e);
      else other = true;
    } else if (SCALING.has(a)) other = true;
    else if (LAUNCH.has(a) && subDamage(e.diceNum)) other = true;
    else if (BUFF[a] && immediate(e) && !e.random && !conditional(e) && tokens(e).some((t) => /^[aCc]$/.test(t))) buffs.push([BUFF[a], e.diceNum, Math.max(e.diceNum, e.diceSide), e.duration ?? 0]);
  }
  // Lines with different zones may never add up on one target (full damage in the centre, less around): not summed.
  const zones = new Set(sure.map(zoneKey));
  if (zones.size > 1) return { hits: [], random: [], other: true, buffs };
  // Random lines are alternatives: kept only when they are the whole spell and all chances add up to 100 %.
  const total = random.reduce((n, e) => n + e.random, 0);
  if (random.length && (sure.length || Math.abs(total - 100) > 1)) return { hits: sure.map(row), random: [], other: true, buffs };
  return { hits: sure.map(row), random: random.map(row), other, buffs };
}

/** ok = every damage line read; p = the numbers are right but other damage exists; r = one of several, at random; x = damage we cannot state; u = no damage. */
export function status(ranks) {
  const any = ranks.some((r) => r.hits.length);
  const rnd = ranks.some((r) => r.random.length);
  const other = ranks.some((r) => r.other);
  if (rnd) return other ? "x" : "r";
  if (any) return other ? "p" : "ok";
  return other ? "x" : "u";
}

const WORDS = { w: /\beau\b/i, e: /\bterre\b/i, a: /\bair\b/i, f: /\bfeu\b/i, n: /\bneutre/i, b: /meilleur élément/i, z: /pire élément/i };
/** Second, independent control: every element we read must be named by the spell's own French text. */
export const confirmed = (ranks, text) => ranks.every((r) => [...r.hits, ...r.random].every((h) => WORDS[h[1]].test(text) || (r.random.length > 0 && /aléatoire/i.test(text))));
/** The text talks about dealing damage (its own, or through a summon, a bomb, a trap). */
export const talksDamage = (text) => /occasionn|inflige|vole(r)?\b[^.•]*\bvie\b/i.test(text);
/**
 * Some lines are only there for the tooltip: the damage of a state the spell applies ("• Occasionne... si la cible..."), or of a poison.
 * The data does not tell them apart, the text does: then only the first line lands at once, and a spell with nothing before its bullets has none.
 */
export function settle(ranks, text) {
  const later = /•|poison|\bsi\b/i.test(text);
  const onlyLater = !talksDamage(text.split("•")[0]) && /\bsi\b|fin du tour/i.test(text);
  return ranks.map((r) => {
    if (!r.hits.length) return r;
    if (onlyLater) return { ...r, hits: [], other: true };
    return later && r.hits.length > 1 ? { ...r, hits: r.hits.slice(0, 1), other: true } : r;
  });
}
/** Final verdict for a spell: the decoder's status, downgraded to "x" when the text contradicts it. */
export function verdict(ranks, text) {
  const s = status(ranks);
  if (s === "u") return talksDamage(text) ? "x" : "u";
  return s !== "x" && !confirmed(ranks, text) ? "x" : s;
}

const STAT_WORDS = { power: /puissance/i, dmg: /dommages/i, range: /portée/i, ap: /\bPA\b/, mp: /\bPM\b/, str: /force/i, agi: /agilité/i, cha: /chance/i, int: /intelligence/i };
const DEPENDS = /\bsi\b|selon|lorsqu|chaque|aléatoire|tant qu|réduits?\b|invoque|•/i;
/** Bonuses we can state: the text names the characteristic and sets no condition. Null when the spell has bonuses we cannot state. */
export const sureBuffs = (buffs, text) => (buffs.length && (DEPENDS.test(text) || !buffs.every((b) => STAT_WORDS[b[0]].test(text))) ? null : buffs);
