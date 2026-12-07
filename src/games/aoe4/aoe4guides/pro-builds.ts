import type { BuildOrder } from "./types";

/**
 * Pros whose builds come first wherever a build is picked for the player (Martin, 07/12):
 * Valdi (Valdemar on aoe4guides), Swaggy Professor and Beastyqt. Nothing on the page says so.
 * aoe4guides puts the pro in creatorName (the account that wrote the build is in author).
 */
const PROS = [/valdi|valdemar/i, /swaggy/i, /beast(y|ie)/i];

/** 0 for a build by one of the pros, 1 otherwise: sort ascending to bring them first. */
export function proBuildRank(build: Pick<BuildOrder, "creatorName" | "author" | "title">): number {
  const who = [build.creatorName, build.author, build.title].filter(Boolean).join(" ");
  return PROS.some((re) => re.test(who)) ? 0 : 1;
}
