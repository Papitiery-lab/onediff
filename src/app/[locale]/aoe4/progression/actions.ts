"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/core/account/current";
import { CIV_IDS } from "@/games/aoe4/aoe4world/labels";
import { addGoal, parsePicks, parseSince, parseTarget, removeGoal, saveGoalPicks } from "@/games/aoe4/gamification/personal-goals";

const BACK = "/aoe4/progression";
const back = (to: FormDataEntryValue | null) => {
  const s = String(to ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : BACK;
};

/** A personal goal: N games of one civilization since a date (every mode, all own accounts). */
export async function addPersonalGoal(form: FormData) {
  const to = back(form.get("retour"));
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  const civ = String(form.get("civ") ?? "");
  const target = parseTarget(form.get("cible"));
  const since = parseSince(form.get("depuis"));
  if (!CIV_IDS.includes(civ) || !target || !since) redirect(`${to}?objectif=erreur#objectifs-perso`);
  const ok = await addGoal(c.db, c.user.id, { civ, target, since });
  redirect(`${to}?objectif=${ok ? "ajoute" : "max"}#objectifs-perso`);
}

export async function removePersonalGoal(form: FormData) {
  const to = back(form.get("retour"));
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  await removeGoal(c.db, c.user.id, String(form.get("id") ?? ""));
  redirect(`${to}#objectifs-perso`);
}

/** The weekly goals the player picks (at most 3); the reset button goes back to the automatic ones. */
export async function saveWeeklyPicks(form: FormData) {
  const to = back(form.get("retour"));
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  const picks = form.get("auto") ? [] : parsePicks(form.getAll("pick"));
  await saveGoalPicks(c.db, c.user.id, picks);
  redirect(`${to}#objectifs-semaine`);
}
