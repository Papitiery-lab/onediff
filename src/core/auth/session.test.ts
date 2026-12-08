import { describe, expect, it } from "vitest";
import { SESSION_TTL_MS, decode, encode, type Session } from "./session";

const KEY = "k".repeat(40);
const s: Session = { steam: [{ steamId: "1", profileId: 2, name: "A" }], manual: [] };

describe("signed session cookie", () => {
  it("round-trips and drops the expiry from the result", () => {
    const back = decode(encode(s, KEY), KEY);
    expect(back).toEqual(s);
  });
  it("rejects a cookie after its signed expiry", () => {
    const now = 1_000_000;
    const c = encode(s, KEY, now);
    expect(decode(c, KEY, now + SESSION_TTL_MS - 1).steam).toHaveLength(1);
    expect(decode(c, KEY, now + SESSION_TTL_MS).steam).toHaveLength(0);
  });
  it("rejects tampering, including a pushed-back expiry", () => {
    const [data, mac] = encode(s, KEY, 1).split(".");
    const forged = Buffer.from(JSON.stringify({ ...s, exp: 9e15 })).toString("base64url");
    expect(decode(`${forged}.${mac}`, KEY, 5).steam).toHaveLength(0);
    expect(decode(`${data}.${mac}`, "z".repeat(40), 0).steam).toHaveLength(0);
  });
});
