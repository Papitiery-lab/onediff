/* The states shown over someone's head. */
import { stateArt } from "../ankama-art";
import { stateIcon, stateName } from "../poutch/script";
import type { Duel, Unit } from "../poutch/duel";
import { heldIcon } from "../poutch/vials";
import { STATE_KINDS, type State } from "../spell-damage";
import { BONUS_ICON } from "./spell-bar";

export type Badge = { /** Our own drawing, when there is no picture of the game. */ k: string; img: string | null; /** Turns left, when the game counts them. */ turns: number | null; /** The name of a state of the game. */ name: [string, string] | null };
/** The icon of what a spell does to someone without naming a state of the game. */
const OF_KIND: Partial<Record<State, string>> = { free: "Intaclable", grounded: "Immobilization", rooted: "Rooted", fixed: "Unshift", steady: "Unshakeable", peaceful: "Pacifist", unhealable: "Insoignable" };
const left = (turns: number, wait: number) => (wait === 0 && turns > 0 && turns <= 60 ? turns : null);

/** The states someone is in, as the game shows them: each icon once, with the longest time left. */
export function badgesOf(d: Duel, u: Unit): Badge[] {
  const out = new Map<string, Badge>();
  const add = (b: Badge) => { const key = b.img ?? b.k; const old = out.get(key); if (!old || (b.turns ?? 99) > (old.turns ?? 99)) out.set(key, b); };
  const mine = d.active.filter((a) => a.who === u.id && a.wait === 0);
  for (const k of heldIcon(d, u)) add({ k, img: null, turns: null, name: null });
  const told = new Set<string>();
  for (const a of mine) {
    const s = a.stat === "mark" && a.mark !== undefined && !mine.some((x) => x.stat === "unmark" && x.mark === a.mark) ? stateIcon(a.mark) : null;
    const img = s && stateArt(s.icon);
    if (!s || !img) continue;
    for (const x of mine) if (x.mark === a.mark) told.add(x.stat);
    add({ k: "surv", img, turns: s.timed ? left(a.turns, a.wait) : null, name: stateName(a.mark!) });
  }
  for (const k of STATE_KINDS) {
    if (!u.is[k] || told.has(k)) continue;
    const from = mine.filter((a) => a.stat === k && a.value > 0);
    add({ k: BONUS_ICON[k] ?? k, img: OF_KIND[k] ? stateArt(OF_KIND[k]) : null, turns: from.length ? left(Math.max(...from.map((a) => (a.turns < 0 ? 99 : a.turns))), 0) : null, name: null });
  }
  return [...out.values()];
}
