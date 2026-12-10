import { MOVES, speciesById } from "../dex";
import type { SetData } from "../showdown";
import { archetypeOf, keyMon, type Archetype } from "../arena/teams";

/** What a Pokémon does for its team, read from its attacks and ability. Texts: "PokemonTeams.role.<role>". */
export type Role = "fakeout" | "redirect" | "tailwind" | "trickroom" | "speedDrop" | "weather" | "intimidate" | "pivot" | "heal" | "disrupt" | "wall" | "attacker";

const SPEED_DROP = ["icywind", "electroweb", "bulldoze", "snarl"];
const DISRUPT = ["encore", "taunt", "willowisp", "spore", "thunderwave", "perishsong", "imprison", "haze"];
const HEAL = ["lifedew", "pollenpuff", "recover", "roost", "wish", "junglehealing"];
const WEATHER = ["Drizzle", "Drought", "Sand Stream", "Snow Warning"];

export function rolesOf(s: SetData): Role[] {
  const m = new Set(s.moves);
  const out: Role[] = [];
  if (m.has("fakeout")) out.push("fakeout");
  if (m.has("followme") || m.has("ragepowder")) out.push("redirect");
  if (m.has("tailwind")) out.push("tailwind");
  if (m.has("trickroom")) out.push("trickroom");
  if (SPEED_DROP.some((x) => m.has(x))) out.push("speedDrop");
  const sp = speciesById(s.species);
  if (WEATHER.includes(s.ability) || (sp?.abilities.length === 1 && WEATHER.includes(sp.abilities[0]))) out.push("weather");
  if (s.ability === "Intimidate") out.push("intimidate");
  if (m.has("partingshot") || m.has("uturn") || m.has("voltswitch") || m.has("flipturn")) out.push("pivot");
  if (HEAL.some((x) => m.has(x))) out.push("heal");
  if (DISRUPT.some((x) => m.has(x))) out.push("disrupt");
  const damaging = s.moves.filter((id) => MOVES[id] && MOVES[id].cat !== "Status").length;
  if (!out.length) out.push(damaging >= 3 ? "attacker" : "wall");
  return out;
}

export type Guide = {
  arch: Archetype;
  key: string;
  roles: { species: string; roles: Role[] }[];
  /** The Pokémon to bring in a double battle (4): the ones that do the team's plan first. */
  lead: string[];
};

const PRIORITY: Role[] = ["weather", "trickroom", "tailwind", "fakeout", "redirect", "intimidate", "speedDrop", "disrupt", "pivot", "heal", "attacker", "wall"];

export function teamGuide(sets: SetData[]): Guide {
  const roles = sets.map((s) => ({ species: s.species, roles: rolesOf(s) }));
  const rank = (r: { roles: Role[] }) => Math.min(...r.roles.map((x) => PRIORITY.indexOf(x)));
  const lead = [...roles].sort((a, b) => rank(a) - rank(b)).slice(0, 4).map((r) => r.species);
  return { arch: archetypeOf(sets), key: keyMon(sets), roles, lead };
}
