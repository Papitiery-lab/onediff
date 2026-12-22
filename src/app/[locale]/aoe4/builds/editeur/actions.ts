"use server";

import { currentUser } from "@/core/account/current";
import { throttled } from "@/core/account/rate-limit";
import { deleteUserBuild, saveUserBuild, type SaveResult } from "@/games/aoe4/builds/user-builds";

/** Saves the signed-in player's build (a new one, or one of their own); the server keeps only what a build may hold. */
export async function saveBuild(draft: unknown, id?: string | null): Promise<SaveResult | { ok: false; error: "signin" | "busy" }> {
  const c = await currentUser();
  if (!c) return { ok: false, error: "signin" };
  // 60 saves an hour is plenty to write a build, and keeps a script from hammering the table.
  if (await throttled(c.db, `build-save:${c.user.id}`, 60, 60)) return { ok: false, error: "busy" };
  return saveUserBuild(c.db, c.user.id, draft, id ? String(id) : null);
}

export async function deleteBuild(id: string): Promise<boolean> {
  const c = await currentUser();
  return c ? deleteUserBuild(c.db, c.user.id, String(id)) : false;
}
