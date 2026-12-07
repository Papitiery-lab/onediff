import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { migrate, type Db } from "@/core/db";
import { signInWith } from "@/core/account/store";

/** The two API routes, played by two signed-in players from start to end. */
const who: { current: { db: Db; user: { id: string; name: string; username: string | null } } | null } = { current: null };
vi.mock("@/core/account/current", () => ({ currentUser: async () => who.current }));
const list = await import("@/app/api/pokemon/duel/route");
const one = await import("@/app/api/pokemon/duel/[id]/route");

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});
const as = async (n: string) => ({ db, user: { id: await signInWith(db, { provider: "discord", subject: n, label: n, name: n }, null), name: n, username: null } });
const s = (species: string) => ({ species, item: "", ability: "", nature: "", moves: [], points: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } });
const TEAM = ["garchomp", "incineroar", "pelipper", "kingambit"].map(s);
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (body?: unknown) => new Request("http://x/api", body ? { method: "POST", body: JSON.stringify(body) } : undefined);

describe("player battles API", () => {
  it("creates, joins, plays to the end, and shows each player only their side", async () => {
    const ana = await as("ana");
    const bob = await as("bob");
    who.current = null;
    expect((await list.POST(req({ mode: "solo", team: TEAM }))).status).toBe(401);
    who.current = ana;
    const { id } = (await (await list.POST(req({ mode: "solo", team: TEAM, title: "Pluie" }))).json()) as { id: string };
    expect((await one.POST(req({ action: "join", team: TEAM }), ctx(id))).status).toBe(409);
    who.current = bob;
    let lobby = await (await one.GET(new Request(`http://x/api/${id}`), ctx(id))).json();
    expect([lobby.status, lobby.side, lobby.host]).toEqual(["waiting", null, "ana"]);
    expect((await one.POST(req({ action: "join", team: TEAM, title: "Pluie aussi" }), ctx(id))).status).toBe(200);

    const seen = { ana: 0, bob: 0 };
    for (let i = 0; i < 300; i++) {
      let moved = false;
      for (const [name, user] of [["ana", ana], ["bob", bob]] as const) {
        who.current = user;
        lobby = await (await one.GET(new Request(`http://x/api/${id}?from=${seen[name]}`), ctx(id))).json();
        if (lobby.view.ended) continue;
        seen[name] = lobby.view.total;
        if (!lobby.view.request) continue;
        const r = lobby.view.request;
        const choice = r.teamPreview ? "team 123" : r.forceSwitch ? "default" : "default";
        const res = await one.POST(req({ action: "choose", choice }), ctx(id));
        expect(res.status, JSON.stringify(await res.clone().json())).toBe(200);
        moved = true;
      }
      if (!moved) break;
    }
    who.current = ana;
    const end = await (await one.GET(new Request(`http://x/api/${id}`), ctx(id))).json();
    expect(end.status).toBe("ended");
    expect(end.view.ended).toBe(true);
    expect(end.view.snap.sides[0].name).toBe("ana");
    who.current = bob;
    const endB = await (await one.GET(new Request(`http://x/api/${id}`), ctx(id))).json();
    expect(endB.view.snap.sides[0].name).toBe("bob");
    expect(endB.view.snap.winner === "p1").toBe(end.view.snap.winner === "p2");
    // A version the page already has: nothing to send.
    expect((await (await one.GET(new Request(`http://x/api/${id}?v=${endB.v}`), ctx(id))).json()).unchanged).toBe(true);
    const mine = await (await list.GET()).json();
    expect(mine.duels[0]).toMatchObject({ id, status: "ended", foe: "ana" });
  });

  it("a player can give up; a stranger cannot play", async () => {
    const [ana, bob, cy] = [await as("ana"), await as("bob"), await as("cy")];
    who.current = ana;
    const { id } = (await (await list.POST(req({ mode: "double", team: TEAM }))).json()) as { id: string };
    who.current = bob;
    await one.POST(req({ action: "join", team: TEAM }), ctx(id));
    who.current = cy;
    expect((await one.POST(req({ action: "forfeit" }), ctx(id))).status).toBe(403);
    who.current = bob;
    expect((await one.POST(req({ action: "choose", choice: "move 9" }), ctx(id))).status).toBe(422);
    expect((await one.POST(req({ action: "forfeit" }), ctx(id))).status).toBe(200);
    who.current = ana;
    const v = await (await one.GET(new Request(`http://x/api/${id}`), ctx(id))).json();
    expect([v.status, v.view.snap.winner]).toEqual(["ended", "p1"]);
    expect(v.view.lines).toContain("|forfeit|p2");
  });
});
