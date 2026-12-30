import { expect, it } from "vitest";
import type { Note } from "../poutch/duel";
import { floatsOf } from "./floats";

const note = (n: number, x: number, y: number): Note => ({ id: 0, at: { x, y }, kind: "heal", n, spell: 1, by: "spell" });
const say = { note: (n: Note) => `+${n.n}`, buff: (b: { stat: string; value: number }) => `${b.stat} ${b.value}`, where: () => ({ x: 3, y: 3 }) };
it("piles up the lines of neighbours, and says the same thing once", () => {
  expect(floatsOf([note(1, 3, 3), note(1, 3, 3), note(2, 4, 2), note(3, 9, 9)], [], say).map((f) => [f.text, f.row])).toEqual([["+1", 0], ["+2", 1], ["+3", 0]]);
});
it("writes the bonuses of a cast, not what is told already", () => {
  const held = (stat: "int" | "ap" | "hook", wait = 0) => ({ who: 0, stat, value: 150, turns: 3, wait, spell: 1 });
  expect(floatsOf([note(9, 3, 3)], [held("int"), held("ap"), held("hook"), held("int", 1)], say).map((f) => f.text)).toEqual(["+9", "int 150"]);
});
it("keeps two lines at most, those with a number before the names of states", () => {
  const state = { ...note(7, 3, 3), kind: "state" } as Note;
  expect(floatsOf([state, note(1, 3, 3), note(2, 3, 3)], [], say).map((f) => f.text)).toEqual(["+1", "+2"]);
  expect(floatsOf([state, note(1, 3, 3)], [], say).map((f) => f.text)).toEqual(["+1", "+7"]);
});
