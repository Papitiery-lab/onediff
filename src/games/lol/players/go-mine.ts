import { localRedirect } from "@/i18n/local-redirect";
import { riotAccounts, riotHref } from "./mine";

/** Opens a page of the signed-in player's own LoL profile (first Riot ID of "Mon compte", then favorites); the player search when there is none. */
export async function goMine(suffix = "", fallback = "/lol/joueurs"): Promise<never> {
  const [first] = await riotAccounts("lol");
  return localRedirect(first ? `${riotHref("lol", first)}${suffix}` : fallback);
}
