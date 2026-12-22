import { gameAccounts } from "@/core/account/store";
import type { Db } from "@/core/db";

/** The aoe4world profiles a player may put a series on: their own, verified ones. */
export async function ownDraftProfiles(db: Db, userId: string): Promise<{ id: number; name: string }[]> {
  const all = await gameAccounts(db, userId).catch(() => []);
  return all.filter((a) => a.game === "aoe4" && a.kind === "mine" && a.verified).map((a) => ({ id: a.profileId, name: a.name }));
}
