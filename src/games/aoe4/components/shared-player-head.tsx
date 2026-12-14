import type { ReactNode } from "react";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { PlayerHead } from "./player-head";
import type { PlayerView } from "./player-tabs";

/**
 * Head of a page shared by every profile (live game, rank history), opened with ?ids=:
 * for one other player, the same crumb, title and tabs as the rest of their profile (Martin, 14/12);
 * for the visitor's own accounts, the page's usual head.
 */
export async function SharedPlayerHead({ ids, current, title, fallback }: { ids?: string; current: PlayerView; title: (name: string) => string; fallback: ReactNode }) {
  const list = parseProfileIds(ids);
  if (list.length !== 1) return fallback;
  if (profileIds(await readSession()).includes(list[0])) return fallback;
  return <PlayerHead id={list[0]} current={current} own={false} title={title} />;
}
