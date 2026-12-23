import { matchScore } from "./fuzzy";

type Hit = { label: string; game?: string; group?: string };

/**
 * Orders the answers of the one-field search that mixes every game (audit 23/12: "ahri" put an AoE IV building before the
 * League champion). Exact name first, then start of the name, then start of a word, then the rest; at equal rank the game of
 * the page the visitor is on comes first, then the games in turn (`lists` are already ordered inside each game).
 * An exact name of something of a game (a champion, a unit) comes before players who took that name, whatever the page
 * (23/12: "ahri" typed on an AoE IV page showed two AoE IV players before the champion).
 */
/** The group the one-field search gives to every player, whatever the game. */
export const PLAYER = "Joueur";

export function rankMixed<T extends Hit>(q: string, lists: T[][], currentGame?: string, limit = 12): T[] {
  const turn: { hit: T; n: number; i: number }[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  let order = 0;
  for (let n = 0; n < longest; n++) lists.forEach((l, i) => l[n] && turn.push({ hit: l[n], n, i: order++ }));
  const tier = (h: T) => Math.min(Math.floor(matchScore(q, [h.label]) ?? 9), 4);
  return turn
    .map((x) => ({ ...x, tier: tier(x.hit), here: currentGame && x.hit.game === currentGame ? 0 : 1 }))
    .map((x) => ({ ...x, who: x.tier === 0 && x.hit.group === PLAYER ? 1 : 0 }))
    .sort((a, b) => a.tier - b.tier || a.who - b.who || a.here - b.here || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.hit);
}
