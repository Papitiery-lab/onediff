import { localRedirect } from "@/i18n/local-redirect";

export type SoonPageKey =
  | "lolPlayers"
  | "tftMeta"
  | "tftPlayers"
  | "wowBuilds"
  | "wowLoot"
  | "wowPvp"
  | "wowPvpTier"
  | "wowPvpGuides"
  | "wowForeverMeta"
  | "wowForeverGuides";

/**
 * A page that waits for a key or for data is not announced (Martin, 23/12: no "Bientôt" on the site): while its switch in
 * src/core/site/features.ts is off, its address goes to the game's page and its menu entry is hidden. The page's code stays;
 * set the switch to `true` and it opens again.
 */
export async function SoonPage({ home }: { page: SoonPageKey; home: string; homeLabel?: string }) {
  return localRedirect(home);
}
