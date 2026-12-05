"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { readSession, writeSession } from "@/core/auth/cookies";
import { addManual, removeAccount } from "@/core/auth/session";
import { currentUser, USER_COOKIE } from "@/core/account/current";
import {
  createEmailToken,
  deleteSession,
  normalizeEmail,
  removeGameAccount,
  saveGameAccount,
  unlinkIdentity,
  type Provider,
} from "@/core/account/store";
import { emailConfigured, sendSignInLink } from "@/core/auth/email";
import { getDb, hasDatabase } from "@/core/db";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer } from "@/games/aoe4/aoe4world/client";

const back = (to: string | null | undefined, fallback: string) => (to && to.startsWith("/") && !to.startsWith("//") ? to : fallback);

/** Adds an aoe4world profile by link or id: one of mine (Xbox, PlayStation…, "non vérifié") or a favorite. */
export async function addManualAccount(form: FormData) {
  const [id] = parseProfileIds([String(form.get("profil") ?? "")]);
  const kind = form.get("type") === "favori" ? "favorite" : "mine";
  if (!id) redirect("/compte?erreur=profil");
  const player = await getPlayer(id).catch(() => null);
  if (!player) redirect("/compte?erreur=profil");
  if (hasDatabase()) {
    const c = await currentUser();
    if (!c) redirect("/compte?erreur=connexion");
    await saveGameAccount(c.db, c.user.id, { game: "aoe4", profileId: player.profile_id, kind, name: player.name, steamId: null, avatar: player.avatars?.small ?? null });
    redirect(back(String(form.get("retour") ?? ""), `/compte?ajout=${kind === "favorite" ? "favori" : "manuel"}`));
  }
  await writeSession(addManual(await readSession(), { profileId: player.profile_id, name: player.name }));
  redirect("/compte?ajout=manuel");
}

export async function removeLinkedAccount(form: FormData) {
  const steamId = String(form.get("steamId") ?? "") || undefined;
  const profileId = Number(form.get("profileId")) || undefined;
  if (hasDatabase()) {
    const c = await currentUser();
    if (c && profileId) await removeGameAccount(c.db, c.user.id, "aoe4", profileId);
    redirect(back(String(form.get("retour") ?? ""), "/compte"));
  }
  await writeSession(removeAccount(await readSession(), { steamId, profileId }));
  redirect("/compte");
}

export async function removeSignInMethod(form: FormData) {
  const c = await currentUser();
  if (!c) redirect("/compte");
  const ok = await unlinkIdentity(c.db, c.user.id, String(form.get("provider")) as Provider, String(form.get("subject")));
  redirect(ok ? "/compte" : "/compte?erreur=derniere-methode");
}

/** Sends a one-time sign-in link. Also adds the e-mail to the account when already signed in. */
export async function sendEmailLink(form: FormData) {
  const email = normalizeEmail(String(form.get("email") ?? ""));
  if (!email) redirect("/compte?erreur=email");
  const db = await getDb();
  if (!db || !emailConfigured()) redirect("/compte?erreur=config");
  const c = await currentUser();
  const token = await createEmailToken(db, email, c?.user.id ?? null);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const sent = await sendSignInLink(email, `${origin}/connexion/email/retour?jeton=${token}`).then(
    () => true,
    () => false,
  );
  redirect(sent ? "/compte?ajout=email-envoye" : "/compte?erreur=envoi");
}

export async function signOut() {
  if (hasDatabase()) {
    const jar = await cookies();
    const db = await getDb();
    if (db) await deleteSession(db, jar.get(USER_COOKIE)?.value);
    jar.delete(USER_COOKIE);
    redirect("/compte");
  }
  await writeSession({ steam: [], manual: [] });
  redirect("/compte");
}
