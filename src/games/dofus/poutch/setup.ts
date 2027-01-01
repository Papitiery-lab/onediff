import type { Catalog } from "../catalog-lite";
import type { GalleryBuild } from "../gallery";
import type { Build } from "../model";
import mates from "../data/mates.json";
import { usable, type Hero } from "./duel";
import { wornOf } from "./duel-worn";
import { sheetOf } from "./sheet";
import { spellsOf, weaponOf } from "./spells";
import { takenBy } from "./variants";

export type AnyBuild = Build | GalleryBuild;
/** A player of the training: a class and the gear it wears, by its id ("" for none). */
export type Fighter = { cls: string; buildId: string; sex?: "m" | "f" };
/** What a Kolizeum training is made of. `seats`: the visitor first, then the first player across, then a teammate, and so on in turn. `arena`: null for the plain field. `skill`: how well the computer plays, see `think`. `whole`: the visitor plays every fighter of their side, not only the first. */
export type Setup = { seats: Fighter[]; arena: number | null; skill: number; whole?: boolean };

/** Whether the visitor plays this seat, rather than the computer. */
export const plays = (s: Pick<Setup, "whole">, seat: number) => seat === 0 || (!!s.whole && seat % 2 === 0);
/** Whose spells are at hand: who plays now when it is one of the visitor's, else the next of theirs to play, still standing. */
export function atHand(s: Pick<Setup, "whole">, { order, playing, out }: { order: readonly number[]; playing: number; out: readonly number[] }): number {
  const from = Math.max(0, order.indexOf(playing));
  return order.map((_, i) => order[(from + i) % order.length]).find((seat) => plays(s, seat) && !out.includes(seat)) ?? 0;
}

/** What a fighter brings into the fight. `played`: by the visitor, not by the computer. */
export function heroOf({ cls, buildId }: Fighter, builds: ReadonlyMap<string, AnyBuild>, cat: Catalog, played = true): Hero {
  const build = builds.get(buildId) ?? null;
  const weapon = build?.slots.weapon != null ? weaponOf(cat.itemById.get(build.slots.weapon), build.forged) : null;
  const sheet = sheetOf(build && { ...build, cls }, cat);
  const known = takenBy(spellsOf(cat.classBySlug.get(cls)?.i ?? 0), build, cls, sheet, played).filter(usable);
  return { cls, sheet, spells: [...known, ...(weapon && usable(weapon) ? [weapon] : [])], worn: wornOf(build?.slots) };
}

const MATES: Record<string, readonly string[] | undefined> = mates;
/** Of these classes, those that go with a team: what the tournaments play with each of its members, else with one of them, else any. */
export function goodWith(team: readonly string[], classes: string[]): string[] {
  const known = team.flatMap((c) => MATES[c] ?? []);
  const score = (c: string) => known.filter((x) => x === c).length;
  const top = Math.max(0, ...classes.map(score));
  return top ? classes.filter((c) => score(c) === top) : classes;
}

/** An opponent at random: another class than last time, one that goes well with its `team`, with a gear of the closest level, one made for the computer or seen in a video when its class has some. */
export function randomFoe(builds: AnyBuild[], classes: string[], level: number, not: string | string[], roll: () => number, team: readonly string[] = []): Fighter {
  const one = <T,>(l: T[]) => l[Math.min(l.length - 1, Math.floor(roll() * l.length))];
  const cls = one(goodWith(team, classes.filter((c) => !not.includes(c))));
  const fit = builds.filter((b) => !b.cls || b.cls === cls);
  const gap = Math.min(...fit.map((b) => Math.abs(b.level - level)));
  const near = fit.filter((b) => Math.abs(b.level - level) === gap);
  const seen = near.filter((b) => b.cls === cls && (typeof b.source === "object" || b.id.startsWith("r-")));
  return { cls, buildId: one(seen.length ? seen : near)?.id ?? "", sex: roll() < 0.5 ? "m" : "f" };
}

/** The classes already on the side of a seat. */
const beside = (seats: readonly Fighter[], i: number) => seats.slice(0, i).filter((_, k) => k % 2 === i % 2).map((x) => x.cls);

/** The same fight with `size` players a side: who is there stays, the teammates of last time come back, the others are drawn at random, each of another class. */
export function resized(s: Setup, size: number, builds: AnyBuild[], classes: string[], level: number, roll: () => number, mates: Fighter[] = []): Setup {
  const seats = s.seats.slice(0, size * 2);
  while (seats.length < size * 2) seats.push((seats.length % 2 === 0 && mates[seats.length / 2 - 1]) || randomFoe(builds, classes, level, seats.map((x) => x.cls), roll, beside(seats, seats.length)));
  return { ...s, seats };
}
/** Draws again who plays across. */
export function redrawn(s: Setup, builds: AnyBuild[], classes: string[], level: number, roll: () => number): Setup {
  const old = s.seats.filter((_, i) => i % 2).map((x) => x.cls);
  const seats = s.seats.map((x) => x);
  const taken = new Set([...old, ...s.seats.filter((_, i) => i % 2 === 0).map((x) => x.cls)]);
  for (let i = 1; i < seats.length; i += 2) { seats[i] = randomFoe(builds, classes, level, [...taken], roll, beside(seats, i)); taken.add(seats[i].cls); }
  return { ...s, seats };
}
