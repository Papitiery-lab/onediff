import type { Db } from "@/core/db";
import { getBuild } from "@/games/aoe4/aoe4guides/client";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import { getUserBuild, isUserBuildId } from "./user-builds";

/** A build by its id, wherever it lives (the editor's table, the 1DIFF video builds, aoe4guides); null when there is none. */
export async function anyBuild(db: Db | null, id: string): Promise<BuildOrder | null> {
  if (isUserBuildId(id)) return db ? getUserBuild(db, id).catch(() => null) : null;
  return getBuild(id).catch(() => null);
}
