import { describe, expect, it, vi } from "vitest";
import { loginUrl, STEAM_OPENID, verify } from "./steam";

const RETURN = "https://replay-lab.example/connexion/steam/retour?state=abc";
const claimed = "https://steamcommunity.com/openid/id/76561198065810050";
const answer = (over: Record<string, string> = {}) =>
  new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "id_res",
    "openid.op_endpoint": STEAM_OPENID,
    "openid.claimed_id": claimed,
    "openid.identity": claimed,
    "openid.return_to": RETURN,
    "openid.response_nonce": "2026-12-04T20:00:00Zabc",
    "openid.assoc_handle": "1234567890",
    "openid.signed": "signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle",
    "openid.sig": "sig=",
    ...over,
  });
const steamSays = (text: string) => vi.fn(async () => new Response(text)) as unknown as typeof fetch;

describe("loginUrl", () => {
  it("asks Steam to pick the account and come back to us", () => {
    const u = new URL(loginUrl(RETURN, "https://replay-lab.example"));
    expect(u.origin + u.pathname).toBe(STEAM_OPENID);
    expect(u.searchParams.get("openid.return_to")).toBe(RETURN);
    expect(u.searchParams.get("openid.mode")).toBe("checkid_setup");
  });
});

describe("verify", () => {
  it("returns the SteamID64 when Steam confirms the answer", async () => {
    const f = steamSays("ns:http://specs.openid.net/auth/2.0\nis_valid:true\n");
    expect(await verify(answer(), RETURN, f)).toBe("76561198065810050");
    const body = (f as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0][1].body as URLSearchParams;
    expect(body.get("openid.mode")).toBe("check_authentication");
  });

  it("refuses when Steam does not confirm", async () => {
    expect(await verify(answer(), RETURN, steamSays("is_valid:false\n"))).toBeNull();
  });

  it("refuses answers made for another site or another provider, without asking Steam", async () => {
    const f = steamSays("is_valid:true\n");
    expect(await verify(answer({ "openid.return_to": "https://evil.example/" }), RETURN, f)).toBeNull();
    expect(await verify(answer({ "openid.op_endpoint": "https://evil.example/openid" }), RETURN, f)).toBeNull();
    expect(await verify(answer({ "openid.claimed_id": "https://evil.example/id/1" }), RETURN, f)).toBeNull();
    expect(await verify(answer({ "openid.mode": "cancel" }), RETURN, f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
  });
});
