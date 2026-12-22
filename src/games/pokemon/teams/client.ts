import { cacheLife } from "next/cache";
import { isCurrentRegulationName } from "../regulation";
import { getTournament, getTournaments } from "../limitless/client";
import { getReplicaTeams } from "../replica/client";
import { rentalTeams } from "./rental";
import { fromReplica, fromStanding, mergeRefs, type RefTeam } from "./refs";

/** How many recent tournaments we read for team lists: a few requests, cached for hours (Limitless asks for calm). */
const TOURNAMENTS = 10;
const PER_TOURNAMENT = 16;

/**
 * Every reference team we know, newest first: Victory Road's compilation (with rental codes) and the top teams of
 * the latest Limitless tournaments that published team lists. Teams of another game version are dropped because
 * their Pokémon or attacks do not exist in Champions.
 */
export async function getRefTeams(): Promise<RefTeam[]> {
  "use cache: remote";
  cacheLife("hours");
  const [replica, tours] = await Promise.all([getReplicaTeams().catch(() => null), getTournaments(60).catch(() => null)]);
  const vr = (replica?.sections ?? []).flatMap((s) => s.teams).map(fromReplica).filter((x): x is RefTeam => !!x);
  // The regulation is in the tournament's name (Limitless's "format" field says "M-C" or "CUSTOM" for Reg M-D events).
  const sized = (tours ?? []).filter((t) => t.players >= 16).sort((a, b) => b.date.localeCompare(a.date));
  const current = sized.filter((t) => isCurrentRegulationName(t.name));
  const recent = (current.length >= 3 ? current : sized).slice(0, TOURNAMENTS);
  const pages = await Promise.all(recent.map((t) => getTournament(t.id).catch(() => null)));
  const lt = pages.flatMap((p) => (p?.hasTeams ? p.standings.slice(0, PER_TOURNAMENT).map((s) => fromStanding(p, s)) : [])).filter((x): x is RefTeam => !!x);
  return mergeRefs([...rentalTeams(), ...lt, ...vr]);
}
