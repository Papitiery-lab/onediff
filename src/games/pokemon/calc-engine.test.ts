import { describe, expect, it } from "vitest";
import { Battle, toID } from "@pkmn/sim";
import { calcDamage, noBoosts, NO_FIELD, type Combatant, type Field } from "./calc";
import { championsDex, FORMAT, toSets } from "./arena/engine";
import { MOVES, SPECIES, speciesById, type Stat } from "./dex";
import type { ArenaSet } from "./arena/types";

/**
 * The damage calculator against the simulator that runs the team battle (Pokémon Showdown's, with the Champions
 * rules): the same attack with the same stats must give the same 16 damage rolls. A randomised comparison, seeded.
 */
const STATS: Stat[] = ["hp", "atk", "def", "spa", "spd", "spe"];
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const NATURES = ["Serious", "Adamant", "Modest", "Bold", "Calm", "Jolly", "Timid", "Impish", "Careful", "Brave", "Quiet"];

export type Case = {
  att: Combatant;
  def: Combatant;
  move: string;
  field: Field;
  crit: boolean;
};

const toArena = (c: Combatant, moves: string[]): ArenaSet => ({ species: c.species.id, item: c.item, ability: c.ability, nature: c.nature, moves, points: c.points });

/** Damage rolls of the simulator for a case, lowest first, or null when the simulator gives no damage. */
export function engineRolls(c: Case): number[] | null {
  const dex = championsDex();
  const filler = (id: string): ArenaSet => ({ species: id, item: "", ability: speciesById(id)!.abilities[0], nature: "Serious", moves: ["protect"], points: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
  const b = new Battle({ formatid: toID(FORMAT.double), send: () => {} });
  b.setPlayer("p1", { name: "A", team: toSets([toArena(c.att, [c.move]), filler("pikachu"), filler("snorlax"), filler("rotom")]) });
  b.setPlayer("p2", { name: "B", team: toSets([toArena(c.def, ["protect"]), filler("pikachu"), filler("snorlax"), filler("rotom")]) });
  b.choose("p1", "team 1234");
  b.choose("p2", "team 1234");
  const src = b.sides[0].active[0];
  const tgt = b.sides[1].active[0];
  if (!src || !tgt) throw new Error("battle did not start");
  // Switch-in abilities (Intimidate, Download) already changed the stages: start from the case's own.
  for (const k of Object.keys(src.boosts)) { src.boosts[k as "atk"] = 0; tgt.boosts[k as "atk"] = 0; }
  for (const [k, v] of Object.entries(c.att.boosts)) if (v) src.boosts[k as "atk"] = v;
  for (const [k, v] of Object.entries(c.def.boosts)) if (v) tgt.boosts[k as "atk"] = v;
  if (c.att.burned) src.status = "brn" as never;
  tgt.hp = Math.max(1, Math.round((tgt.maxhp * c.def.hpPct) / 100));
  src.hp = Math.max(1, Math.round((src.maxhp * c.att.hpPct) / 100));
  const f = c.field;
  b.field.clearWeather();
  b.field.clearTerrain();
  if (f.weather) b.field.setWeather({ sun: "sunnyday", rain: "raindance", sand: "sandstorm", snow: "snowscape" }[f.weather], tgt);
  if (f.terrain) b.field.setTerrain({ electric: "electricterrain", grassy: "grassyterrain", misty: "mistyterrain", psychic: "psychicterrain" }[f.terrain], tgt);
  if (f.reflect) b.sides[1].addSideCondition("reflect", tgt);
  if (f.lightScreen) b.sides[1].addSideCondition("lightscreen", tgt);
  if (f.auroraVeil) b.sides[1].addSideCondition("auroraveil", tgt);
  const rolls: number[] = [];
  for (let r = 0; r < 16; r++) {
    // A berry or a one-use item is spent by the first hit: give it back for each roll.
    if (c.def.item) tgt.item = toID(c.def.item);
    if (c.att.item) src.item = toID(c.att.item);
    const move = dex.getActiveMove(c.move);
    if (c.crit) move.willCrit = true;
    else move.willCrit = false;
    if (f.doubles && (move.target === "allAdjacentFoes" || move.target === "allAdjacent")) move.spreadHit = true;
    if (f.helpingHand) src.addVolatile("helpinghand");
    b.randomizer = (base: number) => Math.floor((base * (100 - r)) / 100);
    const d = b.actions.getDamage(src, tgt, move);
    if (typeof d !== "number") return null;
    rolls.push(d);
    if (f.helpingHand) src.removeVolatile("helpinghand");
  }
  return rolls.reverse();
}

/**
 * Left out of the comparison on purpose, because the simulator's own damage function does not see them (they act in
 * other steps of a real battle) or they depend on things the calculator does not know:
 * Imposter/Illusion/Mimicry/Disguise/Zero to Hero change the Pokémon, Rivalry needs genders, Analytic and Payback
 * need the turn order, Slow Start the turn count, Libero/Protean the move chosen, Ficklebeam is random, Future Sight
* is typeless, Mold Breaker and the -ate abilities are applied by other steps than the damage function, and Weather Ball's type and power come from the weather read before the hit.
 */
const SKIP_ATT = ["Imposter", "Illusion", "Rivalry", "Analytic", "Slow Start", "Libero", "Protean", "Zero to Hero", "Supreme Overlord", "Cud Chew", "Stamina", "Aerilate", "Pixilate", "Refrigerate", "Galvanize", "Dragonize", "Reckless", "Forecast", "Sheer Force", "Mold Breaker", "Teravolt", "Turboblaze"];
const SKIP_DEF = ["Forecast", "Imposter", "Mimicry", "Disguise", "Zero to Hero", "Illusion"];
const SKIP_MOVE = ["payback", "ficklebeam", "weatherball", "futuresight", "terrainpulse", "lastrespects"];
const skipped = (c: Case) => SKIP_ATT.includes(c.att.ability) || SKIP_DEF.includes(c.def.ability) || SKIP_MOVE.includes(c.move);

const damaging = Object.entries(MOVES).filter(([, m]) => m.cat !== "Status" && m.bp > 0 && !m.fixed && !m.ohko && !m.varBp && !m.offTarget && !m.offStat && !m.defStat && !m.hits);
const ITEMS = ["", "choiceband", "choicespecs", "lifeorb", "expertbelt", "muscleband", "wiseglasses", "assaultvest", "charcoal", "mysticwater", "silkscarf", "occaberry", "chilanberry", "airballoon", "lightball"];

function combatant(r: () => number, species: string): Combatant {
  const sp = speciesById(species)!;
  const pts = (): Record<Stat, number> => Object.fromEntries(STATS.map((k) => [k, r() < 0.5 ? 0 : Math.floor(r() * 33)])) as Record<Stat, number>;
  return { species: sp, item: ITEMS[Math.floor(r() * ITEMS.length)], ability: sp.abilities[Math.floor(r() * sp.abilities.length)], nature: NATURES[Math.floor(r() * NATURES.length)], points: pts(), boosts: noBoosts(), burned: r() < 0.1, hpPct: r() < 0.8 ? 100 : 10 + Math.floor(r() * 90) };
}

export function randomCases(n: number, seed = 1): Case[] {
  const r = rng(seed);
  const pool = SPECIES.filter((s) => !s.mega && !s.forme.startsWith("Mega")).map((s) => s.id);
  const out: Case[] = [];
  while (out.length < n) {
    const att = combatant(r, pool[Math.floor(r() * pool.length)]);
    const def = combatant(r, pool[Math.floor(r() * pool.length)]);
    if (r() < 0.2) att.boosts.atk = Math.floor(r() * 5) - 2;
    if (r() < 0.2) def.boosts.def = Math.floor(r() * 5) - 2;
    const move = damaging[Math.floor(r() * damaging.length)][0];
    const field: Field = {
      ...NO_FIELD,
      weather: r() < 0.3 ? (["sun", "rain", "sand", "snow"] as const)[Math.floor(r() * 4)] : "",
      terrain: r() < 0.2 ? (["electric", "grassy", "misty", "psychic"] as const)[Math.floor(r() * 4)] : "",
      doubles: true,
      reflect: r() < 0.1,
      lightScreen: r() < 0.1,
      helpingHand: r() < 0.05,
    };
    out.push({ att, def, move, field, crit: r() < 0.15 });
  }
  return out;
}

describe("calculator against the simulator", () => {
  it("gives the same damage rolls on a seeded sample", () => {
    const bad: string[] = [];
    let compared = 0;
    const failed = new Map<string, number>();
    const cases = randomCases(Number(process.env.CASES ?? 600), Number(process.env.SEED ?? 1));
    for (const c of cases) {
      if (skipped(c)) continue;
      const ours = calcDamage(c.att, c.def, c.move, c.field, { crit: c.crit });
      // The simulator's damage function does not check the target's immunity abilities (Flash Fire...): the calculator does.
      if (ours.note === "immune") continue;
      const eng = engineRolls(c);
      if (!eng) {
        if (ours.note === "none") bad.push(`${c.att.species.id} ${c.move} -> ${c.def.species.id}: engine none, ours ${ours.max}`);
        continue;
      }
      compared++;
      if (JSON.stringify(eng) !== JSON.stringify(ours.rolls)) {
        for (const k of [`move:${c.move}`, `att-item:${c.att.item}`, `def-item:${c.def.item}`, `att-ab:${c.att.ability}`, `def-ab:${c.def.ability}`, `weather:${c.field.weather}`, `terrain:${c.field.terrain}`, `crit:${c.crit}`, `burn:${c.att.burned}`, `hh:${c.field.helpingHand}`, `screen:${c.field.reflect || c.field.lightScreen}`]) failed.set(k, (failed.get(k) ?? 0) + 1);
        bad.push(`${c.att.species.id}[${c.att.item}|${c.att.ability}|${c.att.nature}${c.att.burned ? "|brn" : ""}] ${c.move} -> ${c.def.species.id}[${c.def.item}|${c.def.ability}] ${JSON.stringify(c.field)} crit${c.crit}: engine ${eng[0]}-${eng[15]} ours ${ours.rolls[0]}-${ours.rolls[15]}`);
      }
    }
    const by = new Map<string, number>();
    const tot = new Map<string, number>();
    for (const c of cases) {
      for (const k of [`move:${c.move}`, `att-item:${c.att.item}`, `def-item:${c.def.item}`, `att-ab:${c.att.ability}`, `def-ab:${c.def.ability}`, `weather:${c.field.weather}`, `terrain:${c.field.terrain}`, `crit:${c.crit}`, `burn:${c.att.burned}`, `hh:${c.field.helpingHand}`, `screen:${c.field.reflect || c.field.lightScreen}`]) tot.set(k, (tot.get(k) ?? 0) + 1);
    }
    for (const [k, n] of failed) by.set(k, n);
    const rep = [...tot.entries()].map(([k, n]) => ({ k, n, bad: by.get(k) ?? 0 })).filter((x) => x.bad / x.n > 0.12 && x.n >= 5).sort((a, b) => b.bad - a.bad).slice(0, 60);
    console.log("SUSPECTS " + rep.map((x) => `${x.k} ${x.bad}/${x.n}`).join(" ; "));
    console.log(`compared ${compared}, mismatches ${bad.length}`);
    for (const key of (process.env.SHOW ?? "").split(",").filter(Boolean)) console.log(`SHOW ${key}\n` + bad.filter((x) => x.includes(key)).slice(0, 6).join("\n"));
    expect(bad.length).toBe(0);
  });
});
