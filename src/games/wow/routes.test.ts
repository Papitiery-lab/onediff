import { describe, expect, it } from "vitest";
import { isKeystoneUrl, routeKey, toRoutes } from "./routes";

describe("routes", () => {
  it("matches dungeon names across sources", () => {
    expect(routeKey("Ara-Kara, City of Echoes")).toBe(routeKey("ara-kara city of echoes"));
    expect(routeKey("Tazavesh: So'leah's Gambit")).toBe("tazaveshsoleahsgambit");
  });
  it("only accepts Keystone.guru route addresses", () => {
    expect(isKeystoneUrl("https://keystone.guru/route/ara-kara/01ta7yg/x/embed")).toBe(true);
    expect(isKeystoneUrl("https://evil.example/route/x/embed")).toBe(false);
    expect(isKeystoneUrl("https://keystone.guru.evil.example/route/x")).toBe(false);
    expect(isKeystoneUrl("javascript:alert(1)")).toBe(false);
  });
  it("reads a popular-routes answer and drops unsafe rows", () => {
    const r = toRoutes({
      data: [
        { publicKey: "AbC1234", title: "Fast +12", pullCount: 16, enemyForces: 102, enemyForcesRequired: 100, author: { name: "Someone" }, links: { embed: "https://keystone.guru/route/d/AbC1234/fast/embed", view: "https://keystone.guru/route/d/AbC1234/fast" } },
        { publicKey: "Bad", links: { embed: "https://evil.example/x" } },
        { title: "no key", links: { embed: "https://keystone.guru/route/a/b/c/embed" } },
      ],
    });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ key: "AbC1234", title: "Fast +12", author: "Someone", pulls: 16, forces: 102 });
  });
  it("copes with garbage", () => expect(toRoutes(null)).toEqual([]));
});
