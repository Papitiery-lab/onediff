import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import { timerSteps } from "@/games/aoe4/aoe4guides/build-timer";
import { parseRichText } from "@/games/aoe4/aoe4guides/rich-text";
import { deleteUserBuild, getUserBuild, MAX_BUILDS, myBuildsFor, myDraft, myUserBuilds, publicDraft, sanitizeDraft, saveUserBuild } from "./user-builds";

const draft = {
  title: "  Chevaliers  rapides ", civ: "FRE", strategy: "Rush", description: "Pression en âge II.", video: "https://evil.example/x",
  steps: [
    { age: 1, time: "0:00", villagers: "6", food: "6", wood: "", gold: "abc", stone: "", text: "6 aux moutons <img src=x onerror=alert(1)>" },
    { age: 2, time: "4:30", villagers: "22", food: "10", wood: "8", gold: "4", stone: "", text: "Écurie\npuis 2 chevaliers" },
    { age: 9, time: "nope", villagers: "", food: "", wood: "", gold: "", stone: "", text: "" },
  ],
};

let db: Db;
let me: string;
let other: string;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
  await migrate(db);
  const user = async (name: string) => (await db.query<{ id: string }>(`INSERT INTO users (name) VALUES ($1) RETURNING id`, [name]))[0].id;
  [me, other] = [await user("Papitiery"), await user("Algea")];
});

describe("build editor", () => {
  it("keeps only what a build may hold", () => {
    const d = sanitizeDraft(draft)!;
    expect(d).toMatchObject({ title: "Chevaliers rapides", civ: "FRE", video: "" });
    expect(d.steps).toHaveLength(2);
    expect(d.steps[0].gold).toBe("");
    expect(sanitizeDraft({ ...draft, civ: "XXX" })).toBeNull();
    expect(sanitizeDraft({ ...draft, steps: [] })).toBeNull();
  });

  it("saves a build the build page and the timer can read, with the player's text as plain text", async () => {
    const saved = await saveUserBuild(db, me, draft);
    if (!saved.ok) throw new Error(saved.error);
    const b = (await getUserBuild(db, saved.id))!;
    expect(b).toMatchObject({ title: "Chevaliers rapides", civ: "FRE", author: "Papitiery", ageTimings: { feudal: { t: 270, e: true } } });
    expect(b.steps.map((s) => s.age)).toEqual([1, 2]);
    const tokens = parseRichText(b.steps[0].steps[0].description);
    expect(tokens).toEqual([{ kind: "text", text: "6 aux moutons <img src=x onerror=alert(1)>" }]);
    expect(parseRichText(b.steps[1].steps[0].description).map((t) => t.kind)).toEqual(["text", "br", "text"]);
    expect(timerSteps(b).length).toBe(2);
    expect((await myDraft(db, me, saved.id))!.steps[1].text).toBe("Écurie\npuis 2 chevaliers");
  });

  it("lets only the owner change or delete a build, and caps how many one account keeps", async () => {
    const saved = await saveUserBuild(db, me, draft);
    if (!saved.ok) throw new Error(saved.error);
    expect(await saveUserBuild(db, other, { ...draft, title: "Volé" }, saved.id)).toEqual({ ok: false, error: "notFound" });
    expect(await myDraft(db, other, saved.id)).toBeNull();
    expect(await deleteUserBuild(db, other, saved.id)).toBe(false);
    expect(await saveUserBuild(db, me, { ...draft, title: "V2" }, saved.id)).toEqual({ ok: true, id: saved.id });
    expect((await myUserBuilds(db, me))[0].title).toBe("V2");
    for (let i = 1; i < MAX_BUILDS; i++) await saveUserBuild(db, me, draft);
    expect(await saveUserBuild(db, me, draft)).toEqual({ ok: false, error: "limit" });
    expect(await deleteUserBuild(db, me, saved.id)).toBe(true);
    expect(await getUserBuild(db, saved.id)).toBeNull();
  });

  it("hands the overlay the player's own builds of the civilization they play", async () => {
    const saved = await saveUserBuild(db, me, draft);
    await saveUserBuild(db, me, { ...draft, civ: "ENG" });
    await saveUserBuild(db, other, draft);
    const mine = await myBuildsFor(db, me, "FRE");
    expect(mine.map((b) => b.id)).toEqual([saved.ok && saved.id]);
    expect(timerSteps(mine[0]).length).toBeGreaterThan(0);
    expect(await myBuildsFor(db, me, "MON")).toEqual([]);
  });

  it("turns {Name} into the game picture it names, and keeps only pictures that are used and safe", async () => {
    const raw = {
      ...draft,
      steps: [{ age: 1, time: "0:00", villagers: "6", food: "6", wood: "", gold: "", stone: "", text: "6 {Villageois} aux {Moutons} puis {Inconnu}" }],
      icons: { Villageois: "units/villager-1.png", Moutons: "https://evil.example/x.png", "Pas utilisé": "units/scout-1.png", Inconnu: "../secret.png" },
      remixOf: { id: "3j9fiuhUJIXVPvYmjHnP", title: " Longbow  rush ", author: "Valdemar" },
    };
    const d = sanitizeDraft(raw);
    expect(d?.icons).toEqual({ Villageois: "units/villager-1.png" });
    expect(d?.remixOf).toEqual({ id: "3j9fiuhUJIXVPvYmjHnP", title: "Longbow rush", author: "Valdemar" });
    const saved = await saveUserBuild(db, me, raw);
    if (!saved.ok) throw new Error("not saved");
    const b = await getUserBuild(db, saved.id);
    const html = b?.steps[0].steps[0].description ?? "";
    expect(parseRichText(html).filter((t) => t.kind === "icon")).toEqual([{ kind: "icon", src: "https://data.aoe4world.com/images/units/villager-1.png", alt: "Villageois" }]);
    // The timer and the overlay read the picture as its name.
    expect(timerSteps(b!)[0].text).toContain("6 Villageois aux {Moutons}");
    expect(b?.remixOf?.id).toBe("3j9fiuhUJIXVPvYmjHnP");
    expect((await publicDraft(db, saved.id))?.remixOf).toBeUndefined();
  });
});
