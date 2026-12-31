// Turns the raw effect lines of the game into base damage we can stand behind. Pure functions, tested in src/games/dofus/spell-decode.test.ts.
// Rule: a number is kept only when it always lands, at once, on an enemy in the targeted cell. Everything else is flagged, never summed.
// A line on the players of the other side counts too: what the same spell deals to summons is read apart (`mates`).

/** Effect id -> [element, kind]; labels checked on the effects of the game. b = best element, z = worst element. */
export const DMG = {
  96: ["w", "d"], 97: ["e", "d"], 98: ["a", "d"], 99: ["f", "d"], 100: ["n", "d"], 2822: ["b", "d"], 2832: ["z", "d"],
  91: ["w", "s"], 92: ["e", "s"], 93: ["a", "s"], 94: ["f", "s"], 95: ["n", "s"], 2828: ["b", "s"],
};
/** Damage that depends on life, eroded life, MP left, damage taken: never a fixed number. */
export const SCALING = new Set([85, 86, 87, 88, 89, 90, 275, 276, 277, 278, 279, 671, 672, 1048, 1092, 1118, 1223]);
/** Damage worth its whole value with all the MP left, and less as they are used ("% PM restants" in the effects of the game). */
export const BY_MP = { 1012: "n", 1013: "a", 1014: "w", 1015: "f", 1016: "e" };
/** Effects that cast another spell (diceNum = its id): sub-spells, traps, glyphs, auras, runes. */
export const LAUNCH = new Set([792, 1160, 2160, 2794, 2795, 2960, 1017, 1019, 3792, 3793, 400, 401, 402, 403, 1091, 1165, 2022]);
/** Bonuses on the caster. `base` and `reach` are for one spell only (diceNum = its id, value = the bonus). */
export const BUFF = {
  111: "ap", 128: "mp", 112: "dmg", 117: "range", 138: "power", 118: "str", 119: "agi", 123: "cha", 126: "int",
  115: "crit", 418: "critDmg", 414: "pushDmg", 1171: "finalDmg", 2800: "meleeDmg", 2804: "rangedDmg", 2812: "spellDmg", 1144: "weaponPower", 293: "base", 281: "reach", 182: "summons",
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
  "Karcham": [281], "Chamrak": [281], "Mutilation": [138], "Fluctuation": [128], "Berserk": [2812], "Longue-vue": [117], "Lance à Incendie": [293], "Chevalerie": [128], "Prélude au Fer": [138],
  "Masque de l'Intrépide": [111], "Masque de l'Infatigable": [111], "Masque du Pleutre": [128], "Masque du Couard": [2804, 117], "Masque du Psychopathe": [2800], "Masque de l'Hystérique": [414],
  "Cortège Sauvage": [182], "Encouragement Stimulant": [111], "Encouragement Vivifiant": [128], "Encouragement Galvanisant": [138], "Coalition": [111], "Orgueil": [138], "Cabale": [138, 128], "Aboiement": [128], "Rogne": [138, 414],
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
/** Turrets mark who stands in their zone with a state, wider at each stage, then move them. Played as they come, at the first stage. */
const STAGED = new Set(["Barycentre", "Chalutage"]);
const STAGE_2 = /^\*e134$/;
/** Movements that depend on the distance to the target at the time of the cast. */
const WHEN = { "Flèche Assaillante": { 5: "near", 1042: "far" }, "Comète": { 1041: "near", 4: "far" } };

/**
 * Spells whose damage changes with a state, read one by one: played as they land on a fresh fight (a Sober Pandawa, no mask, no portal, a first cast).
 * They stay "partial": more can come once the state is there.
 */
export const FRESH = new Set([
  "Paume Explosive", "Schnaps", "Ribote", "Ethylo", "Engourdissement", "Gueule de Bois", "Éviction", "Souffle Alcoolisé", "Flasque Explosive", "Pandatak", "Nausée", "Vague à Lame", "Main de Pandawa",
  "Carnavalo", "Marée", "Faisceau", "Audace", "Insolence", "Flèche Dévorante", "Cerbère",
]);
/**
 * Spells of which one damage line is sure, by its rank among them: the others are for around the target, a target under half its life or with a shield, a bounce...
 * They stay "partial" too.
 */
export const ONE_LINE = {
  "Attaque Mortelle": 0, "Flèche Perforante": 0, "Flèche d'Abolition": 0, "Flèche Détonante": 0, "Flèche Fulminante": 0, "Vacarme": 0, "Cryothérapie": 0, "Pendule": 0, "Offense": 0,
  "Khamsin": 0, "Funérailles": 0, "Poing du Dragon": 1,
};

const id = (e) => e.actionId ?? e.effectId;
/** "Lays a trap" (diceNum = the spell it sets off, diceSide = its rank), "takes MP", and the counter of traps set off, which every trap feeds. */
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
/** Whose friends its blows also reach: 0 = nobody's, 1 = the allies of the caster ("g"), 2 = the caster too ("a"). All its immediate lines have to say so. */
export const reaches = (effects) => {
  const l = (effects ?? []).filter((e) => DMG[id(e)] && !e.forClientOnly && immediate(e) && Math.max(e.diceNum, e.diceSide) > 0 && !tokens(e).some((t) => /^[*]?E/i.test(t)));
  if (!l.length || !l.every((e) => (onEnemy(e) || has(e, /^[HLMJ]$/)) && has(e, /^[aglj]$/))) return 0;
  return l.every((e) => has(e, /^a$/)) ? 2 : 1;
};
const zoneKey = (e) => `${e.zoneDescr?.shape ?? 0}/${e.zoneDescr?.param1 ?? 0}/${e.zoneDescr?.param2 ?? 0}`;
const ONE_CELL = 80;
/** Shapes that hold the whole map: the distance to the aimed cell does not count. */
const WHOLE_MAP = new Set([65, 97]);
/** How many times a line can lose 10 % away from the aimed cell. */
const losses = (e) => { const z = e.zoneDescr ?? {}; return z.damageDecreaseStepPercent === 10 && z.param1 > 0 && z.shape !== ONE_CELL && !WHOLE_MAP.has(z.shape) ? (z.maxDamageDecreaseApplyCount ?? 0) : 0; };
/** [kind, element, min, max, zone shape, p1, p2, times it can lose 10 % (0 = left out), 1 = in proportion to the MP left (else left out)] */
const row = (e, zoned = true) => {
  const mp = BY_MP[id(e)];
  const [el, kind] = mp ? [mp, "d"] : DMG[id(e)];
  const less = zoned ? losses(e) : 0;
  return [kind, el, e.diceNum, Math.max(e.diceNum, e.diceSide), e.zoneDescr?.shape ?? 0, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0, ...(less || mp ? [less] : []), ...(mp ? [1] : [])];
};

/** The damage line of this rank among those of a spell. */
export const oneLine = (effects, n) => (effects ?? []).filter((e) => DMG[id(e)] && e.diceNum > 0).slice(n, n + 1).map((e) => row(e));

/** States a fighter does not have at the start of a fight: "not in this state" is then true, "in this state" false. 3531 = Sober, how a Pandawa starts. */
const byDefault = (t) => /^\*?e\d+$/.test(t) || t === "*E3531" || t === "r" || /^ich\d+$/.test(t);
/** Lands on a fresh fight, whatever condition it holds. */
const fresh = (e) => tokens(e).every((t) => WHO.test(t) ? !/^F\d+$/.test(t) : byDefault(t));
const has = (e, re) => tokens(e).some((t) => re.test(t));

/** On the caster's side, the caster left out: "g" = its allies, "j" and "i" = its summons ("P" only says they are its own). "a" = everybody of its side. */
const ALLY = /^[gji]$/;
const freshOnAlly = (e) => tokens(e).filter((t) => t !== "P").every((t) => (WHO.test(t) ? !/^F\d+$/.test(t) : byDefault(t)));

const zoneOf = (e) => [e.zoneDescr?.shape ?? 80, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0];
/** [stat, min, max, turns, turns to wait, spell it is for (0 = all), who: 0 = the caster, 1 = the enemy hit, 2 = the caster when standing in the zone, then the zone: shape, p1, p2] or null. */
function bonus(e) {
  const a = id(e);
  if (a === TAKEN) return has(e, /^A$/) && fresh(e) && !e.delay && e.diceNum > 100 && /^D(BE)?$/.test(e.triggers ?? "") ? ["taken", e.diceNum - 100, e.diceNum - 100, (e.effectTriggerDuration || e.duration) ?? 0, 0, 0, 1, ...zoneOf(e)] : null;
  if ((e.triggers ?? "I") !== "I" || !fresh(e) || !has(e, /^[aCc]$/)) return null;
  const one = BUFF[a] === "base" || BUFF[a] === "reach";
  if (one && !e.diceNum) return null;
  const [min, max] = one ? [e.value, e.value] : [e.diceNum, Math.max(e.diceNum, e.diceSide)];
  // "c" = the caster only when aimed at; "a" = the caster's side, so the caster only when standing in the zone.
  return [BUFF[a], min, max, e.duration ?? 0, e.delay ?? 0, one ? e.diceNum : 0, ...(has(e, /^C$/) ? [0] : [2, ...zoneOf(e)])];
}

/**
 * The movements of a spell, in order: [kind, cells, zone shape, p1, p2, on the enemy, on the caster ("zone" | "always" | ""), from the caster, before the damage, when, 1 = also the caster's allies ("zone" already takes them)].
 * `other` = it can also move something in a way we do not play (a state, a later turn, a summon, at random).
 */
export function moves(effects, name = "") {
  const out = [];
  let other = false;
  if (STAGED.has(name)) {
    const m = effects.find((e) => MOVE[id(e)]);
    const marks = effects.filter((e) => id(e) === 950 && has(e, /^A$/) && has(e, STAGE_2));
    return { moves: marks.map((e) => [MOVE[id(m)], m.diceNum, e.zoneDescr.shape, e.zoneDescr.param1, e.zoneDescr.param2 ?? 0, 1, "zone", 0, 0, ""]), other };
  }
  const not = NO_MOVE[name];
  const first = (effects ?? []).findIndex((e) => DMG[id(e)]);
  (effects ?? []).forEach((e, i) => {
    const kind = MOVE[id(e)];
    if (!kind) return;
    // Carry and throw are told apart by the state "carrying" itself.
    const holds = kind === "carry" || kind === "throw";
    const now = (e.triggers ?? "I") === "I" && !e.delay && !(e.duration > 0) && !e.random;
    const ally = !holds && now && has(e, ALLY) && freshOnAlly(e);
    const plays = holds || (now && fresh(e)) || ally;
    const enemy = has(e, /^A$/) && (holds || fresh(e));
    const caster = has(e, /^C$/) ? "always" : has(e, /^a$/) ? "zone" : "";
    const alone = kind === "jump" || kind === "mirror"; // only the caster moves
    if (!plays || not === "all" || not?.includes(id(e)) || !(enemy || ally || (alone && caster) || (caster && kind === "mirrorCenter"))) {
      other = true;
      return;
    }
    out.push([kind, e.diceNum, e.zoneDescr?.shape ?? 80, e.zoneDescr?.param1 ?? 0, e.zoneDescr?.param2 ?? 0, enemy ? 1 : 0, caster, e.diceSide === 1 ? 1 : 0, first >= 0 && i < first ? 1 : 0, WHEN[name]?.[id(e)] ?? "", ...(ally ? [1] : [])]);
  });
  return { moves: out, other };
}

/** Effects that put a creature on the board: a summon, one the player controls, a turret or a bomb, a double of the caster; then those that put it in the place of another. */
const SUMMON = new Set([181, 185, 1011, 1008, 180]);
const REPLACE = new Set([405, 2796]);
const DOUBLE = 180;
/** The Sadida's tree, and the state it takes once in leaf. */
const TREE = 5894;
const LEAF = 256;
/** The pillars of "Piliers de la Terre" stand beside each fighter of the Bellaura and burst later: not played. */
const PILLAR = 8434;
/**
 * The creatures a spell puts on the board: [creature (0 = a double of the caster), rank, how many at most (0 = one), zone shape, p1, p2, creatures it takes the place of, 0 | 1 = in leaf | -1 = not yet].
 * Two lines with different zones: the first is for a free cell, the second for somebody's cell. `then`: [creature, rank, turns] that takes its place later.
 */
export function summons(effects) {
  const rows = [];
  let then = null;
  for (const e of effects ?? []) {
    const a = id(e);
    if ((!SUMMON.has(a) && !REPLACE.has(a)) || e.diceNum === PILLAR) continue;
    if (e.delay) { then = [e.diceNum, e.diceSide, e.delay]; continue; }
    if ((e.triggers ?? "I") !== "I") continue;
    const over = REPLACE.has(a) ? tokens(e).filter((t) => /^F\d+$/.test(t)).map((t) => Number(t.slice(1))) : [];
    const leaf = has(e, new RegExp(`^E${LEAF}$`)) ? 1 : has(e, new RegExp(`^e${LEAF}$`)) ? -1 : 0;
    const [shape, p1, p2] = zoneOf(e);
    // "P" and an empty circle are both the aimed cell alone.
    const zone = shape === 67 && p1 === 0 ? [80, 0, 0] : shape === 80 ? [80, 0, 0] : [shape, p1, p2];
    const row = [a === DOUBLE ? 0 : e.diceNum, e.diceSide, SUMMON.has(a) ? (e.value ?? 0) : 0, ...zone, REPLACE.has(a) && !over.length ? [TREE] : over, leaf];
    // One of two creatures at random: the likely one comes first, the other is left out.
    if (!rows.some((r) => String(r) === String(row)) && !(e.random && rows.length)) rows.push(row);
  }
  return rows.length ? { rows, then } : null;
}
/** The caster goes away once the spell is cast. */
export const dies = (effects) => (effects ?? []).some((e) => id(e) === 141 && immediate(e) && tokens(e).join() === "C");
/** The spell sends away all the summons of the caster. */
export const clears = (effects) => (effects ?? []).some((e) => id(e) === 141 && immediate(e) && has(e, /^j$/) && e.zoneDescr?.shape === 97);
/** For allies: written for them alone, or for the caster wherever it stands and for its allies in the zone ("g,C", "C,a"), which bonus() keeps for the caster only. */
const shared = (e) => (has(e, ALLY) && !has(e, /^[ac]$/)) || (has(e, /^C$/) && has(e, /^a$/));
/** Bonuses for the summons and the allies, not for the caster: [stat, min, max, turns, turns to wait, zone shape, p1, p2]. */
export const gifts = (effects) => (effects ?? []).filter((e) => BUFF[id(e)] && !["base", "reach", "summons"].includes(BUFF[id(e)]) && (e.triggers ?? "I") === "I" && !e.random && shared(e) && freshOnAlly(e))
  .map((e) => [BUFF[id(e)], e.diceNum, Math.max(e.diceNum, e.diceSide), e.duration ?? 0, e.delay ?? 0, ...zoneOf(e)]);

const NUMBER = { deuxième: 2, troisième: 3 };
/** Turns a creature stays, as the text of its spell tells it, or 0. */
export function stays(text) {
  const after = text.match(/détruite?s? (\d) tours? après/i);
  if (after) return Number(after[1]);
  const end = text.match(/(?:meurt|détruite?) à la fin de son (deuxième |troisième )?tour/i);
  if (end) return end[1] ? NUMBER[end[1].trim()] : 1;
  return /détruite?s? au tour suivant|meurent au début du prochain tour/i.test(text) ? 1 : 0;
}
/** How many of this creature can stand at once, or 0: the oldest leaves when one more comes. */
export const atOnce = (text) => (/que 6 Arbres/.test(text) ? 6 : /qu'une? seule?|l'ancien(?:ne)? est détruite?|relancé quand il est en vie/i.test(text) ? 1 : 0);

/** Life conditions of a line: V50 = the target is under 50 % of its life, v50 = it is not. */
const LIFE = { v50: 1, V50: 2 };
/**
 * What a trap does once set off, in the order of the game: [zone that sets it off: shape, p1, p2, effects, 1 = it also does something we do not play] or null.
 * Effects: ["h", kind, element, min, max, shape, p1, p2, % lost per cell from the centre, times at most, life condition], ["m", ...a movement as above],
 * ["p", MP taken, turns, shape, p1, p2], ["t", % more damage taken, turns, shape, p1, p2], ["s", state, turns, shape, p1, p2].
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
    if (DMG[a] && sure) out.push(["h", ...row(e, false), e.zoneDescr?.damageDecreaseStepPercent ?? 0, e.zoneDescr?.maxDamageDecreaseApplyCount ?? 0, life ? LIFE[life] : 0]);
    else if (MOVE[a] && sure && !life) out.push(["m", MOVE[a], e.diceNum, ...zone, 1, has(e, /^a$/) ? "zone" : "", 0, 0, ""]);
    else if (a === TAKE_MP && sure) out.push(["p", e.diceNum, e.duration ?? 0, ...zone]);
    else if (a === TAKEN && has(e, /^A$/) && fresh(e) && !e.delay && e.diceNum > 100 && /^D(BE)?$/.test(e.triggers ?? "")) out.push(["t", e.diceNum - 100, (e.effectTriggerDuration || e.duration) ?? 0, ...zone]);
    else if (a === STATE && STATES[e.value] && whom(e) & 48 && !e.delay) out.push(["s", STATES[e.value], e.duration ?? 0, ...zone]);
    else if (!(LAUNCH.has(a) && e.diceNum === COUNTER)) other = true;
  }
  return out.length ? [...zoneOf(lays[0]), out, other ? 1 : 0] : null;
}

/**
 * The Bellaphone's Bellaura, a circle around the caster, read at its base size (2). The game writes one line per size (counter 33276),
 * and marks with "F50000" the line of its own tooltip: the damage of everyone in the Bellaura. Beside a marked line, the others are for a later moment.
 */
const AURA = 2;
const AURA_SIZE = /,?\*Ct33276([=>])(\d)/;
function inAura(effects) {
  const marked = (e) => DMG[id(e)] && /\bF50000\b/.test(e.targetMask ?? "") && e.zoneDescr?.shape === 67;
  const any = effects.some(marked);
  return effects.flatMap((e) => {
    // The sub-spells of a marked spell deal the very damage of the marked line.
    if (any && LAUNCH.has(id(e))) return [];
    if (!DMG[id(e)]) return [e];
    const mask = e.targetMask ?? "";
    const size = mask.match(AURA_SIZE);
    if (size && (size[1] !== "=" || Number(size[2]) !== AURA)) return [];
    const bare = mask.replace(AURA_SIZE, "");
    if (!marked(e)) return [any ? { ...e, delay: 1 } : { ...e, targetMask: bare }];
    return e.zoneDescr.param1 === AURA ? [{ ...e, targetMask: bare.replace(/,?ICH\{[\d,]+\}/, "").replace(/,?F50000/, "") }] : [];
  });
}

/**
 * @param effects raw effect lines of one rank
 * @param start take also the lines whose condition holds when the fight starts (creatures: "not evolved yet", "no element yet")
 * @param bellaura a spell of the Bellaphone
 * @param split its lines have different zones that never overlap: each fighter takes one of them at most
 * @param hits (spellId) => does that sub-spell deal damage?
 * @returns {{ hits: any[][], random: any[][], other: boolean, buffs: any[][], drawn: boolean }} `other`: some damage exists that `hits` does not contain; `drawn`: a bonus comes with each random hit
 */
export function decode(effects, subDamage = () => false, start = false, bellaura = false, split = false) {
  const sure = [];
  // Some creatures strike players and summons differently (L, J): the Poutch counts as a player.
  const onFoe = (e) => onEnemy(e) || has(e, start ? /^L$/ : /^[HLM]$/);
  const onlyMates = (e) => !start && has(e, /^J$/) && !onEnemy(e) && !has(e, /^[HLM]$/);
  const mates = [];
  const held = (e) => conditional(e) && !(start && fresh(e));
  const random = [];
  const buffs = [];
  let other = false;
  for (const e of bellaura ? inAura(effects ?? []) : (effects ?? [])) {
    const a = id(e);
    if (DMG[a] || BY_MP[a]) {
      if (!(Math.max(e.diceNum, e.diceSide) > 0)) continue; // a 0-damage line only reveals or triggers something
      if (onAllyOnly(e)) continue; // hurts the caster's side only
      if (e.random > 0) {
        if (immediate(e) && onFoe(e) && !held(e)) random.push(e);
        else other = true;
      } else if (immediate(e) && onlyMates(e) && !held(e)) mates.push(e);
      else if (immediate(e) && onFoe(e) && !held(e)) sure.push(e);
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
  if (zones.size > 1 && !split) return { hits: [], random: [], other: true, buffs, drawn: false };
  // Random lines are alternatives: kept only when they are the whole spell and all chances add up to 100 %.
  // A bonus of the same group is drawn with its hit: its chance counts, its value cannot be told in advance.
  const paired = (effects ?? []).filter((e) => e.random > 0 && e.group && BUFF[id(e)] && random.some((r) => r.group === e.group));
  const total = [...random, ...paired].reduce((n, e) => n + e.random, 0);
  if (random.length && (sure.length || Math.abs(total - 100) > 1)) return { hits: sure.map((e) => row(e)), random: [], other: true, buffs, drawn: false };
  // A line on summons that adds to one on everybody is not told apart.
  const apart = mates.length > 0 && sure.length > 0 && !sure.some(onEnemy);
  return { hits: sure.map((e) => row(e)), random: random.map((e) => row(e)), other: other || (mates.length > 0 && !apart), buffs, drawn: paired.length > 0, ...(apart ? { mates: mates.map((e) => row(e)) } : {}) };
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

const WORDS = { w: /\beau\b/i, e: /\bterre\b/i, a: /\bair\b/i, f: /\bfeu\b/i, n: /\bneutre/i, b: /meilleur élément|meilleurs et pires éléments/i, z: /pires? éléments?/i };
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
  const onlyLater = !talksDamage(text.split("•")[0]) && /\bsi\b|fin du tour|qui entrent/i.test(text);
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
  crit: /critique/i, critDmg: /dommages critiques/i, pushDmg: /dommages poussée/i, finalDmg: /dommages finaux/i, meleeDmg: /mêlée/i, rangedDmg: /distance/i, spellDmg: /dommages aux sorts/i, weaponPower: /puissance de l'arme/i, base: /dommages/i, reach: /portée/i, summons: /invocations/i, taken: /dommages (?:qu'(?:elle|il) )?subi/i };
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
/**
 * Base damage a spell gains for each fighter standing in its zone, before it lands: [bonus, zone shape, p1, p2, 1 = everybody, 0 = enemies only] or null. A last number = at most this many of them.
 * Read one by one: the data writes it as a sub-spell cast by each of them.
 */
const CROWD = { "Tumulte": 0, "Flèche Massacrante": 1, "Muspel": 0 };
export function perHead(effects, name = "") {
  const e = CROWD[name] === undefined ? null : (effects ?? []).find((x) => BUFF[id(x)] === "base");
  // Written on the caster: the zone that counts is the one it strikes, and it adds up four times at most.
  if (e && name === "Muspel") return [e.value, ...zoneOf(effects.find((x) => DMG[id(x)])), 0, 4];
  return e ? [e.value, ...zoneOf(e), CROWD[name]] : null;
}
/** The spell also gives something under a condition: said, not counted. */
export const dependsOn = (text) => DEPENDS.test(text);

/** Heals, by effect id: of an element ("b" = the best one), "hp" = % of the target's life, "hd" = % of the damage dealt, "hg" = % of the caster's life, which it gives away. */
const HEAL = { 108: "h.f", 2998: "h.w", 2999: "h.a", 3000: "h.e", 3002: "h.b", 1109: "hp", 2973: "hd", 90: "hg" };
/** Shields: % of the level of the caster, or of the target's life. */
const SHIELD = { 1020: "sl", 1039: "sm" };
/**
 * AP and MP taken. The texts say "non esquivables" for the spells of 168 and 169 (Clef de Bras, Avarice, Flou Temporel, Odorat, Précipitation) and for none of
 * those of 1079 and 1080: the first cannot be dodged, the others can.
 */
const TAKES = { 1079: "ap", 1080: "mp", 168: "ap!", 169: "mp!", 84: "ap+", 77: "mp+" };
/** A characteristic given (+) or taken (-), by effect id. */
const SHIFT = {
  116: ["range", -1], 171: ["crit", -1], 186: ["power", -1], 145: ["dmg", -1], 152: ["cha", -1], 154: ["agi", -1], 155: ["int", -1], 157: ["str", -1],
  160: ["apDodge", 1], 161: ["mpDodge", 1], 162: ["apDodge", -1], 163: ["mpDodge", -1], 410: ["apLoss", 1], 412: ["mpLoss", 1], 411: ["apLoss", -1], 413: ["mpLoss", -1],
  416: ["pushRes", 1], 417: ["pushRes", -1], 420: ["critRes", 1], 421: ["critRes", -1], 419: ["critDmg", -1], 178: ["heal", 1], 776: ["erosion", 1],
  752: ["flee", 1], 753: ["lock", 1], 754: ["flee", -1], 755: ["lock", -1], 1076: ["res", 1], 2803: ["meleeRes", 1], 2807: ["rangedRes", 1], 1172: ["finalDmg", -1],
};
/** Bonuses an aura gives, which the spells give through BUFF. */
const AURA_SHIFT = { ...SHIFT, 117: ["range", 1], 1171: ["finalDmg", 1] };
/** A characteristic stolen. */
const STEAL = { 266: "cha", 268: "agi", 269: "int", 271: "str", 320: "range" };
/** States that matter on the board, by their id: what the game itself says they prevent (spell_states). Two of them only forbid the weapon. */
const STATE = 950;
export const STATES = { 96: "free", 7: "grounded", 6: "rooted", 97: "fixed", 157: "steady", 218: "peaceful", 76: "unhealable", 42: "disarmed", 151: "disarmed" };
/** Nobody across sees them any more; seen again; effects made shorter; heals received, in %; more life, in %. */
const HIDE = 150;
const REVEAL = 202;
const SHORTEN = 1075;
const HEALED = 1159;
const FROM = { DM: "meleeRes", DR: "rangedRes" };
const VIT = 1078;
/** The states that forbid a spell to its caster ("HS!7" = not under Gravity), among those we play. */
export const barredBy = (criterion) => [...new Set([...(criterion ?? "").matchAll(/HS!(\d+)/g)].map((m) => STATES[m[1]]).filter(Boolean))];
/** Bonuses and losses that nothing makes shorter. */
export const firmOf = (effects) => {
  const all = (effects ?? []).filter((e) => e.duration > 0 || e.effectTriggerDuration > 0).flatMap((e) => { const k = BUFF[id(e)] ?? SHIFT[id(e)]?.[0] ?? (id(e) === STATE ? STATES[e.value] : null); return k ? [[k, e.dispellable]] : []; });
  return [...new Set(all.map(([k]) => k))].filter((k) => all.every(([o, d]) => o !== k || (d ?? 1) !== 1));
};
/** States that let nothing through from beside, from afar, or at all. */
const IMMUNE = { 375: ["rangedRes"], 376: ["meleeRes"], 269: ["meleeRes", "rangedRes"] };
/** Whom a line reaches: 1 = the caster wherever it is, then in the zone: 2 = the caster, 4 = the heroes of its side, 8 = its summons, 16 = the heroes across, 32 = their summons. */
const WHOM = { C: 1, c: 2, a: 14, g: 12, l: 4, m: 4, j: 8, i: 8, A: 48, L: 16, M: 16, J: 32, I: 32 };
/** The mask as a sum of WHOM, or 0 when it holds a condition we do not follow. */
const whom = (e) => tokens(e).reduce((n, t) => (n < 0 ? n : WHOM[t] ? n | WHOM[t] : byDefault(t) ? n : -1), 0);

/**
 * Spells whose lines depend on something the text alone tells, read one by one: the kinds to leave out ("all" = every one of them, glyphs included).
 * A card in hand, a rune, a portal, a barrel, a sacrificed summon, or a target nobody can hurt any more: nothing we play.
 */
export const NO_EXTRA = {
  // A card in hand sets the value of these three.
  "Blakjak": ["healTaken"], "Jass": ["pushRes"], "Belote": ["critDmg"],
  /* Only for the bombs. */ "Rémission": ["armor"], "Barrière": "all", "Pacte Bestial": "all", "Ruée vers l'Or": "all", "Avarice": ["power"], "Pelle de Fortune": "all", "Ralentissement": ["ap+"], "Baraka": ["crit"],
  "Château de Cartes": "all", "Cryothérapie": ["h.w"], "Mot Alchimique": "all", "Vacarme": "all", "Mot Fleuri": "all", "Mot de Solidarité": "all", "Vertu": ["power"],
  "Chardons Ardents": "all", "Balise de Survie": "all", "Altruisme Végétal": "all", "Don Naturel": "all", "Sacrifice Vaudou": "all", "Ivresse": "all", "Tribut": "all", "Entraide": "all", "Coalition": "all",
  "Surcharge Runique": "all", "Cawotte Savouweuse": "all", "Cawotte Chawnue": "all", "Absorption Explosive": "all", "Renaissance": "all", "Gobgobage": "all",
};
/** Among them, those whose states are sure all the same. */
const STATES_ALONE = new Set(["Barrière"]);
/** Only the first line of each kind: the next ones are for the prey, a painted target, those around at the end of the turn... */
const FIRST = new Set(["Épidémie", "Flèche Détonante", "Vertèbre", "Couronne d'Épines", "Pinceau Tribal"]);
/** What goes off around the target at the end of its turn: counted on the target alone. */
const ALONE = { "Sentence": "d.f", "Feu de Brousse": "d.f" };
/** Damage that comes by itself some turns later. Counted on the target alone. */
const LATE = new Set(["Épée du Jugement", "Sablier de Xélor"]);
/** "For each enemy in the zone". */
const EACH = new Set(["Terre du Milieu", "Ydra", "Fendoir", "Mantiscroc", "Dard Moklès", "Bain de Sang", "Scaratonnerre"]);
/** Diffraction: its lines go by pairs, for 0 to 5, 6 to 11, then 12 cells and more from the caster. */
const RINGS = [[5, 0], [11, 6], [63, 12]];
function special(name, rows) {
  if (FIRST.has(name)) return rows.filter((r, i) => rows.findIndex((o) => o[0] === r[0]) === i);
  if (ALONE[name]) return rows.map((r) => (r[0] === ALONE[name] ? [...r.slice(0, 7), 80, 1, 0] : r));
  if (EACH.has(name)) return rows.map((r) => (r[6] === 1 ? [...r, 1] : r));
  if (name === "Diffraction") return rows.map((r, i) => [...r.slice(0, 7), 67, ...RINGS[Math.floor(i / 2)]]);
  // Written on the enemies, who lose it to the caster, once for each of them.
  if (name === "Vajra") return rows.map((r) => (r[1] > 0 ? [...r.slice(0, 6), 1, ...r.slice(7), 1] : r));
  return rows;
}

/** When a line works: 0 = at once, 1 = at the start of each turn of who has it, 2 = at the end, 3 = once, when the turns to wait are over. */
const MOMENT = { I: 0, TB: 1, TE: 2 };
const WHEN_LATE = 3;
/**
 * Heals, shields, AP and MP taken, characteristics given or taken: [kind, min, max, turns, turns to wait, moment, whom, zone shape, p1, p2].
 * Poisons are "d.<element>" at a later moment. A last 1 = for each enemy in the zone. Only the lines that always land.
 */
export function extras(effects, name = "", aura = false) {
  const not = NO_EXTRA[name];
  const out = [];
  for (const e of effects ?? []) {
    const a = id(e);
    const state = a === STATE && (STATES[e.value] || IMMUNE[e.value]);
    // The only creatures a state is for (the bombs, the dials): "a,P,F3112" = those of the caster.
    const only = state && has(e, /^F\d+$/) && has(e, /^[aj]$/) && tokens(e).every((t) => /^([ajP]|F\d+)$/.test(t) || byDefault(t)) ? tokens(e).filter((t) => /^F\d+$/.test(t)).map((t) => Number(t.slice(1))) : null;
    const to = only ? 8 : whom(e);
    if (e.random || to <= 0 || (not === "all" && !(state && STATES_ALONE.has(name)))) continue;
    const zone = zoneOf(e);
    const trigger = e.triggers ?? "I";
    const max = Math.max(e.diceNum, e.diceSide);
    const lasts = (n) => (n || e.duration) ?? 0;
    const add = (kind, min, top, turns, moment = 0, who = to) => { if (!not?.includes(kind) || not === "all") out.push([kind, min, top, turns, e.delay ?? 0, moment, who, ...zone, ...(only ? [0, only] : [])]); };
    // Weaker enemies are a bonus of the spell already (see bonus()).
    // "Damage taken x25% from beside" (DM), or from afar (DR): the same as a resistance.
    if (a === TAKEN && FROM[trigger] && e.diceNum < 100) { add(FROM[trigger], 100 - e.diceNum, 100 - e.diceNum, lasts(e.effectTriggerDuration)); continue; }
    if (a === TAKEN) { if ((e.diceNum < 100 || !(to & 48)) && /^D(BE)?$/.test(trigger)) add("taken", e.diceNum - 100, e.diceNum - 100, aura ? 0 : lasts(e.effectTriggerDuration)); continue; }
    // Written "x75%", and read each time the target is healed.
    if (a === HEALED) { if (trigger === "H") add("healTaken", e.diceNum - 100, e.diceNum - 100, aura ? 0 : lasts(e.effectTriggerDuration)); continue; }
    if (DMG[a] && e.delay > 0 && trigger === "I" && LATE.has(name)) { out.push([`d.${DMG[a][0]}`, e.diceNum, max, 1, e.delay, WHEN_LATE, to, ONE_CELL, 1, 0]); continue; }
    // "At once, and then at the start of each turn".
    for (const t of trigger.split("|")) {
      const moment = MOMENT[t];
      if (moment === undefined) continue;
      const later = moment > 0;
      if (HEAL[a] && max > 0) add(HEAL[a], e.diceNum, max, later ? lasts(e.effectTriggerDuration) : 0, moment);
      else if (DMG[a] && later && max > 0) add(`d.${DMG[a][0]}`, e.diceNum, max, lasts(e.effectTriggerDuration), moment);
      else if (later) continue;
      else if (SHIELD[a]) add(SHIELD[a], e.diceNum, e.diceNum, e.duration ?? 0);
      else if (TAKES[a]) add(TAKES[a], e.diceNum, e.diceNum, e.duration ?? 0);
      else if (STEAL[a]) { add(STEAL[a], -e.diceNum, -e.diceNum, e.duration ?? 0); add(STEAL[a], e.diceNum, e.diceNum, e.duration ?? 0, 0, 1); }
      else if (a === STATE && STATES[e.value]) add(STATES[e.value], 1, 1, e.duration ?? 0);
      else if (a === HIDE) add("hidden", 1, 1, e.duration ?? 0);
      else if (a === REVEAL) add("reveal", 1, 1, 0);
      else if (a === SHORTEN) add("shorten", e.diceNum, e.diceNum, 0);
      else if (a === VIT) add("vit", e.diceNum, e.diceNum, e.duration ?? 0);
      else if (a === STATE && IMMUNE[e.value]) for (const k of IMMUNE[e.value]) add(k, 100, 100, e.duration ?? 0);
      else {
        const [stat, sign] = (aura ? AURA_SHIFT : SHIFT)[a] ?? [];
        if (stat) add(stat, sign * (sign < 0 ? max : e.diceNum), sign * (sign < 0 ? e.diceNum : max), e.duration ?? 0);
      }
    }
  }
  return special(name, out);
}

const GLYPH = { 401: "start", 402: "end", 1091: "aura" };
/**
 * The glyphs a spell lays: [when it works, turns it stays, zone shape, p1, p2, its damage lines, its other effects]. Lines that need a state are left out:
 * those of the Lanterne du Berger, above all.
 */
export function glyphs(effects, ranks, name = "") {
  if (NO_EXTRA[name] === "all") return [];
  return (effects ?? []).flatMap((e) => {
    const when = GLYPH[id(e)];
    if (!when || !immediate(e) || whom(e) <= 0) return [];
    const sub = (ranks(e.diceNum) ?? []).find((l) => l.grade === e.diceSide)?.effects ?? [];
    const hits = sub.filter((x) => DMG[id(x)] && immediate(x) && !x.random && whom(x) === 48).map((x) => row(x, false));
    const rest = extras(sub, "", when === "aura");
    return hits.length || rest.length ? [[when, e.duration ?? 0, ...zoneOf(e), hits, rest]] : [];
  });
}

/**
 * The Forgelance and its Lance (creature 7139): in hand (state 3360) or on the ground (3361), and as good as in hand when its owner stands right beside it (3589).
 * How a spell deals with it: { use, back, ban, blind, first }.
 * `use`: "hand" = only with the Lance in hand; "ground" = only with the Lance on the ground, aimed at it; "either" = as usual with the Lance in hand, else aimed at the Lance from anywhere;
 * "fetch" (Épilogue) = lays it, or takes it back; "home" (Jormun) = on oneself, or on the Lance; "any" = no matter.
 * `back`: the Lance comes back "always", or only when it is the one "aimed" at. `ban`: not while Éclipse is under way. `blind`: aimed at the Lance, no line of sight needed.
 * `first`: the Lance is laid before anybody moves.
 */
export const LANCE = 7139;
const CALL_BACK = 30712;
const LAY_LANCE = 24627;
export function lanceOf(name, effects, criterion) {
  const c = criterion ?? "";
  const list = effects ?? [];
  const about = /HS=336[01]/.test(c) || list.some((e) => /\bF7139\b/.test(e.targetMask ?? "") || (SUMMON.has(id(e)) && e.diceNum === LANCE));
  if (!about) return null;
  const call = list.find((e) => id(e) !== 1160 && e.diceNum === CALL_BACK && LAUNCH.has(id(e)));
  const lays = list.findIndex((e) => SUMMON.has(id(e)));
  const moves = list.findIndex((e) => MOVE[id(e)]);
  return {
    use: name === "Jormun" ? "home" : name === "Épilogue" ? "fetch" : /HS=3361/.test(c) ? "ground" : /HS=3360/.test(c) ? "hand" : list.some((e) => LAUNCH.has(id(e)) && has(e, /^\*E3361$/) && has(e, /^\*e3589$/)) ? "either" : "any",
    back: !call ? "" : call.zoneDescr?.shape === 97 ? "always" : "aimed",
    ban: /HS!3735/.test(c), blind: name === "Noa" || name === "Épilogue", first: lays >= 0 && moves > lays,
  };
}
/** The lines of such a spell, those of its tooltip: the same numbers are written again in the sub-spells, once for each place the Lance can be. */
export function lanced(effects) {
  const all = effects ?? [];
  const told = all.some((e) => has(e, /^F50000$/) && DMG[id(e)]);
  const lays = all.some((e) => e.diceNum === LAY_LANCE) && !all.some((e) => SUMMON.has(id(e)));
  return [
    ...all.filter((e) => !LAUNCH.has(id(e)) && !has(e, /^\*E3589$/) && !(told && DMG[id(e)] && !has(e, /^F50000$/)))
      .map((e) => ({ ...e, targetMask: tokens(e).filter((t) => !/^(\*E3360|F50000)$/.test(t)).join(",") })),
    // Fer Rouge: laid by a sub-spell alone.
    ...(lays ? [{ effectId: 181, diceNum: LANCE, diceSide: 1, value: 1, targetMask: "a,A", triggers: "I", duration: 0, delay: 0, random: 0, zoneDescr: { shape: 80, param1: 1, param2: 0 } }] : []),
  ];
}
/** What these spells do that the general rules do not know, read one by one; the numbers still come from the data. Movements: see `moves`, with "ram" and "beside" as moments. */
const LANCE_MOVES = {
  // Pushes the target it ends up beside, by as many cells as there were between them.
  "Charge Héroïque": [["push", 5, 80, 1, 0, 1, "zone", 0, 0, "ram"]],
  // Landed beside the target: goes to its other side, then steps back.
  "Balestra": [["mirror", 0, 80, 1, 0, 1, "zone", 0, 1, "beside", 1], ["recoil", 2, 80, 1, 0, 1, "zone", 0, 1, "beside", 1]],
  "Lance-cyclone": [["approach", 4, 80, 1, 0, 0, "always", 0, 1, ""], ["push", 3, 108, 1, 63, 1, "", 1, 0, "", 1]],
};
/** Kept as they are: the flat damage less, and the marks that wait for something to happen. */
const LESS = 265;
export function lanceExtras(name, effects, base) {
  const e = (effects ?? []).find((x) => id(x) === LESS);
  const zone = name === "Ydra" ? zoneOf(effects.find((x) => DMG[id(x)])) : e && zoneOf(e);
  const rows = e ? [["armor", e.value, e.value, 1, 0, 0, name === "Ydra" ? 1 : 14, ...zone, ...(name === "Ydra" ? [1] : [])]] : [];
  if (name === "Étreinte de Valkyr") return [...rows, ["embrace", 10, 10, 1, 0, 0, 14, 80, 1, 0]];
  if (name === "Terre du Milieu") { const p = effects.find((x) => id(x) === 138); return [["power", p.diceNum, p.diceNum, p.duration, 0, 0, 1, ...zoneOf(p), 1]]; }
  if (name === "Parade") return [...base, ["parade", 1, 1, 1, 0, 0, 1, 80, 1, 0]];
  if (name === "Noa") return [...base, ["noa", 1, 1, 2, 0, 0, 48, ...zoneOf(effects.find((x) => DMG[id(x)]))]];
  if (name === "Poinçon") return [["fixed", 1, 1, 1, 0, 0, 62, 88, 1, 0]];
  return [...base, ...rows];
}
/** @param ranks (spellId) => its raw ranks */
export function lanceMore(name, effects, ranks) {
  const sub = (spell, grade) => (ranks(spell) ?? []).find((l) => l.grade === grade)?.effects ?? [];
  const blow = (l, n = 0) => row(l.filter((e) => DMG[id(e)])[n], false);
  const cells = (l, kind) => l.find((e) => MOVE[id(e)] === kind).diceNum;
  if (name === "Parade") { const l = sub(23387, 4); return { ri: [blow(l), cells(l, "push")] }; }
  if (name === "Noa") return { bu: blow(sub(24959, 6)) };
  if (name === "Jormun") return { li: blow(effects), ar: blow(effects, 1) };
  if (name === "Holmgang") { const l = sub(23847, 1); return { ci: [blow(l), cells(l, "pull"), ...zoneOf(effects.find((e) => id(e) === 1091))] }; }
  if (name === "Javelot-foudre") return { bo: 2 };
  if (name === "Éclipse") return { ec: 1 };
  return {};
}
/** The spells of the Iop that leave a mark, and what the mark is worth (see poutch/iop.ts): the lines of the data that wait for a blow, a step or the end of a turn, told in one row. */
export function iopExtras(name, effects, base) {
  const line = (n, trigger) => (effects ?? []).find((e) => id(e) === n && (e.triggers ?? "I") === trigger);
  const one = [ONE_CELL, 1, 0];
  if (name === "Épée du Jugement") return [...base, ["condemned", 1, 1, 2, 0, 0, 48, ...one]];
  if (name === "Tempête de Puissance") return [...base, ["storm", 1, 1, -1, 0, 0, 48, ...one]];
  if (name === "Friction") return [...base, ["friction", 1, 1, 2, 0, 0, 62, ...one]];
  if (name === "Massacre") { const n = line(1223, "D|XD").diceNum; return [...base, ["massacre", n, n, 2, 0, 0, 48, ...one]]; }
  if (name === "Agitation") { const n = line(138, "CCMPARR").diceNum; return [...base, ["stride", n, n, 1, 0, 0, 14, ...one]]; }
  if (name === "Sentence") { const e = line(99, "TE"); return [["sentence", e.diceNum, e.diceSide, 1, 0, 0, 62, ...one]]; }
  return base;
}
/** The same for the Féca (see poutch/feca.ts). */
export function fecaExtras(name, effects, base) {
  const line = (n, trigger) => (effects ?? []).find((e) => id(e) === n && (e.triggers ?? "I") === trigger);
  const one = [ONE_CELL, 1, 0];
  if (name === "Défiance") { const n = line(753, "I").diceNum; return [["lock", n, n, 1, 0, 0, 14, 81, 1, 0, 1]]; }
  if (name === "Ataraxie") { const n = 100 - line(1163, "D|DTE|DTB|DV|PD").diceNum; return [...base, ["taken", -n, -n, 1, 0, 0, 14, ...one], ["ataraxia", 1, 1, 1, 0, 0, 14, ...one]]; }
  if (name === "Barricade") { const n = line(128, "DIS|DR").diceNum; return [...base, ["barricade", n, n, 1, 0, 0, 14, ...one]]; }
  if (name === "Bastion") { const n = line(138, "DIS|DM").diceNum; return [...base, ["bastion", n, n, 1, 0, 0, 14, ...one]]; }
  if (name === "Barrière") return [...base, ["barrier", 1, 1, 1, 0, 0, 62, ...one]];
  return base;
}
/** The Sacrieur (see poutch/blood.ts): the life it gives up, the damage made of life, and the marks that wait for a blow. */
const SWORDS = [434, 5192];
export function sacExtras(name, effects, base) {
  const list = effects ?? [];
  const n = (a) => list.find((e) => id(e) === a)?.diceNum;
  const one = [ONE_CELL, 1, 0];
  const zone = (a) => zoneOf(list.find((e) => id(e) === a));
  const lose = n(1048) ? [["lose", n(1048), n(1048), 0, 0, 0, 1, ...one]] : [];
  if (["Carnage", "Déchaînement", "Immolation", "Entaille", "Libation"].includes(name)) base = [...base, ...lose];
  if (name === "Supplice") { const v = list.find((e) => id(e) === 786).value; return [...base, ["torment", v, v, 1, 0, 0, 62, ...one]]; }
  if (name === "Perfusion") return [...base, ["infusion", n(2020), n(2020), 2, 0, 0, 12, ...zone(90)]];
  if (name === "Mutilation") return [...base, ...lose, ["maim", 1, 1, -1, 0, 0, 1, ...one]];
  if (name === "Berserk") return [...base, ...lose, ["berserk", 1, 1, -1, 0, 0, 1, ...one]];
  if (name === "Libation") return [...base, ["libation", 1, 1, 1, 1, 2, 1, ...one]];
  if (name === "Fluctuation") return [...base, ["pace", n(128), n(128), 1, 0, 0, 8, 97, 1, 0, 0, SWORDS]];
  if (name === "Liens du Sang") return [...base, ["bond", 1, 1, 1, 0, 0, 48, ...one]];
  if (name === "Couronne d'Épines") return [...base, ["thorns", n(1223), n(1223), 1, 0, 0, 1, ...one]];
  if (name === "Pilori") return [...base, ["pillory", n(1109), n(1109), 1, 0, 0, 62, ...one]];
  if (name === "Sacrifice") return [["shelter", 1, 1, 2, 0, 0, 12, ...zone(765)]];
  if (name === "Pénitence") return [...base, ["penance", 1, 1, 1, 0, 0, 62, ...one]];
  if (name === "Transfusion") return [["life", n(89), n(89), 0, 0, 0, 48, ...zone(89)], ...base];
  if (name === "Châtiment") return [["life", n(89), n(89), 0, 0, 0, 48, ...zone(89)], ...lose];
  if (name === "Punition") return [["eroded", n(1118), n(1118), 0, 0, 0, 48, ...one]];
  if (name === "Rituel de Jashin") return [["ritual", 1, 1, 2, 0, 0, 48, ...one]];
  return base;
}
/**
 * The Osamodas and its creatures: what waits, what is shared, what follows. How each one is played is told in src/games/dofus/poutch/osa.ts.
 */
export function osaExtras(name, effects, base) {
  const e = (a) => (effects ?? []).find((x) => id(x) === a);
  const one = [ONE_CELL, 1, 0];
  if (name === "Serres du Vautour") return [...base, ["vulture", e(786).value, e(786).value, 1, 0, 0, 48, ...zoneOf(e(786))]];
  if (name === "Cortège Sauvage") return [["cortege", 1, 1, 2, 0, 0, 1, ...one]];
  if (name === "Pacte Bestial") return [["bestial", 1, 1, 3, 0, 0, 1, ...one]];
  if (name === "Communion Animale") return [["communion", 1, 1, 1, 0, 0, 9, ...one]];
  if (name === "Laisse Spirituelle") return [["leash", 1, 1, 1, 0, 0, 60, ...one]];
  if (name === "Gobgobage") return [["gobble", e(279).diceNum, e(279).diceNum, 0, 0, 0, 52, ...one]];
  if (name === "Gobédience") return [["guarded", 1, 1, 1, 0, 0, 4, ...one], ["guarded", 1, 1, 2, 0, 0, 8, ...one]];
  if (name === "Renaissance" && e(108)) return [["rebirth", e(108).diceNum, e(108).diceSide, 1, 0, 0, 1, ...one]];
  return base;
}
/** The circle of the ritual lies under its caster, for the caster alone. */
export const sacGlyphs = (name, base) => (name === "Rituel de Jashin" ? [["aura", 2, 67, 3, 0, [], [["free", 1, 1, 0, 0, 0, 2, 67, 3, 0]]]] : base);
/** Renfort: "the first free cell between the friend and the caster", told in a spell of its own. */
export const fecaMoves = (name, base) => (name === "Renfort" ? { moves: [["jump", 6, 108, 1, 63, 0, "always", 0, 1, ""]], other: false } : base);
export const lanceMoves = (name, base) => { const l = LANCE_MOVES[name] ?? []; const early = l.filter((m) => m[8]); return name === "Lance-cyclone" ? l : [...base, ...early, ...l.filter((m) => !m[8])]; };
