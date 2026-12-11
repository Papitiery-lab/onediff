import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { currentAccount } from "@/core/account/current";
import { hasDatabase } from "@/core/db";

/** The signed-in player's own aoe4world profiles: from the 1DIFF account when there is a database, else from the cookie. */
export async function myProfiles(): Promise<number[]> {
  if (hasDatabase()) {
    const a = await currentAccount();
    // Only the AoE IV accounts: the 1DIFF account also holds the player's accounts of other games.
    return a ? a.mine.filter((g) => g.game === "aoe4").map((g) => g.profileId) : [];
  }
  return profileIds(await readSession());
}
