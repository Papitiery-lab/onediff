/** Discord sign-in (OAuth2, scope "identify": the Discord id and name, never the e-mail or password). */

export const discordConfigured = () => Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET);

export function discordLoginUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID ?? "",
    response_type: "code",
    redirect_uri: redirectUri,
    scope: "identify",
    state,
    prompt: "none",
  });
  return `https://discord.com/oauth2/authorize?${q}`;
}

export type DiscordUser = { id: string; username: string; global_name?: string | null; avatar?: string | null };

export async function discordUser(code: string, redirectUri: string): Promise<DiscordUser> {
  const token = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: process.env.DISCORD_CLIENT_ID ?? "",
      client_secret: process.env.DISCORD_CLIENT_SECRET ?? "",
    }),
    cache: "no-store",
  });
  if (!token.ok) throw new Error(`discord token ${token.status}`);
  const { access_token } = (await token.json()) as { access_token: string };
  const me = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${access_token}` }, cache: "no-store" });
  if (!me.ok) throw new Error(`discord user ${me.status}`);
  return (await me.json()) as DiscordUser;
}
