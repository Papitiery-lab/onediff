/**
 * Steam sign-in with OpenID 2.0: no API key, Steam only tells us the account's SteamID64.
 * https://partner.steamgames.com/doc/features/auth#website
 */

export const STEAM_OPENID = "https://steamcommunity.com/openid/login";
const NS = "http://specs.openid.net/auth/2.0";
const SELECT = "http://specs.openid.net/auth/2.0/identifier_select";
const CLAIMED = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/;

/** The Steam page where the player signs in, sending them back to `returnTo`. */
export function loginUrl(returnTo: string, realm: string): string {
  const q = new URLSearchParams({
    "openid.ns": NS,
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": realm,
    "openid.identity": SELECT,
    "openid.claimed_id": SELECT,
  });
  return `${STEAM_OPENID}?${q}`;
}

/**
 * Checks Steam's answer with Steam itself and returns the SteamID64, or null.
 * `expectedReturnTo` is the return URL we sent, so an answer made for another site is refused.
 */
export async function verify(
  params: URLSearchParams,
  expectedReturnTo: string,
  fetcher: typeof fetch = fetch,
): Promise<string | null> {
  if (params.get("openid.mode") !== "id_res") return null;
  if (params.get("openid.op_endpoint") !== STEAM_OPENID) return null;
  if (params.get("openid.return_to") !== expectedReturnTo) return null;
  const id = CLAIMED.exec(params.get("openid.claimed_id") ?? "")?.[1];
  if (!id || params.get("openid.identity") !== params.get("openid.claimed_id")) return null;

  const body = new URLSearchParams();
  for (const [k, v] of params) if (k.startsWith("openid.")) body.set(k, v);
  body.set("openid.mode", "check_authentication");
  const res = await fetcher(STEAM_OPENID, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) return null;
  return /(^|\n)is_valid:true(\n|$)/.test(await res.text()) ? id : null;
}
