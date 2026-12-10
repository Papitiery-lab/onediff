import { Battle, Dex, PRNG, toID, type PokemonSet } from "@pkmn/sim";
import * as champions from "@pkmn/mods/champions";
import { chooseFor } from "./ai";
import { ARENA_VERSION, type ArenaRequest, type ArenaSet, type ArenaStart, type FromEngine, type MonView, type SideView, type Snapshot } from "./types";

/**
 * A team battle against the site, run by Pokémon Showdown's simulator (@pkmn/sim, MIT) with its Pokémon Champions mod
 * (@pkmn/mods): the real damage, abilities, items and turn order of the game's current rules (Regulation M-D).
 * The player is p1 and answers each request from the screen; p2 is the scripted opponent of ai.ts.
 */
export const FORMAT = { double: "gen9championsvgc2026regmd", solo: "gen9championsbssregmd" } as const;

let loaded = false;
export function championsDex() {
  if (!loaded) {
    // The mod's tables have the shape the simulator reads; its types come from a different build of them.
    const mod = champions as unknown as Parameters<typeof Dex.mod>[1] & { Formats: Parameters<typeof Dex.formats.extend>[0] };
    Dex.mod("champions", mod);
    Dex.formats.extend(mod.Formats);
    loaded = true;
  }
  return Dex.mod("champions");
}

const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;

/** Our team (ids, stat points) as the simulator's sets. A Méga form starts as its base form holding its stone. */
export function toSets(sets: ArenaSet[]): PokemonSet[] {
  const dex = championsDex();
  return sets.flatMap((s) => {
    let species = dex.species.get(s.species);
    if (!species.exists) return [];
    let item = s.item ? dex.items.get(s.item).name : "";
    if (species.isMega || species.forme.startsWith("Mega")) {
      const stone = species.requiredItem ?? species.requiredItems?.[0] ?? "";
      // Floette-Mega comes from Floette-Eternal (its `battleOnly` form), not from the plain Floette that cannot Mega Evolve.
      const from = Array.isArray(species.battleOnly) ? species.battleOnly[0] : species.battleOnly;
      species = dex.species.get(from || species.baseSpecies);
      if (stone && !dex.items.get(item).megaStone) item = stone;
    }
    const ability = species.abilities && Object.values(species.abilities).find((a) => toID(a) === toID(s.ability)) ? s.ability : species.abilities[0];
    let moves = s.moves.map((m) => dex.moves.get(m)).filter((m) => m.exists).map((m) => m.name);
    if (!moves.length) moves = fallbackMoves(species.id);
    const evs = Object.fromEntries(STAT_KEYS.map((k) => [k, s.points[k] ?? 0])) as PokemonSet["evs"];
    return [{
      name: species.name,
      species: species.name,
      item,
      ability,
      moves: moves.slice(0, 4),
      nature: s.nature || "Serious",
      gender: "",
      evs,
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      level: 50,
    }];
  });
}

/** Four strong attacks of different types when a set has none (a reference team saved with its Pokémon only). */
function fallbackMoves(id: string): string[] {
  const dex = championsDex();
  const sp = dex.species.get(id);
  const physical = sp.baseStats.atk >= sp.baseStats.spa;
  const pool = [...dex.species.getMovePool(sp.id)].map((m) => dex.moves.get(m)).filter((m) => m.exists && m.category !== "Status" && m.basePower > 0);
  const score = (m: (typeof pool)[number]) => m.basePower * (sp.types.includes(m.type) ? 1.5 : 1) * ((m.category === "Physical") === physical ? 1 : 0.6) * (m.accuracy === true ? 1 : m.accuracy / 100) * (m.flags.charge || m.flags.recharge ? 0.3 : 1);
  const picked: string[] = [];
  const types = new Set<string>();
  for (const m of pool.sort((a, b) => score(b) - score(a))) {
    if (types.has(m.type)) continue;
    types.add(m.type);
    picked.push(m.name);
    if (picked.length === 3) break;
  }
  if (dex.species.getMovePool(sp.id).has(toID("protect"))) picked.push("Protect");
  return picked.slice(0, 4);
}

/** Our species id for a battle name; Floette-Eternal (the Pokémon Mega Floette comes from) is our plain "floette". */
const speciesId = (name: string) => toID(name.replace(/-Eternal$/, ""));

/** A side gives up: a "|forfeit|p1" line (read by log.ts), then the other side wins. */
export function forfeit(battle: Battle, side: "p1" | "p2") {
  battle.add("forfeit", side);
  battle.lose(side);
}

/** A new random seed: a battle replayed from the same seed and choices gives the same result. */
export const newSeed = () => PRNG.generateSeed();

function view(battle: Battle, n: 0 | 1, brought: boolean, own: boolean): SideView {
  const side = battle.sides[n];
  const mons: MonView[] = side.pokemon.map((p, i) => ({
    species: speciesId(p.species.name),
    name: p.name,
    slot: i + 1,
    hp: own ? p.hp : p.hp && Math.max(1, Math.floor((100 * p.hp) / p.maxhp)),
    maxhp: own ? p.maxhp : 100,
    status: p.status,
    fainted: p.fainted || p.hp <= 0,
    active: p.isActive ? p.position : -1,
    boosts: Object.fromEntries(Object.entries(p.boosts).filter(([, v]) => v)),
    // The opponent's items stay hidden, as in the game (the log tells when one is used).
    item: own ? p.item : "",
    ability: battle.dex.abilities.get(p.ability).name,
    moves: p.moveSlots.map((m) => m.id),
    brought,
    seen: own || p.isActive || p.fainted || !!p.previouslySwitchedIn,
    types: p.getTypes(),
  }));
  const conditions = Object.keys(side.sideConditions);
  return { name: side.name, mons, conditions };
}

/** The battle as player `me` sees it: their side first (exact HP, items), the other side second. */
export function snapshot(battle: Battle, started: boolean, me: 0 | 1 = 0): Snapshot {
  const foe = me === 0 ? 1 : 0;
  const winner = battle.winner === battle.sides[me].name ? "p1" : battle.winner === battle.sides[foe].name ? "p2" : "";
  return {
    doubles: battle.gameType === "doubles",
    turn: battle.turn,
    weather: battle.field.weather,
    terrain: battle.field.terrain,
    pseudo: Object.keys(battle.field.pseudoWeather),
    sides: [view(battle, me, started, true), view(battle, foe, started, false)],
    ended: battle.ended,
    winner,
  };
}

/** Lines of the battle as the player sees them: their own exact HP, the opponent's in percent. */
export function playerLines(data: string | string[], me: "p1" | "p2" = "p1"): string[] {
  const lines = Array.isArray(data) ? data : data.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith("|split|")) {
      const side = l.slice(7);
      out.push(side === me ? lines[i + 1] : lines[i + 2]);
      i += 2;
    } else out.push(l);
  }
  return out.filter((l) => l !== undefined);
}

/** One battle: start it, then feed it the player's choices. Every change goes to `emit`. */
export class Arena {
  private battle: Battle | null = null;
  private pending: string[] = [];
  private error = "";
  private started = false;

  constructor(private emit: (msg: FromEngine) => void, private rand: () => number = Math.random) {}

  start(opts: ArenaStart) {
    championsDex();
    this.battle = new Battle({
      formatid: toID(FORMAT[opts.mode]),
      send: (type, data) => this.receive(type, data),
    });
    this.battle.setPlayer("p1", { name: opts.p1.name, team: toSets(opts.p1.sets) });
    this.battle.setPlayer("p2", { name: opts.p2.name, team: toSets(opts.p2.sets) });
    this.step();
  }

  /** The player gives up: the opponent wins at once. */
  forfeit() {
    if (!this.battle || this.battle.ended) return;
    forfeit(this.battle, "p1");
    this.step();
  }

  choose(choice: string) {
    if (!this.battle || this.battle.ended) return;
    this.error = "";
    if (!this.battle.choose("p1", choice) && !this.error) this.error = "invalid";
    this.step();
  }

  private receive(type: string, data: string | string[]) {
    if (type === "update") {
      for (const l of playerLines(data)) {
        if (l === "|start") this.started = true;
        this.pending.push(l);
      }
    } else if (type === "sideupdate") {
      const text = Array.isArray(data) ? data.join("\n") : data;
      const [side, ...rest] = text.split("\n");
      if (side !== "p1") return;
      for (const l of rest) if (l.startsWith("|error|")) this.error = l.slice(7);
    }
  }

  /** Lets the opponent answer whatever it is asked, then sends the player what changed. */
  private step() {
    const battle = this.battle!;
    for (let guard = 0; guard < 20 && !battle.ended; guard++) {
      const side = battle.sides[1];
      if (!side.activeRequest || side.activeRequest.wait || side.isChoiceDone()) break;
      const choice = chooseFor(battle, side, this.rand);
      if (!battle.choose("p2", choice)) {
        // Rules the script does not know (a move that just got disabled): let the simulator pick a legal default.
        battle.choose("p2", "default");
      }
    }
    battle.sendUpdates();
    const p1 = battle.sides[0];
    const open = !battle.ended && p1.activeRequest && !p1.activeRequest.wait && !p1.isChoiceDone();
    // A plain copy: the request holds no references to the battle once serialised.
    const request = open ? (JSON.parse(JSON.stringify(p1.activeRequest)) as ArenaRequest) : null;
    this.emit({ t: "update", v: ARENA_VERSION, lines: this.pending.splice(0), snap: snapshot(battle, this.started), request, error: this.error || undefined });
  }
}
