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
/** Bonuses on the caster. `base` and `reach` are for one spell only (diceNum = its id, value = the bonus). */
export const BUFF = {
  111: "ap", 128: "mp", 112: "dmg", 117: "range", 138: "power", 118: "str", 119: "agi", 123: "cha", 126: "int",
  115: "crit", 418: "critDmg", 414: "pushDmg", 1171: "finalDmg", 2800: "meleeDmg", 2804: "rangedDmg", 2812: "spellDmg", 293: "base", 281: "reach",
};
/** "Damage taken x#1%", put on the enemy hit. */
const TAKEN = 1163;
/**
 * Bonuses the general rule refuses because the text holds a condition, read one by one: these effects of these spells land every time
 * (or at every cast of the spell). The numbers still come from the data. Keyed by the French name, all classes.
 */
export const READ = {
  "Pacte Bestial": [111], "Ruée vers l'Or": [128], "Décadence": [1171], "Âge d'Or": [138], "Invisibilité": [128], "Flou Temporel": [111],
  "Mot Stimulant": [111], "Mot Vivifiant": [128], "Mot Galvanisant": [138], "Roue de la Fortune": [115],
  "Accumulation": [293], "Pugilat": [293], "Fureur": [293], "Épée du Destin": [293], "Colère de Iop": [293], "Agitation": [128],
  "Flèche Glacée": [293], "Flèche d'Immobilisation": [293], "Flèche Punitive": [293], "Flèche d'Expiation": [293], "Flèche Assaillante": [138],
  "Tirs Puissants": [138, 414, 115], "Sentinelle": [2804, 117], "Tirs Éloignés": [281], "Pas Chassé": [128], "Acuité Absolue": [115],
  "Karcham": [281], "Chamrak": [281], "Mutilation": [138], "Fluctuation": [128], "Berserk": [2812], "Longue-vue": [117], "Lance à Incendie": [293],
  "Masque de l'Intrépide": [111], "Masque de l'Infatigable": [111], "Masque du Pleutre": [128], "Masque du Couard": [2804, 117], "Masque du Psychopathe": [2800], "Masque de l'Hystérique": [414],
  "Coalition": [111], "Orgueil": [138], "Cabale": [138, 128], "Aboiement": [128], "Rogne": [138, 414],
  // Landing only with a summon, a mockery, or a random value: nothing we can state.
  "Yams": [], "Vacarme": [], "Chœur Strident": [], "Transcendance": [],
  "Coupe-gorge": [1163], "Marque Mortuaire": [1163], "Bond": [1163], "Massacre": [1163], "Tir Perçant": [1163], "Décimation": [1163], "Volcan": [1163], "Gibier": [1163], "Fer Rouge": [1163],
};

/** Movements, by effect id. */
export const MOVE = { 5: "push", 1103: "slide", 6: "pull", 1042: "advance", 1041: "recoil", 4: "jump", 8: "swap", 1104: "mirror", 1105: "mirrorTarget", 1106: "mirrorCenter", 1100: "back", 783: "pushTo", 50: "carry", 51: "throw" };
/**
 * Movement lines whose condition is only told by the text, read one by one: the effects to leave out ("all" = every one of them).
 * They need a summon, a portal, a rune or an ally the Poutch does not have, or land only in some cases.
 */
export const NO_MOVE = {
  "Renfort": "all", "Déambulation": "all", "Rempotage": "all", "Assistance": "all", "Aiguillage": "all", "Compas": "all", "Boussole": "all", "Balise Tactique": "all", "Manifestation": "all",
  "Colonne de Lumière": "all", "Puits des Âmes": "all", "Flair": "all", "Limier": "all", "Sonar": "all", "Grimace": "all", "Aubade": "all", "Parade": "all", "Pendule": "all",
  "Astrolabe": [1100], "Récursivité": [1106], "Charge Héroïque": [5], "Balestra": [1106, 1041],
  "Brancard": [6, 1042], "Pandikulation": [6], "Propulsion": [5], "Cascade": [5],
};
/** Movements that depend on the distance to the target at the time of the cast. */
const WHEN = { "Flèche Assaillante": { 5: "near", 1042: "far" }, "Comète": { 1041: "near", 4: "far" } };

const id = (e) => e.actionId ?? e.effectId;
/** "Lays a trap" (diceNum = the spell it sets off, diceSide = its rank), "takes MP" (no dodge), and the counter of traps set off, which every trap feeds. */
const LAY = 400;
const TAKE_MP = 1080;
const COUNTER = 12968;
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

/** States a fighter does not have at the start of a fight: "not in this state" is then true, "in this state" false. 3531 = Sober, how a Pandawa starts. */
const byDefault = (t) => /^\*?e\d+$/.test(t) || t === "*E3531" || t === "r" || /^ich\d+$/.test(t);
/** Lands on a fresh fight, whatever condition it holds. */
const fresh = (e) => tokens(e).every((t) => WHO.test(t) ? !/^F\d+$/.test(t) : byDefault(t));
const has = (e, re) => tokens(e).some((t) => re.test(t));

const zoneOf = (e) => [e.zoneDescr?.shape ?? 80, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0];
/** [stat, min, max, turns, turns to wait, spell it is for (0 = all), who: 0 = the caster, 1 = the enemy hit, 2 = the caster when standing in the zone, then the zone: shape, p1, p2] or null. */
function bonus(e) {
  const a = id(e);
  if (a === TAKEN) return has(e, /^A$/) && fresh(e) && !e.delay && e.diceNum > 100 && /^D(BE)?$/.test(e.triggers ?? "") ? ["taken", e.diceNum - 100, e.diceNum - 100, e.duration ?? 0, 0, 0, 1, ...zoneOf(e)] : null;
  if ((e.triggers ?? "I") !== "I" || !fresh(e) || !has(e, /^[aCc]$/)) return null;
  const one = BUFF[a] === "base" || BUFF[a] === "reach";
  if (one && !e.diceNum) return null;
  const [min, max] = one ? [e.value, e.value] : [e.diceNum, Math.max(e.diceNum, e.diceSide)];
  // "c" = the caster only when aimed at; "a" = the caster's side, so the caster only when standing in the zone.
  return [BUFF[a], min, max, e.duration ?? 0, e.delay ?? 0, one ? e.diceNum : 0, ...(has(e, /^C$/) ? [0] : [2, ...zoneOf(e)])];
}

/**
 * The movements of a spell, in order: [kind, cells, zone shape, p1, p2, on the enemy, on the caster ("zone" | "always" | ""), from the caster, before the damage, when].
 * `other` = it can also move something in a way we do not play (a state, a later turn, a summon, at random).
 */
export function moves(effects, name = "") {
  const out = [];
  let other = false;
  const not = NO_MOVE[name];
  const first = (effects ?? []).findIndex((e) => DMG[id(e)]);
  (effects ?? []).forEach((e, i) => {
    const kind = MOVE[id(e)];
    if (!kind) return;
    // Carry and throw are told apart by the state "carrying" itself.
    const holds = kind === "carry" || kind === "throw";
    const plays = holds || ((e.triggers ?? "I") === "I" && !e.delay && !(e.duration > 0) && !e.random && fresh(e));
    const enemy = has(e, /^A$/);
    const caster = has(e, /^C$/) ? "always" : has(e, /^a$/) ? "zone" : "";
    const alone = kind === "jump" || kind === "mirror"; // only the caster moves
    if (!plays || not === "all" || not?.includes(id(e)) || !(enemy || (alone && caster) || (caster && kind === "mirrorCenter"))) {
      other = true;
      return;
    }
    out.push([kind, e.diceNum, e.zoneDescr?.shape ?? 80, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0, enemy ? 1 : 0, caster, e.diceSide === 1 ? 1 : 0, first >= 0 && i < first ? 1 : 0, WHEN[name]?.[id(e)] ?? ""]);
  });
  return { moves: out, other };
}

/** Life conditions of a line: V50 = the target is under 50 % of its life, v50 = it is not. */
const LIFE = { v50: 1, V50: 2 };
/**
 * What a trap does once set off, in the order of the game: [zone that sets it off: shape, p1, p2, effects, 1 = it also does something we do not play] or null.
 * Effects: ["h", kind, element, min, max, shape, p1, p2, % lost per cell from the centre, times at most, life condition], ["m", ...a movement as above],
 * ["p", MP taken, turns, shape, p1, p2], ["t", % more damage taken, turns, shape, p1, p2].
 * @param ranks (spellId) => its raw ranks
 */
export function trap(effects, ranks) {
  const lays = (effects ?? []).filter((e) => id(e) === LAY);
  if (lays.length !== 1) return null;
  const sub = (ranks(lays[0].diceNum) ?? []).find((l) => l.grade === lays[0].diceSide);
  const out = [];
  let other = false;
  for (const e of sub?.effects ?? []) {
    const a = id(e);
    const zone = zoneOf(e);
    const life = tokens(e).find((t) => LIFE[t]);
    const sure = immediate(e) && !e.random && has(e, /^A$/) && tokens(e).every((t) => /^[aA]$/.test(t) || LIFE[t]);
    if (DMG[a] && sure) out.push(["h", ...row(e), e.zoneDescr?.damageDecreaseStepPercent ?? 0, e.zoneDescr?.maxDamageDecreaseApplyCount ?? 0, life ? LIFE[life] : 0]);
    else if (MOVE[a] && sure && !life) out.push(["m", MOVE[a], e.diceNum, ...zone, 1, has(e, /^a$/) ? "zone" : "", 0, 0, ""]);
    else if (a === TAKE_MP && sure) out.push(["p", e.diceNum, e.duration ?? 0, ...zone]);
    else if (a === TAKEN && has(e, /^A$/) && fresh(e) && !e.delay && e.diceNum > 100 && /^D(BE)?$/.test(e.triggers ?? "")) out.push(["t", e.diceNum - 100, e.duration ?? 0, ...zone]);
    else if (!(LAUNCH.has(a) && e.diceNum === COUNTER)) other = true;
  }
  return out.length ? [...zoneOf(lays[0]), out, other ? 1 : 0] : null;
}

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
    else if ((BUFF[a] || a === TAKEN) && !e.random) {
      const b = bonus(e);
      if (b) buffs.push(b);
    }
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

const STAT_WORDS = { power: /puissance/i, dmg: /dommages/i, range: /portée/i, ap: /\bPA\b/, mp: /\bPM\b/, str: /force/i, agi: /agilité/i, cha: /chance/i, int: /intelligence/i,
  crit: /critique/i, critDmg: /dommages critiques/i, pushDmg: /dommages poussée/i, finalDmg: /dommages finaux/i, meleeDmg: /mêlée/i, rangedDmg: /distance/i, spellDmg: /dommages aux sorts/i, base: /dommages/i, reach: /portée/i, taken: /dommages (?:qu'(?:elle|il) )?subi/i };
const DEPENDS = /\bsi\b|selon|lorsqu|chaque|aléatoire|tant qu|réduits?\b|invoque|•/i;
const EFFECT_OF = Object.fromEntries([...Object.entries(BUFF), [TAKEN, "taken"]].map(([k, v]) => [v, Number(k)]));
/**
 * Bonuses we can state: the text names the characteristic and sets no condition, or the line was read one by one (READ).
 * Null when the spell has bonuses we cannot state.
 */
export function sureBuffs(buffs, text, name = "") {
  if (!buffs.length) return buffs;
  if (READ[name]) return buffs.filter((b) => READ[name].includes(EFFECT_OF[b[0]]));
  return DEPENDS.test(text) || !buffs.every((b) => STAT_WORDS[b[0]].test(text)) ? null : buffs;
}
/** The spell also gives something under a condition: said, not counted. */
export const dependsOn = (text) => DEPENDS.test(text);
