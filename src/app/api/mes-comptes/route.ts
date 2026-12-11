import { readSession } from "@/core/auth/cookies";
import { currentAccount } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import { riotAccounts, riotHref } from "@/games/lol/players/mine";

/** One AoE IV account to offer before typing in a player search: the player's own, then their favorites. */
export type QuickAccount = { profileId: number; name: string; kind: "mine" | "favorite"; avatar?: string };
/** A Riot ID (LoL and TFT) to offer in the same way, with the address of its LoL and TFT profiles. */
export type QuickRiot = { name: string; kind: "mine" | "favorite"; lol: string; tft: string };

/** The signed-in player's own and favorite AoE IV accounts, for the player searches. Empty when signed out. */
export async function GET(req: Request) {
  const game = new URL(req.url).searchParams.get("game") === "sc2" ? "sc2" : "aoe4";
  let accounts: QuickAccount[] = [];
  if (hasDatabase()) {
    const a = await currentAccount();
    if (a)
      accounts = [...a.mine, ...a.favorites]
        .filter((g) => g.game === game)
        .map((g) => ({ profileId: g.profileId, name: g.name, kind: g.kind, avatar: g.avatar ?? undefined }));
  } else if (game === "aoe4") {
    const s = await readSession();
    accounts = [
      ...s.steam.flatMap((x) => (x.profileId ? [{ profileId: x.profileId, name: x.name, kind: "mine" as const, avatar: x.avatar }] : [])),
      ...s.manual.map((m) => ({ profileId: m.profileId, name: m.name, kind: "mine" as const })),
    ];
  }
  const seen = new Set<number>();
  accounts = accounts.filter((x) => !seen.has(x.profileId) && seen.add(x.profileId));
  const riot: QuickRiot[] = (await riotAccounts().catch(() => [])).map((a) => ({
    name: `${a.gameName}#${a.tagLine}`,
    kind: a.kind,
    lol: riotHref("lol", a),
    tft: riotHref("tft", a),
  }));
  return Response.json({ accounts, riot }, { headers: { "Cache-Control": "private, no-store" } });
}
