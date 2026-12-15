import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { migrate, type Db } from "@/core/db";
import {
  createEmailToken,
  createSession,
  deleteSession,
  gameAccounts,
  IdentityTaken,
  identities,
  normalizeEmail,
  platformAccounts,
  removePlatformAccount,
  saveGameAccount,
  savePlatformAccount,
  setPublicProfile,
  isPublicProfile,
  publicProfileIds,
  signInWith,
  unlinkIdentity,
  consumeEmailToken,
  userForSession,
  saveWowCharacters,
  wowCharacters,
  saveWowFavorites,
  wowFavorites,
} from "./store";

let db: Db;
beforeEach(async () => {
  const pg = new PGlite();
  db = { query: async (text, params) => (await pg.query(text, params)).rows as never };
  await migrate(db);
});

const steam = (subject: string) => ({ provider: "steam" as const, subject, label: `Steam ${subject}`, name: "Papitiery" });
const discord = { provider: "discord" as const, subject: "42", label: "papi", name: "papi" };

describe("accounts", () => {
  it("creates an account on first sign-in, reopens it next time", async () => {
    const a = await signInWith(db, discord, null);
    expect(await signInWith(db, discord, null)).toBe(a);
  });

  it("links a second way to sign in to the signed-in account, and both open it", async () => {
    const a = await signInWith(db, discord, null);
    await signInWith(db, steam("765"), a);
    await signInWith(db, steam("766"), a);
    expect(await signInWith(db, steam("766"), null)).toBe(a);
    expect((await identities(db, a)).map((i) => i.provider)).toEqual(["discord", "steam", "steam"]);
  });

  it("refuses to move an identity that belongs to another account", async () => {
    const a = await signInWith(db, discord, null);
    const b = await signInWith(db, steam("1"), null);
    await expect(signInWith(db, steam("1"), a)).rejects.toBeInstanceOf(IdentityTaken);
    expect(await signInWith(db, steam("1"), null)).toBe(b);
  });

  it("never removes the last way to sign in", async () => {
    const a = await signInWith(db, discord, null);
    expect(await unlinkIdentity(db, a, "discord", "42")).toBe(false);
    await signInWith(db, steam("1"), a);
    expect(await unlinkIdentity(db, a, "discord", "42")).toBe(true);
  });

  it("keeps sessions until sign-out", async () => {
    const a = await signInWith(db, discord, null);
    const t = await createSession(db, a);
    expect((await userForSession(db, t))?.id).toBe(a);
    expect(await userForSession(db, "nope")).toBeNull();
    await deleteSession(db, t);
    expect(await userForSession(db, t)).toBeNull();
  });

  it("keeps own accounts and favorites apart, a verified own account stays own", async () => {
    const a = await signInWith(db, discord, null);
    const base = { game: "aoe4", steamId: null, avatar: null };
    await saveGameAccount(db, a, { ...base, profileId: 8916202, kind: "mine", name: "Papitiery", verified: true });
    await saveGameAccount(db, a, { ...base, profileId: 8708795, kind: "favorite", name: "Algea" });
    await saveGameAccount(db, a, { ...base, profileId: 8916202, kind: "favorite", name: "Papitiery" });
    const list = await gameAccounts(db, a);
    expect(list.map((g) => [g.profileId, g.kind])).toEqual([
      [8916202, "mine"],
      [8708795, "favorite"],
    ]);
  });

  it("opens only a verified own profile to search engines, until its owner closes it", async () => {
    const a = await signInWith(db, discord, null);
    const base = { game: "aoe4", steamId: null, avatar: null };
    await saveGameAccount(db, a, { ...base, profileId: 8916202, kind: "mine", name: "Papitiery", verified: true });
    await saveGameAccount(db, a, { ...base, profileId: 22906154, kind: "mine", name: "Xbox", platform: "xbox" });
    await saveGameAccount(db, a, { ...base, profileId: 8708795, kind: "favorite", name: "Algea" });
    expect(await isPublicProfile(db, "aoe4", 8916202)).toBe(false);
    for (const id of [8916202, 22906154, 8708795]) await setPublicProfile(db, a, "aoe4", id, true);
    expect(await isPublicProfile(db, "aoe4", 8916202)).toBe(true);
    // Unverified or someone else's profile: the box does nothing.
    expect(await isPublicProfile(db, "aoe4", 22906154)).toBe(false);
    expect(await isPublicProfile(db, "aoe4", 8708795)).toBe(false);
    expect(await publicProfileIds(db, "aoe4")).toEqual([8916202]);
    expect((await gameAccounts(db, a)).find((g) => g.profileId === 8916202)?.publicProfile).toBe(true);
    await setPublicProfile(db, a, "aoe4", 8916202, false);
    expect(await publicProfileIds(db, "aoe4")).toEqual([]);
  });

  it("records the platform of own accounts, and Steam wins once verified", async () => {
    const a = await signInWith(db, discord, null);
    const base = { game: "aoe4", steamId: null, avatar: null, kind: "mine" as const };
    await saveGameAccount(db, a, { ...base, profileId: 1, name: "Xbox player", platform: "xbox" });
    await saveGameAccount(db, a, { ...base, profileId: 2, name: "Steam player", platform: "xbox" });
    await saveGameAccount(db, a, { ...base, profileId: 2, name: "Steam player", steamId: "765", platform: "steam", verified: true });
    await saveGameAccount(db, a, { ...base, profileId: 2, name: "Steam player", platform: "xbox" });
    await saveGameAccount(db, a, { ...base, profileId: 3, kind: "favorite", name: "Algea" });
    const list = await gameAccounts(db, a);
    expect(list.map((g) => [g.profileId, g.platform, g.verified])).toEqual([
      [2, "steam", true],
      [1, "xbox", false],
      [3, null, false],
    ]);
  });

  it("keeps platform accounts such as a Riot ID, and a verified one stays verified", async () => {
    const a = await signInWith(db, discord, null);
    await savePlatformAccount(db, a, { platform: "riot", externalId: "Papitiery#EUW", label: "Papitiery#EUW", verified: true });
    await savePlatformAccount(db, a, { platform: "riot", externalId: "Papitiery#EUW", label: "Papi#EUW", verified: false });
    expect(await platformAccounts(db, a)).toEqual([{ platform: "riot", externalId: "Papitiery#EUW", label: "Papi#EUW", verified: true }]);
    await removePlatformAccount(db, a, "riot", "Papitiery#EUW");
    expect(await platformAccounts(db, a)).toEqual([]);
  });

  it("refuses an unknown platform", async () => {
    const a = await signInWith(db, discord, null);
    await expect(
      savePlatformAccount(db, a, { platform: "psn" as never, externalId: "x", label: "x", verified: false }),
    ).rejects.toThrow();
  });

  it("runs the schema twice without harm (every deploy migrates again)", async () => {
    await expect(migrate(db)).resolves.toBeUndefined();
  });

  it("uses an e-mail link once", async () => {
    const t = await createEmailToken(db, "a@b.fr", null);
    expect(await consumeEmailToken(db, t)).toEqual({ email: "a@b.fr", linkTo: null });
    expect(await consumeEmailToken(db, t)).toBeNull();
  });

  it("normalizes e-mails", () => {
    expect(normalizeEmail("  Martin@Exemple.FR ")).toBe("martin@exemple.fr");
    expect(normalizeEmail("pas un mail")).toBeNull();
  });
});

describe("several accounts on one platform", () => {
  it("keeps many BattleTags and Riot IDs, each removable, and never mixes users", async () => {
    const a = await signInWith(db, discord, null);
    const b = await signInWith(db, steam("9"), null);
    await savePlatformAccount(db, a, { platform: "battlenet", externalId: "1", label: "Papi#1", verified: true });
    await savePlatformAccount(db, a, { platform: "battlenet", externalId: "2", label: "Papi#2", verified: true });
    await savePlatformAccount(db, a, { platform: "riot", externalId: "x#euw", label: "X#EUW", verified: false });
    await savePlatformAccount(db, a, { platform: "riot", externalId: "y#euw", label: "Y#EUW", verified: false });
    await savePlatformAccount(db, b, { platform: "riot", externalId: "x#euw", label: "X#EUW", verified: false });
    expect((await platformAccounts(db, a)).map((x) => x.label).sort()).toEqual(["Papi#1", "Papi#2", "X#EUW", "Y#EUW"]);
    await removePlatformAccount(db, a, "riot", "x#euw");
    expect((await platformAccounts(db, a)).length).toBe(3);
    expect((await platformAccounts(db, b)).length).toBe(1);
  });
});

describe("wow characters", () => {
  it("replaces the characters of a region and keeps the others", async () => {
    const uid = await signInWith(db, steam("1"), null);
    const c = (name: string, region = "eu") => ({ region, realmSlug: "stormscale", name, level: 80, cls: "Mage", faction: "HORDE" });
    await saveWowCharacters(db, uid, [c("Livarila"), c("Autre"), c("Usonly", "us")]);
    await saveWowCharacters(db, uid, [c("Livarila")]);
    expect((await wowCharacters(db, uid)).map((x) => x.name).sort()).toEqual(["Livarila", "Usonly"]);
  });

  it("keeps WoW favourites in order and refuses anything but WoW sheets", async () => {
    const uid = await signInWith(db, steam("1"), null);
    const f = (href: string) => ({ href, label: "x", sub: "" });
    await saveWowFavorites(db, uid, [f("/wow/personnage/eu/stormscale/Livarila"), f("/evil"), f("/wow/guilde/eu/x/y"), f("/wow/guilde/eu/x/y")]);
    expect((await wowFavorites(db, uid)).map((x) => x.href)).toEqual(["/wow/personnage/eu/stormscale/Livarila", "/wow/guilde/eu/x/y"]);
    await saveWowFavorites(db, uid, [f("/wow/guilde/eu/x/y")]);
    expect(await wowFavorites(db, uid)).toHaveLength(1);
  });
});
