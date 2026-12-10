"use server";

import { revalidatePath } from "next/cache";
import { currentUser } from "@/core/account/current";
import { isPlatform } from "../riot/regions";
import { addFavorite, removeFavorite } from "./store";

/** Stars or unstars a Riot ID for the signed-in player (LoL or TFT profile). */
export async function toggleRiotFavorite(form: FormData) {
  const c = await currentUser();
  if (!c) return;
  const game = form.get("game") === "tft" ? "tft" : "lol";
  const platform = String(form.get("platform") ?? "");
  const gameName = String(form.get("gameName") ?? "").slice(0, 16);
  const tagLine = String(form.get("tagLine") ?? "").slice(0, 5);
  if (!isPlatform(platform) || gameName.length < 3 || tagLine.length < 2) return;
  const f = { game, platform, gameName, tagLine } as const;
  if (form.get("on") === "1") await removeFavorite(c.db, c.user.id, f);
  else await addFavorite(c.db, c.user.id, f);
  revalidatePath("/", "layout");
}
