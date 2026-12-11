import { effectiveness, MOVES, natureMod, statValue, type Move, type Species, type Stat } from "./dex";

/**
 * Damage calculator for Pokémon Champions (generation 9 formula, level 50, stat points instead of EVs).
 * Covers what decides most battles: stats, boosts, nature, STAB, type chart, critical hits, the 16 damage rolls,
 * weather, terrain, screens, spread moves in doubles, burn, the usual held items and the usual abilities.
 * Not covered (yet): variable-power moves other than a power typed in by hand, Parental Bond, Protean-like type changes.
 */
export type Boosts = Record<"atk" | "def" | "spa" | "spd" | "spe", number>;
export type Combatant = {
  species: Species;
  item: string;
  ability: string;
  nature: string;
  points: Record<Stat, number>;
  boosts: Boosts;
  burned: boolean;
  /** Current HP, in percent of the maximum. */
  hpPct: number;
};
export type Weather = "" | "sun" | "rain" | "sand" | "snow";
export type Terrain = "" | "electric" | "grassy" | "misty" | "psychic";
export type Field = { weather: Weather; terrain: Terrain; doubles: boolean; reflect: boolean; lightScreen: boolean; auroraVeil: boolean; helpingHand: boolean };
export const NO_FIELD: Field = { weather: "", terrain: "", doubles: false, reflect: false, lightScreen: false, auroraVeil: false, helpingHand: false };
export const noBoosts = (): Boosts => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });

export const maxHp = (c: Combatant) => statValue("hp", c.species.stats[0], c.points.hp);
export const statOf = (c: Combatant, stat: Stat) => {
  const i = ["hp", "atk", "def", "spa", "spd", "spe"].indexOf(stat);
  return statValue(stat, c.species.stats[i], c.points[stat], natureMod(c.nature, stat));
};
const stage = (b: number) => (b >= 0 ? (2 + b) / 2 : 2 / (2 - b));
const floor = Math.floor;
/** Pokémon Showdown's way to apply a modifier (in 4096ths, halves round down). */
const mod = (value: number, m: number) => Math.trunc((Math.trunc(value * Math.trunc(m * 4096)) + 2047) / 4096);

const TYPE_ITEMS: Record<string, string> = {
  charcoal: "Fire", mysticwater: "Water", magnet: "Electric", miracleseed: "Grass", nevermeltice: "Ice", blackbelt: "Fighting", poisonbarb: "Poison",
  softsand: "Ground", sharpbeak: "Flying", twistedspoon: "Psychic", silverpowder: "Bug", hardstone: "Rock", spelltag: "Ghost", dragonfang: "Dragon", blackglasses: "Dark",
  metalcoat: "Steel", silkscarf: "Normal", fairyfeather: "Fairy",
};
const BERRIES: Record<string, string> = {
  occaberry: "Fire", passhoberry: "Water", wacanberry: "Electric", rindoberry: "Grass", yacheberry: "Ice", chopleberry: "Fighting", kebiaberry: "Poison", shucaberry: "Ground",
  cobaberry: "Flying", payapaberry: "Psychic", tangaberry: "Bug", chartiberry: "Rock", kasibberry: "Ghost", habanberry: "Dragon", colburberry: "Dark", babiriberry: "Steel", roseliberry: "Fairy",
};
const IMMUNE_ABILITY: Record<string, string> = {
  Levitate: "Ground", "Earth Eater": "Ground", "Flash Fire": "Fire", "Well-Baked Body": "Fire", "Water Absorb": "Water", "Storm Drain": "Water", "Dry Skin": "Water",
  "Volt Absorb": "Electric", "Lightning Rod": "Electric", "Motor Drive": "Electric", "Sap Sipper": "Grass",
};
const SKIN: Record<string, string> = { Aerilate: "Flying", Pixilate: "Fairy", Refrigerate: "Ice", Galvanize: "Electric", Dragonize: "Dragon" };
const IGNORES_ABILITY = ["Mold Breaker", "Teravolt", "Turboblaze"];

/** Abilities and items the calculator knows, to tell the player what is taken into account. */
export const HANDLED_ABILITIES = [
  ...Object.keys(IMMUNE_ABILITY), ...Object.keys(SKIN), "Adaptability", "Technician", "Huge Power", "Pure Power", "Hustle", "Tough Claws", "Strong Jaw", "Iron Fist", "Sharpness", "Mega Launcher", "Solar Power",
  "Blaze", "Torrent", "Overgrow", "Swarm", "Transistor", "Dragon's Maw", "Steelworker", "Rocky Payload", "Thick Fat", "Fur Coat", "Ice Scales", "Multiscale", "Shadow Shield", "Filter", "Solid Rock", "Prism Armor",
  "Fluffy", "Heatproof", "Wonder Guard", "Grass Pelt", "Mold Breaker", "Teravolt", "Turboblaze",
];

export type Result = {
  /** The 16 damage rolls, lowest first (one hit). */
  rolls: number[];
  min: number;
  max: number;
  minPct: number;
  maxPct: number;
  hp: number;
  hits: [number, number];
  mult: number;
  /** Number of hits to KO: guaranteed, and possible (null when out of reach in 4). */
  ko: { guaranteed: number | null; possible: number | null; chance: number };
  note: "immune" | "status" | "none" | "variable";
};

export type Opts = { crit: boolean; bp?: number };

function itemId(c: Combatant) {
  return c.item;
}

/** Damage of `moveId` from `att` to `def`. */
export function calcDamage(att: Combatant, def: Combatant, moveId: string, field: Field, opts: Opts): Result {
  const mv = MOVES[moveId] as Move | undefined;
  const hp = maxHp(def);
  const empty = (note: Result["note"]): Result => ({ rolls: Array(16).fill(0), min: 0, max: 0, minPct: 0, maxPct: 0, hp, hits: [1, 1], mult: 1, ko: { guaranteed: null, possible: null, chance: 0 }, note });
  if (!mv || mv.cat === "Status") return empty("status");
  const hits: [number, number] = mv.hits === undefined ? [1, 1] : typeof mv.hits === "number" ? [mv.hits, mv.hits] : mv.hits;
  const mold = IGNORES_ABILITY.includes(att.ability);
  const defAb = mold ? "" : def.ability;
  const attAb = att.ability;

  // Move type (-ate abilities turn Normal moves into another type).
  let type = mv.type;
  let skinBoost = false;
  if (mv.type === "Normal" && SKIN[attAb]) {
    type = SKIN[attAb];
    skinBoost = true;
  }

  let mult = effectiveness(type, def.species.types);
  const immuneType = IMMUNE_ABILITY[defAb];
  if (immuneType === type) mult = 0;
  if (defAb === "Wonder Guard" && mult <= 1) mult = 0;
  if (def.item === "airballoon" && type === "Ground") mult = 0;
  if (mult === 0) return { ...empty("immune"), mult: 0 };

  if (mv.ohko) return { ...empty("none"), rolls: Array(16).fill(hp), min: hp, max: hp, minPct: 100, maxPct: 100, mult, ko: { guaranteed: 1, possible: 1, chance: mv.acc ? mv.acc / 100 : 1 } };
  if (mv.fixed !== undefined) {
    const d = mv.fixed;
    return finish(Array(16).fill(d), hp, hits, mult, def.hpPct);
  }

  let bp = opts.bp ?? mv.bp;
  if (mv.varBp && opts.bp === undefined) bp = 60;
  // Base power modifiers.
  let bpMod = 1;
  if (attAb === "Technician" && bp <= 60) bpMod *= 1.5;
  if (attAb === "Tough Claws" && mv.flags?.includes("contact")) bpMod *= 1.3;
  if (attAb === "Strong Jaw" && mv.flags?.includes("bite")) bpMod *= 1.5;
  if (attAb === "Iron Fist" && mv.flags?.includes("punch")) bpMod *= 1.2;
  if (attAb === "Sharpness" && mv.flags?.includes("slicing")) bpMod *= 1.5;
  if (attAb === "Mega Launcher" && mv.flags?.includes("pulse")) bpMod *= 1.5;
  if (skinBoost) bpMod *= 1.2;
  if (attAb === "Transistor" && type === "Electric") bpMod *= 1.3;
  if (attAb === "Dragon's Maw" && type === "Dragon") bpMod *= 1.5;
  if (attAb === "Steelworker" && type === "Steel") bpMod *= 1.5;
  if (attAb === "Rocky Payload" && type === "Rock") bpMod *= 1.5;
  if (att.hpPct <= 33.4 && ((attAb === "Blaze" && type === "Fire") || (attAb === "Torrent" && type === "Water") || (attAb === "Overgrow" && type === "Grass") || (attAb === "Swarm" && type === "Bug"))) bpMod *= 1.5;
  const boostType = TYPE_ITEMS[itemId(att)];
  if (boostType === type) bpMod *= 1.2;
  if (itemId(att) === "normalgem" && type === "Normal") bpMod *= 1.3;
  if ((itemId(att) === "muscleband" && mv.cat === "Physical") || (itemId(att) === "wiseglasses" && mv.cat === "Special")) bpMod *= 1.1;
  // Terrain and field helpers.
  const attGrounded = !att.species.types.includes("Flying") && attAb !== "Levitate" && att.item !== "airballoon";
  const defGrounded = !def.species.types.includes("Flying") && defAb !== "Levitate" && def.item !== "airballoon";
  if (attGrounded) {
    if (field.terrain === "electric" && type === "Electric") bpMod *= 1.3;
    if (field.terrain === "grassy" && type === "Grass") bpMod *= 1.3;
    if (field.terrain === "psychic" && type === "Psychic") bpMod *= 1.3;
  }
  if (defGrounded && field.terrain === "misty" && type === "Dragon") bpMod *= 0.5;
  if (field.terrain === "grassy" && moveId === "earthquake") bpMod *= 0.5;
  if (field.helpingHand) bpMod *= 1.5;
  const power = Math.max(1, mod(bp, bpMod));

  // Attack and defence statistics.
  const offMon = mv.offTarget ? def : att;
  const offStat: Stat = mv.offStat ?? (mv.cat === "Physical" ? "atk" : "spa");
  const defStat: Stat = mv.defStat ?? (mv.cat === "Physical" ? "def" : "spd");
  const offKey = (offStat === "def" ? "def" : offStat === "spa" ? "spa" : offStat === "spd" ? "spd" : "atk") as keyof Boosts;
  const defKey = (defStat === "atk" ? "atk" : defStat === "spa" ? "spa" : defStat === "spd" ? "spd" : "def") as keyof Boosts;
  let offB = offMon.boosts[offKey];
  let defB = def.boosts[defKey];
  if (opts.crit) {
    offB = Math.max(0, offB);
    defB = Math.min(0, defB);
  }
  let A = floor(statOf(offMon, offStat) * stage(offB));
  let D = floor(statOf(def, defStat) * stage(defB));
  let aMod = 1;
  let dMod = 1;
  const physical = mv.cat === "Physical";
  if (offStat === "atk" || offStat === "spa") {
    if (itemId(att) === "choiceband" && physical) aMod *= 1.5;
    if (itemId(att) === "choicespecs" && !physical) aMod *= 1.5;
    if ((attAb === "Huge Power" || attAb === "Pure Power") && physical) aMod *= 2;
    if (attAb === "Hustle" && physical) aMod *= 1.5;
    if (attAb === "Solar Power" && !physical && field.weather === "sun") aMod *= 1.5;
    if (itemId(att) === "lightball" && att.species.base === "Pikachu") aMod *= 2;
  }
  if (defStat === "spd" && itemId(def) === "assaultvest") dMod *= 1.5;
  if (defStat === "spd" && field.weather === "sand" && def.species.types.includes("Rock")) dMod *= 1.5;
  if (defStat === "def" && field.weather === "snow" && def.species.types.includes("Ice")) dMod *= 1.5;
  if (defStat === "def" && defAb === "Fur Coat") dMod *= 2;
  if (defStat === "def" && defAb === "Grass Pelt" && field.terrain === "grassy") dMod *= 1.5;
  A = Math.max(1, mod(A, aMod));
  D = Math.max(1, mod(D, dMod));

  const base = floor(floor((floor((2 * 50) / 5) + 2) * power * A / D) / 50) + 2;

  // Final modifiers, applied roll by roll.
  const spread = field.doubles && mv.spread;
  const stab = att.species.types.includes(type) ? (attAb === "Adaptability" ? 2 : 1.5) : 1;
  const weather = field.weather === "sun" ? (type === "Fire" ? 1.5 : type === "Water" ? 0.5 : 1) : field.weather === "rain" ? (type === "Water" ? 1.5 : type === "Fire" ? 0.5 : 1) : 1;
  const burn = att.burned && physical && attAb !== "Guts" && moveId !== "facade" ? 0.5 : 1;
  const screen = !opts.crit && ((physical && (field.reflect || field.auroraVeil)) || (!physical && (field.lightScreen || field.auroraVeil))) ? (field.doubles ? 2732 / 4096 : 0.5) : 1;
  let fin = 1;
  if (itemId(att) === "lifeorb") fin *= 5324 / 4096;
  if (itemId(att) === "expertbelt" && mult > 1) fin *= 1.2;
  if (mult > 1 && (defAb === "Filter" || defAb === "Solid Rock" || defAb === "Prism Armor")) fin *= 0.75;
  if ((defAb === "Multiscale" || defAb === "Shadow Shield") && def.hpPct >= 100) fin *= 0.5;
  if (defAb === "Thick Fat" && (type === "Fire" || type === "Ice")) fin *= 0.5;
  if (defAb === "Heatproof" && type === "Fire") fin *= 0.5;
  if (defAb === "Ice Scales" && !physical) fin *= 0.5;
  if (defAb === "Fluffy") {
    if (mv.flags?.includes("contact")) fin *= 0.5;
    if (type === "Fire") fin *= 2;
  }
  const berry = BERRIES[itemId(def)];
  if (berry && berry === type && mult > 1) fin *= 0.5;
  if (itemId(def) === "chilanberry" && type === "Normal") fin *= 0.5;

  const rolls: number[] = [];
  for (let r = 85; r <= 100; r++) {
    let d = base;
    if (spread) d = mod(d, 0.75);
    d = mod(d, weather);
    if (opts.crit) d = mod(d, 1.5);
    d = floor((d * r) / 100);
    d = stab !== 1 ? mod(d, stab) : d;
    d = floor(d * mult);
    d = burn !== 1 ? mod(d, burn) : d;
    d = screen !== 1 ? mod(d, screen) : d;
    d = fin !== 1 ? mod(d, fin) : d;
    rolls.push(Math.max(1, d));
  }
  return finish(rolls, hp, hits, mult, def.hpPct);
}

function finish(rolls: number[], hp: number, hits: [number, number], mult: number, hpPct: number): Result {
  const cur = Math.max(1, Math.round((hp * hpPct) / 100));
  const min = rolls[0] * hits[0];
  const max = rolls[15] * hits[1];
  let guaranteed: number | null = null;
  let possible: number | null = null;
  for (let n = 1; n <= 4; n++) {
    if (possible === null && rolls[15] * hits[1] * n >= cur) possible = n;
    if (guaranteed === null && rolls[0] * hits[0] * n >= cur) guaranteed = n;
  }
  const one = rolls.filter((r) => r * hits[1] >= cur).length / 16;
  return { rolls, min, max, minPct: (min / hp) * 100, maxPct: (max / hp) * 100, hp, hits, mult, ko: { guaranteed, possible, chance: one }, note: "none" };
}

/**
 * Chance (0 to 1) that `n` hits of the same attack KO, each hit drawing one of the 16 damage rolls at random.
 * Exact (the sum of every combination of rolls), for up to 4 hits. `hpPct` is the target's current HP in percent.
 */
export function koChance(r: Result, hpPct: number, n: number): number {
  if (r.note !== "none" || n < 1) return 0;
  const cur = Math.max(1, Math.round((r.hp * hpPct) / 100));
  let sums = new Map<number, number>([[0, 1]]);
  for (let i = 0; i < Math.min(4, n); i++) {
    const next = new Map<number, number>();
    for (const [total, ways] of sums) for (const roll of r.rolls) next.set(total + roll * r.hits[1], (next.get(total + roll * r.hits[1]) ?? 0) + ways);
    sums = next;
  }
  let ko = 0;
  let all = 0;
  for (const [total, ways] of sums) {
    all += ways;
    if (total >= cur) ko += ways;
  }
  return all ? ko / all : 0;
}
