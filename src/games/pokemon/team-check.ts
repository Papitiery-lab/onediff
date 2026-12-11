import { speciesById, statValue, natureMod, type Species } from "./dex";
import { MAX_PER_STAT, MAX_POINTS, spentPoints, type SetData } from "./showdown";

/**
 * What a team must respect in Champions (six distinct Pokémon, one item each, attacks the Pokémon can learn, its
 * own abilities, 66 stat points with 32 at most per stat) and how its Pokémon rank in speed against the most played.
 */
export type Issue = { kind: "size" | "species" | "item" | "noMoves" | "move" | "ability" | "points" | "stat" | "unspent"; severity: "error" | "warn"; mon?: string; move?: string; n?: number };

/** `learn` holds the attacks each Pokémon can learn when they are known; a missing entry is not checked. */
export function checkTeam(team: SetData[], learn: Record<string, string[] | undefined> = {}): Issue[] {
  const out: Issue[] = [];
  if (team.length < 6) out.push({ kind: "size", severity: "warn", n: team.length });
  const nums = new Map<number, string>();
  const items = new Map<string, string>();
  for (const s of team) {
    const sp = speciesById(s.species);
    if (!sp) continue;
    const dup = nums.get(sp.num);
    if (dup) out.push({ kind: "species", severity: "error", mon: s.species });
    else nums.set(sp.num, s.species);
    if (s.item) {
      if (items.has(s.item)) out.push({ kind: "item", severity: "error", mon: s.species });
      else items.set(s.item, s.species);
    }
    if (s.moves.length === 0) out.push({ kind: "noMoves", severity: "warn", mon: s.species });
    const known = learn[s.species];
    if (known?.length) for (const m of s.moves) if (!known.includes(m)) out.push({ kind: "move", severity: "error", mon: s.species, move: m });
    if (s.ability && !sp.abilities.includes(s.ability)) out.push({ kind: "ability", severity: "error", mon: s.species });
    if (spentPoints(s.points) > MAX_POINTS) out.push({ kind: "points", severity: "error", mon: s.species, n: spentPoints(s.points) });
    if (Object.values(s.points).some((v) => v > MAX_PER_STAT)) out.push({ kind: "stat", severity: "error", mon: s.species });
    const left = MAX_POINTS - spentPoints(s.points);
    if (left > 0 && spentPoints(s.points) > 0) out.push({ kind: "unspent", severity: "warn", mon: s.species, n: left });
  }
  return out.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "error" ? -1 : 1));
}

export type SpeedBoard = { speed: number; faster: Species[]; grey: Species[]; slower: Species[] };

/**
 * Where a set stands against the most played Pokémon at level 50. "Faster": it outruns them even at their best
 * (32 points and a Speed nature). "Grey": it beats them only when they do not run a Speed nature. "Slower": it is
 * outrun by them with 32 points and a neutral nature (a tie counts as slower).
 */
export function speedBoard(set: SetData, popular: { id: string }[]): SpeedBoard | null {
  const me = speciesById(set.species);
  if (!me) return null;
  const speed = statValue("spe", me.stats[5], set.points.spe, natureMod(set.nature, "spe"));
  const board: SpeedBoard = { speed, faster: [], grey: [], slower: [] };
  for (const { id } of popular) {
    const sp = speciesById(id);
    if (!sp || sp.id === me.id) continue;
    const neutral = statValue("spe", sp.stats[5], MAX_PER_STAT, 0);
    const plus = statValue("spe", sp.stats[5], MAX_PER_STAT, 1);
    (speed > plus ? board.faster : speed > neutral ? board.grey : board.slower).push(sp);
  }
  return board;
}

/** The team as a URL-safe text (the Showdown export, base64url): small enough for a link, readable by any builder. */
export const encodeTeam = (exported: string) => btoa(String.fromCharCode(...new TextEncoder().encode(exported))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export function decodeTeam(code: string): string | null {
  try {
    const b = code.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}
