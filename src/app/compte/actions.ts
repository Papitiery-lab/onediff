"use server";

import { redirect } from "next/navigation";
import { readSession, writeSession } from "@/core/auth/cookies";
import { addManual, removeAccount } from "@/core/auth/session";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer } from "@/games/aoe4/aoe4world/client";

/** Adds an aoe4world profile by link or id (Xbox, PlayStation…): kept as "non vérifié". */
export async function addManualAccount(form: FormData) {
  const [id] = parseProfileIds([String(form.get("profil") ?? "")]);
  if (!id) redirect("/compte?erreur=profil");
  const player = await getPlayer(id).catch(() => null);
  if (!player) redirect("/compte?erreur=profil");
  await writeSession(addManual(await readSession(), { profileId: player.profile_id, name: player.name }));
  redirect("/compte?ajout=manuel");
}

export async function removeLinkedAccount(form: FormData) {
  const steamId = String(form.get("steamId") ?? "") || undefined;
  const profileId = Number(form.get("profileId")) || undefined;
  await writeSession(removeAccount(await readSession(), { steamId, profileId }));
  redirect("/compte");
}

export async function signOut() {
  await writeSession({ steam: [], manual: [] });
  redirect("/compte");
}
