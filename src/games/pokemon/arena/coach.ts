import { effectiveness, MOVES, speciesById, speciesByName, toId } from "../dex";

/**
 * Concrete advice read from a battle log (the player is p1): which attack went into a resistance or an immunity and
 * what to use instead, which switch to anticipate, which Pokémon was caught by a type weakness, and how the opposing
 * plan (Trick Room, Tailwind, Fake Out, weather, redirection) works and what to do against it.
 * Names are kept as ids (species, move): the page writes the sentences in the visitor's language.
 */
export type TipKind = "resisted" | "immune" | "anticipate" | "weak" | "foeTrickRoom" | "foeTailwind" | "foeFakeOut" | "foeWeather" | "foeRedirect" | "foeIntimidate";
export type CoachTip = { kind: TipKind; turn: number; mon?: string; move?: string; foe?: string; better?: string };
export type CoachSet = { species: string; moves: string[] };

const nick = (ident = "") => ident.replace(/^p\d[a-z]?:\s*/, "").trim();
const sideOf = (ident = "") => (ident.startsWith("p1") ? "p1" : ident.startsWith("p2") ? "p2" : "");
const idOf = (ident: string) => speciesByName(nick(ident))?.id ?? toId(nick(ident));

/** The attack of the player's set that hits the foe hardest by type (null when nothing beats what was used). */
function betterMove(attacker: string, used: string, foeTypes: string[], sets: CoachSet[]): string | undefined {
  const base = speciesById(attacker)?.base;
  const set = sets.find((s) => s.species === attacker || (!!base && speciesById(s.species)?.base === base));
  if (!set) return undefined;
  const usedEff = effectiveness(MOVES[used]?.type ?? "Normal", foeTypes);
  let best: { id: string; eff: number } | undefined;
  for (const id of set.moves) {
    const mv = MOVES[id];
    if (!mv || mv.cat === "Status" || id === used) continue;
    const eff = effectiveness(mv.type, foeTypes);
    if (eff > usedEff && eff >= 1 && (!best || eff > best.eff)) best = { id, eff };
  }
  return best?.id;
}

export function coachBattle(lines: string[], sets: CoachSet[] = []): CoachTip[] {
  const tips: CoachTip[] = [];
  const done = new Set<string>();
  let turn = 0;
  /** Foes that came in during this turn (a switch happens before the attacks). */
  let switchedIn = new Set<string>();
  let last: { side: string; mon: string; move: string; target: string } | null = null;
  const once = (k: string) => (done.has(k) ? false : (done.add(k), true));
  for (const line of lines) {
    const [, cmd, ...a] = line.split("|");
    if (cmd === "turn") {
      turn = Number(a[0]) || turn;
      switchedIn = new Set();
      last = null;
    } else if ((cmd === "switch" || cmd === "drag") && sideOf(a[0]) === "p2" && turn > 0) {
      switchedIn.add(idOf(a[0]));
    } else if (cmd === "move") {
      last = { side: sideOf(a[0]), mon: idOf(a[0]), move: toId(a[1] ?? ""), target: a[2] ?? "" };
      if (last.side === "p2") {
        const m = last.move;
        if (m === "trickroom" && once("tr")) tips.push({ kind: "foeTrickRoom", turn, foe: last.mon });
        else if (m === "tailwind" && once("tw")) tips.push({ kind: "foeTailwind", turn, foe: last.mon });
        else if (m === "fakeout" && once("fo")) tips.push({ kind: "foeFakeOut", turn, foe: last.mon });
        else if ((m === "followme" || m === "ragepowder") && once("rd")) tips.push({ kind: "foeRedirect", turn, foe: last.mon, move: m });
      }
    } else if (cmd === "-weather" && a[0] && a[0] !== "none" && !(a[1] ?? "").includes("[upkeep]") && once(`w${a[0]}`)) {
      tips.push({ kind: "foeWeather", turn, move: toId(a[0]) });
    } else if (cmd === "-ability" && sideOf(a[0]) === "p2" && a[1] === "Intimidate" && once("in")) {
      tips.push({ kind: "foeIntimidate", turn, foe: idOf(a[0]) });
    } else if ((cmd === "-resisted" || cmd === "-immune") && last?.side === "p1" && sideOf(a[0]) === "p2") {
      const foe = idOf(a[0]);
      const types = speciesById(foe)?.types ?? [];
      const better = betterMove(last.mon, last.move, types, sets);
      const kind: TipKind = switchedIn.has(foe) ? "anticipate" : cmd === "-immune" ? "immune" : "resisted";
      // One piece of advice per attacker and foe, so a repeated mistake is said once.
      if (once(`${kind}:${last.mon}:${foe}`)) tips.push({ kind, turn, mon: last.mon, move: last.move, foe, better });
    } else if (cmd === "-supereffective" && last?.side === "p2" && sideOf(a[0]) === "p1") {
      if (once(`weak:${idOf(a[0])}:${last.mon}`)) tips.push({ kind: "weak", turn, mon: idOf(a[0]), move: last.move, foe: last.mon });
    }
  }
  const rank = (k: TipKind) => ({ immune: 0, anticipate: 1, resisted: 2, weak: 3 }[k as "immune"] ?? 4);
  return tips.sort((x, y) => rank(x.kind) - rank(y.kind) || x.turn - y.turn).slice(0, 6);
}
