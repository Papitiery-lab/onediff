"use server";

import { redirect } from "next/navigation";
import { currentUser } from "@/core/account/current";
import { CIV_IDS } from "@/games/aoe4/aoe4world/labels";
import { addGoal, addPlanCivs, getGoalPicks, parseMode, parseRole, parseSince, parseTarget, removeGoal, saveGoalPicks, setSlot } from "@/games/aoe4/gamification/personal-goals";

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
  const ok = await addGoal(c.db, c.user.id, { civ, target, since, mode: parseMode(form.get("mode")), role: parseRole(form.get("role")) });
  redirect(`${to}?objectif=${ok ? "ajoute" : "max"}#objectifs-perso`);
}

export async function removePersonalGoal(form: FormData) {
  const to = back(form.get("retour"));
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  await removeGoal(c.db, c.user.id, String(form.get("id") ?? ""));
  redirect(`${to}#objectifs-perso`);
}

/** One weekly card set by a click on it (Martin, 15/12): a goal, "auto" (chosen by 1DIFF) or "none" (empty). */
export async function saveWeeklySlot(index: number, value: string): Promise<boolean> {
  const c = await currentUser();
  if (!c) return false;
  const slots = await getGoalPicks(c.db, c.user.id);
  await saveGoalPicks(c.db, c.user.id, setSlot(slots, index, value));
  return true;
}

/**
 * The end of the « Quelle civ pour moi ? » quiz: its first civilizations go to the plan (two to work on, one backup).
 * "signin" when nobody is signed in, else how many were added (0 when they were all there already or the plan is full).
 */
export async function addQuizCivsToPlan(civs: string[]): Promise<"signin" | number> {
  const c = await currentUser();
  if (!c) return "signin";
  const known = civs.filter((x) => CIV_IDS.includes(x));
  return addPlanCivs(c.db, c.user.id, known, new Date().toISOString());
}

/**
 * « En faire un objectif » under the review: the weakest axis becomes the third goal of the week (the free one; the
 * first two stay the economy and army goals). The key is checked by the page, which only offers a goal of its catalogue.
 */
export async function focusOnGoal(form: FormData): Promise<void> {
  const key = String(form.get("key") ?? "");
  if (!/^[a-zA-Z0-9]{1,24}$/.test(key)) return;
  await saveWeeklySlot(2, key);
  redirect(`${BACK}#objectifs-semaine`);
}
