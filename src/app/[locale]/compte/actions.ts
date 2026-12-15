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
  platformAccounts,
  removePlatformAccount,
  savePlatformAccount,
  saveGameAccount,
  setPublicProfile,
  unlinkIdentity,
  type Provider,
} from "@/core/account/store";
import { emailConfigured, sendSignInLink } from "@/core/auth/email";
import { getDb, hasDatabase } from "@/core/db";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { isPlatformId, MAX_PER_PLATFORM, parseRiotId, platform } from "@/core/account/platforms";

const back = (to: string | null | undefined, fallback: string) => (to && to.startsWith("/") && !to.startsWith("//") ? to : fallback);

/** Adds an aoe4world profile by link or id: one of mine (Xbox by default, "non vérifié") or a favorite. */
export async function addManualAccount(form: FormData) {
  const [id] = parseProfileIds([String(form.get("profil") ?? "")]);
  const kind = form.get("type") === "favori" ? "favorite" : "mine";
  if (!id) redirect("/compte?erreur=profil");
  const player = await getPlayer(id).catch(() => null);
  if (!player) redirect("/compte?erreur=profil");
  if (hasDatabase()) {
    const c = await currentUser();
    if (!c) redirect("/compte?erreur=connexion");
    const chosen = form.get("plateforme");
    await saveGameAccount(c.db, c.user.id, {
      game: "aoe4",
      profileId: player.profile_id,
      kind,
      name: player.name,
      steamId: null,
      avatar: player.avatars?.small ?? null,
      // Own accounts added by hand are Xbox unless the player says otherwise; favorites have no platform.
      platform: kind === "mine" ? (isPlatformId(chosen) && platform(chosen)?.games.includes("aoe4") ? chosen : "xbox") : null,
    });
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
    if (c && profileId) await removeGameAccount(c.db, c.user.id, form.get("game") === "sc2" ? "sc2" : "aoe4", profileId);
    redirect(back(String(form.get("retour") ?? ""), "/compte"));
  }
  await writeSession(removeAccount(await readSession(), { steamId, profileId }));
  redirect("/compte");
}

/** Opens (or closes) a verified own AoE IV profile to search engines (Martin, 15/12). */
export async function togglePublicProfile(form: FormData) {
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  const profileId = Number(form.get("profileId"));
  if (Number.isInteger(profileId) && profileId > 0) await setPublicProfile(c.db, c.user.id, "aoe4", profileId, form.get("public") === "1");
  redirect("/compte#mes-comptes");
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

/** Unlinks one account of a platform (a BattleTag, a Riot ID) from the 1DIFF account. */
export async function unlinkPlatformAccount(form: FormData) {
  const c = await currentUser();
  const p = String(form.get("platform") ?? "");
  const id = String(form.get("externalId") ?? "");
  if (c && isPlatformId(p) && id) await removePlatformAccount(c.db, c.user.id, p, id);
  redirect("/compte");
}

/** Adds a Riot ID ("Nom#TAG") by hand, shown as not verified until Riot sign-in is available. Several allowed. */
export async function addRiotId(form: FormData) {
  const riot = parseRiotId(String(form.get("riot") ?? ""));
  if (!riot) redirect("/compte?erreur=riot");
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  const existing = await platformAccounts(c.db, c.user.id);
  const mine = existing.filter((x) => x.platform === "riot");
  const key = riot.id.toLowerCase();
  if (!mine.some((x) => x.externalId === key) && mine.length >= MAX_PER_PLATFORM) redirect("/compte?erreur=trop-de-comptes");
  // externalId is lower-cased so "Papi#EUW" and "papi#euw" are the same account; the label keeps the typing.
  await savePlatformAccount(c.db, c.user.id, { platform: "riot", externalId: key, label: riot.id, verified: false });
  // "Mon profil" of LoL and TFT lets a player add the Riot ID right there and come back.
  const next = String(form.get("next") ?? "");
  redirect(/^\/(lol|tft)\/joueurs$/.test(next) ? `${next}?ajout=riot` : "/compte?ajout=riot");
}
