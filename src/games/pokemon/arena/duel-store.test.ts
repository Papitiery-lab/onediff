import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";
import { addChoice, cancelDuel, createDuel, duelData, getDuel, joinDuel, myDuels, newDuelId, sideOf } from "./duel-store";
import { rebuild } from "./duel";
import { newSeed } from "./engine";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});
const user = (n: string) => signInWith(db, { provider: "discord", subject: n, label: n, name: n }, null);
const s = (species: string) => ({ species, item: "", ability: "", nature: "", moves: [], points: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
const TEAM = ["garchomp", "incineroar", "pelipper", "kingambit"].map(s);

describe("battles between players: storage", () => {
  it("creates a challenge, lets one friend join, and keeps choices in order", async () => {
    const [a, b, c] = [await user("a"), await user("b"), await user("c")];
    const id = newDuelId();
    await createDuel(db, { id, userId: a, name: "Ana", mode: "solo", seed: newSeed(), team: TEAM, title: "Pluie" });
    expect(await joinDuel(db, id, { userId: a, name: "Ana", team: TEAM, title: "" })).toBe(false);
    expect(await joinDuel(db, id, { userId: b, name: "Ana", team: TEAM, title: "" })).toBe(true);
    expect(await joinDuel(db, id, { userId: c, name: "Cy", team: TEAM, title: "" })).toBe(false);
    const d = (await getDuel(db, id))!;
    expect([d.status, sideOf(d, a), sideOf(d, b), sideOf(d, c)]).toEqual(["active", "p1", "p2", null]);
    expect(duelData(d).p2!.name).toBe("Ana (2)");
    expect(await addChoice(db, id, d.version, { side: "p1", choice: "team 123" }, { ended: false, winner: "" })).toBe(true);
    // Same version again: someone played meanwhile.
    expect(await addChoice(db, id, d.version, { side: "p2", choice: "team 123" }, { ended: false, winner: "" })).toBe(false);
    const d2 = (await getDuel(db, id))!;
    expect(d2.choices).toEqual([{ side: "p1", choice: "team 123" }]);
    expect(rebuild(duelData(d2)).turn).toBe(0);
    expect(await addChoice(db, id, d2.version, { side: "p2", choice: "forfeit" }, { ended: true, winner: "p1" })).toBe(true);
    const d3 = (await getDuel(db, id))!;
    expect([d3.status, d3.winner]).toEqual(["ended", "p1"]);
    expect((await myDuels(db, b)).map((x) => x.id)).toEqual([id]);
  });

  it("lets the host take back a challenge nobody took", async () => {
    const a = await user("a");
    const id = newDuelId();
    await createDuel(db, { id, userId: a, name: "Ana", mode: "double", seed: newSeed(), team: TEAM, title: "" });
    expect(await cancelDuel(db, id, a)).toBe(true);
    expect(await getDuel(db, id)).toBeNull();
  });
});
