import { speciesLoose, toId } from "../dex";
import type { Battle, Mode } from "../components/my-data";
import { reviewBattle, type Review } from "./review";

/**
 * A battle played elsewhere (Pokémon Showdown replay or the log of a game) turned into a battle of the player's log
 * with its review. The log is Showdown's battle protocol, the same the team battle page reads, so one pasted text
 * gives the same advice as a battle played here. The review reads the player as "p1": when the player was "p2", the
 * sides are swapped first.
 */
export type ParsedLog = {
  players: [string, string];
  /** Winner's name ("" for a draw or an unfinished battle). */
  winner: string;
  doubles: boolean;
  lines: string[];
};

/** "https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2345" → the id; null for anything else. */
export function replayId(input: string): string | null {
  const m = /^https?:\/\/replay\.pokemonshowdown\.com\/([a-z0-9-]+?)(?:\.(?:json|log))?(?:[?#].*)?$/i.exec(input.trim());
  return m ? m[1] : null;
}

/** Reads the log of a replay (the page's "log" text or the .log file). Null when it does not look like a battle. */
export function parseLog(text: string): ParsedLog | null {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.startsWith("|"));
  const names: [string, string] = ["", ""];
  let winner = "";
  let doubles = false;
  let turns = 0;
  for (const line of lines) {
    const [, cmd, ...a] = line.split("|");
    if (cmd === "player" && (a[0] === "p1" || a[0] === "p2") && a[1]) names[a[0] === "p1" ? 0 : 1] = a[1];
    else if (cmd === "gametype") doubles = /double|multi/i.test(a[0] ?? "");
    else if (cmd === "win") winner = a[0] ?? "";
    else if (cmd === "turn") turns++;
  }
  if (!names[0] || !names[1] || turns === 0) return null;
  return { players: names, winner, doubles, lines };
}

/** The same log from the other player's side: "p1a: X" becomes "p2a: X" and the other way round. */
export function swapSides(lines: string[]): string[] {
  return lines.map((l) => l.replace(/\bp([12])(?=[ab]?[:|])/g, (_, n: string) => (n === "1" ? "p2" : "p1")));
}

const detailsSpecies = (details: string) => speciesLoose(details.split(",")[0].trim())?.id ?? null;
const identSpecies = (ident: string) => speciesLoose(ident.replace(/^p\d[a-z]?:\s*/, "").trim())?.id ?? null;

/** The battle for the player's log, read from `me` (0 = first player of the log, 1 = second). */
export function battleFromLog(log: ParsedLog, me: 0 | 1, id: string, at: string): { battle: Battle; review: Review } {
  const lines = me === 1 ? swapSides(log.lines) : log.lines;
  const mode: Mode = log.doubles ? "double" : "solo";
  const mons: [string[], string[]] = [[], []];
  const brought: [Set<string>, Set<string>] = [new Set(), new Set()];
  const moves = new Map<string, Set<string>>();
  for (const line of lines) {
    const [, cmd, ...a] = line.split("|");
    if (cmd === "poke" && (a[0] === "p1" || a[0] === "p2")) {
      const sp = detailsSpecies(a[1] ?? "");
      if (sp && !mons[a[0] === "p1" ? 0 : 1].includes(sp)) mons[a[0] === "p1" ? 0 : 1].push(sp);
    } else if ((cmd === "switch" || cmd === "drag") && (a[0]?.startsWith("p1") || a[0]?.startsWith("p2"))) {
      const s = a[0].startsWith("p1") ? 0 : 1;
      const sp = detailsSpecies(a[1] ?? "");
      if (!sp) continue;
      brought[s].add(sp);
    } else if (cmd === "move" && a[0]?.startsWith("p1")) {
      const sp = identSpecies(a[0]);
      if (sp) moves.set(sp, (moves.get(sp) ?? new Set()).add(toId(a[1] ?? "")));
    }
  }
  // The leads are the first Pokémon sent at the start (before turn 1): later switches do not count.
  const firstTurn = lines.findIndex((l) => l.startsWith("|turn|"));
  const early = firstTurn < 0 ? lines : lines.slice(0, firstTurn);
  const lead: [string[], string[]] = [[], []];
  for (const line of early) {
    const [, cmd, ...a] = line.split("|");
    if (cmd !== "switch") continue;
    const s = a[0]?.startsWith("p1") ? 0 : a[0]?.startsWith("p2") ? 1 : null;
    const sp = detailsSpecies(a[1] ?? "");
    if (s !== null && sp && !lead[s].includes(sp)) lead[s].push(sp);
  }
  const mySets = [...moves.entries()].map(([species, m]) => ({ species, moves: [...m] }));
  const review = reviewBattle(lines, { brought: brought[0].size, hadMegaStone: false, mySets });
  const myName = log.players[me];
  const win = !!log.winner && log.winner === myName;
  const battle: Battle = {
    id,
    at,
    mode,
    win,
    teamId: "",
    picks: [...brought[0]],
    lead: lead[0],
    opp: mons[1].length ? mons[1] : [...brought[1]],
    oppLead: lead[1],
    oppName: log.players[me === 0 ? 1 : 0],
    timeline: [],
    lesson: "",
    imported: true,
    review,
  };
  return { battle, review };
}

export type RecurringTip = { kind: string; count: number; mon?: string; foe?: string };

/** The advice that comes back in several battles (same kind and same Pokémon), most frequent first. */
export function recurringTips(battles: Pick<Battle, "review">[], min = 2): RecurringTip[] {
  const seen = new Map<string, RecurringTip>();
  for (const b of battles) {
    const once = new Set<string>();
    for (const tip of b.review?.tips ?? []) {
      const key = `${tip.kind}:${tip.mon ?? ""}:${tip.foe ?? ""}`;
      if (once.has(key)) continue;
      once.add(key);
      const cur = seen.get(key) ?? { kind: tip.kind, count: 0, mon: tip.mon, foe: tip.foe };
      cur.count++;
      seen.set(key, cur);
    }
  }
  return [...seen.values()].filter((x) => x.count >= min).sort((a, b) => b.count - a.count).slice(0, 4);
}
