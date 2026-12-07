/**
 * Battle.net OAuth2 (scope "openid wow.profile": the account id and BattleTag, and the list of WoW characters; never the e-mail or password).
 * Variables: BLIZZARD_CLIENT_ID and BLIZZARD_CLIENT_SECRET (develop.battle.net). The return address to register
 * there is https://onediff.app/connexion/battlenet/retour. China has its own servers and is not covered.
 */
export const battlenetConfigured = () => Boolean(process.env.BLIZZARD_CLIENT_ID && process.env.BLIZZARD_CLIENT_SECRET);

export function battlenetLoginUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({
    client_id: process.env.BLIZZARD_CLIENT_ID ?? "",
    response_type: "code",
    redirect_uri: redirectUri,
    scope: "openid wow.profile",
    state,
  });
  return `https://oauth.battle.net/authorize?${q}`;
}

export type BattlenetUser = { id: number; battletag: string; token: string };

/** Exchanges the one-time code for the player's Battle.net id and BattleTag. */
export async function battlenetUser(code: string, redirectUri: string): Promise<BattlenetUser> {
  const basic = Buffer.from(`${process.env.BLIZZARD_CLIENT_ID}:${process.env.BLIZZARD_CLIENT_SECRET}`).toString("base64");
  const token = await fetch("https://oauth.battle.net/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basic}` },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
    cache: "no-store",
  });
  if (!token.ok) throw new Error(`battlenet token ${token.status}`);
  const { access_token } = (await token.json()) as { access_token: string };
  const me = await fetch("https://oauth.battle.net/userinfo", { headers: { Authorization: `Bearer ${access_token}` }, cache: "no-store" });
  if (!me.ok) throw new Error(`battlenet userinfo ${me.status}`);
  const j = (await me.json()) as { id?: number; sub?: string; battletag?: string };
  const id = Number(j.id ?? j.sub);
  if (!Number.isFinite(id) || !j.battletag) throw new Error("battlenet userinfo: no id or BattleTag");
  return { id, battletag: j.battletag, token: access_token };
}

export type BattlenetCharacter = { region: string; realmSlug: string; name: string; level: number; cls: string; faction: string };

/** The WoW characters of the signed-in player, in every region where they have some (the token is used once, never stored). */
export async function battlenetCharacters(token: string): Promise<BattlenetCharacter[]> {
  const out: BattlenetCharacter[] = [];
  await Promise.all(
    ["eu", "us", "kr", "tw"].map(async (region) => {
      try {
        const res = await fetch(`https://${region}.api.blizzard.com/profile/user/wow?namespace=profile-${region}&locale=en_US`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        if (!res.ok) return;
        const j = (await res.json()) as { wow_accounts?: { characters?: { name?: string; level?: number; realm?: { slug?: string }; playable_class?: { name?: string }; faction?: { type?: string } }[] }[] };
        for (const a of j.wow_accounts ?? [])
          for (const c of a.characters ?? []) if (c.name && c.realm?.slug) out.push({ region, realmSlug: c.realm.slug, name: c.name, level: c.level ?? 0, cls: c.playable_class?.name ?? "", faction: c.faction?.type ?? "" });
      } catch (e) {
        console.error(e);
      }
    }),
  );
  return out;
}
