import { describe, expect, it } from "vitest";
import { addManual, addSteam, decode, EMPTY, encode, profileIds, removeAccount, SESSION_TTL_MS } from "./session";

const KEY = "k".repeat(32);
const papi = { steamId: "76561198065810050", profileId: 8916202, name: "Papitiery" };

describe("signed session", () => {
  it("round-trips", () => {
    const s = addSteam(EMPTY, papi);
    expect(decode(encode(s, KEY), KEY)).toEqual(s);
  });

  it("refuses a forged or tampered cookie", () => {
    const value = encode(addSteam(EMPTY, papi), KEY);
    const [data] = value.split(".");
    const forged = Buffer.from(JSON.stringify({ steam: [{ ...papi, steamId: "76561198000000000" }], manual: [] })).toString("base64url");
    expect(decode(`${forged}.${value.split(".")[1]}`, KEY)).toEqual(EMPTY);
    expect(decode(`${data}.abc`, KEY)).toEqual(EMPTY);
    expect(decode(value, "x".repeat(32))).toEqual(EMPTY);
    expect(decode("garbage", KEY)).toEqual(EMPTY);
  });
});

describe("accounts", () => {
  it("keeps several Steam accounts and replaces an unverified copy", () => {
    let s = addManual(EMPTY, { profileId: 8916202, name: "Papitiery" });
    s = addSteam(s, papi);
    s = addSteam(s, { steamId: "76561198000000001", profileId: 22906154, name: "2.A.I. Easy" });
    expect(s.manual).toEqual([]);
    expect(profileIds(s)).toEqual([8916202, 22906154]);
  });

  it("does not add a profile twice, and removes by Steam id or profile id", () => {
    let s = addSteam(EMPTY, papi);
    s = addManual(s, { profileId: 8916202, name: "Papitiery" });
    s = addManual(s, { profileId: 8708795, name: "Algea" });
    expect(s.manual).toHaveLength(1);
    expect(removeAccount(s, { profileId: 8708795 }).manual).toEqual([]);
    expect(removeAccount(s, { steamId: papi.steamId }).steam).toEqual([]);
    expect(removeAccount(s, { steamId: papi.steamId }).manual).toHaveLength(1);
  });
});

describe("signed expiry", () => {
  it("rejects a cookie after its signed expiry", () => {
    const s = addSteam(EMPTY, papi);
    const c = encode(s, KEY, 1_000_000);
    expect(decode(c, KEY, 1_000_000 + SESSION_TTL_MS - 1)).toEqual(s);
    expect(decode(c, KEY, 1_000_000 + SESSION_TTL_MS)).toEqual(EMPTY);
  });

  it("rejects a pushed-back expiry (the signature covers it)", () => {
    const [, mac] = encode(addSteam(EMPTY, papi), KEY, 1).split(".");
    const forged = Buffer.from(JSON.stringify({ ...addSteam(EMPTY, papi), exp: 9e15 })).toString("base64url");
    expect(decode(`${forged}.${mac}`, KEY, 5)).toEqual(EMPTY);
  });
});
