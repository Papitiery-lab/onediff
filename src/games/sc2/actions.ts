"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/core/account/current";
import { removeGameAccount, saveGameAccount } from "@/core/account/store";
import { getPlayer } from "@/games/sc2/pulse/client";

const back = (to: string | null | undefined) => (to && to.startsWith("/") && !to.startsWith("//") ? to : "/sc2/joueurs");

/** Adds or removes a StarCraft II character (SC2 Pulse id) from the signed-in player's favorites. */
export async function toggleSc2Favorite(form: FormData) {
  const raw = String(form.get("id") ?? "");
  const id = /^\d{1,12}$/.test(raw) ? Number(raw) : null;
  const here = back(String(form.get("retour") ?? ""));
  if (!id) redirect(here);
  const c = await currentUser();
  if (!c) redirect("/compte");
  if (form.get("op") === "remove") {
    await removeGameAccount(c.db, c.user.id, "sc2", id);
  } else {
    const p = await getPlayer(id);
    if (!p || p === "missing") redirect(here);
    await saveGameAccount(c.db, c.user.id, {
      game: "sc2",
      profileId: id,
      kind: "favorite",
      name: p.pro?.nickname ?? p.name,
      steamId: null,
      avatar: null,
      platform: null,
    });
  }
  redirect(here);
}

/** Same as toggleSc2Favorite, without a redirect: the star updates at once on screen and this saves in the background. */
export async function setSc2Favorite(id: number, on: boolean): Promise<boolean> {
  if (!Number.isInteger(id) || id <= 0) return false;
  const c = await currentUser();
  if (!c) return false;
  if (!on) {
    await removeGameAccount(c.db, c.user.id, "sc2", id);
    return true;
  }
  const p = await getPlayer(id);
  if (!p || p === "missing") return false;
  await saveGameAccount(c.db, c.user.id, { game: "sc2", profileId: id, kind: "favorite", name: p.pro?.nickname ?? p.name, steamId: null, avatar: null, platform: null });
  return true;
}
