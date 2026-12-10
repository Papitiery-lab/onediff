"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getDb } from "@/core/db";
import { currentUser, USER_COOKIE, userCookieOptions } from "@/core/account/current";
import { createEmailToken, createSession, hashToken, normalizeEmail } from "@/core/account/store";
import {
  allow,
  checkPassword,
  clear,
  consumeResetToken,
  createResetToken,
  createSignupToken,
  endSessions,
  findUserByLogin,
  hasPassword,
  record,
  setPassword,
  setUsername,
  UsernameTaken,
  usernameAvailable,
} from "@/core/account/credentials";
import { passwordProblem, verifyPassword } from "@/core/account/password";
import { usernameProblem } from "@/core/account/username";
import { emailConfigured, sendMail, type MailKind } from "@/core/auth/email";

const MAX_LOGIN_TRIES = 5; // per account, per 15 minutes
const MAX_IP_TRIES = 20; // per address, per 15 minutes
const MAX_MAILS = 3; // per e-mail address, per hour
const MAX_IP_MAILS = 8; // per address, per hour

async function context() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  // The page the form was sent from tells the language (an action has no [locale] segment).
  const referer = h.get("referer") ?? "";
  const lang = /^https?:\/\/[^/]+\/en(\/|$|\?)/.test(referer) ? "en" : (await getLocale()) === "en" ? "en" : "fr";
  return { ip, origin, lang } as const;
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

async function openSession(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, userId: string) {
  (await cookies()).set(USER_COOKIE, await createSession(db, userId), userCookieOptions);
}

/** Sign-in with an e-mail or a pseudo + password. Tries are counted per account and per address. */
export async function passwordSignIn(form: FormData) {
  const db = await getDb();
  if (!db) redirect("/compte?erreur=config");
  const { ip } = await context();
  const login = text(form, "identifiant").trim().slice(0, 200);
  const password = text(form, "mot-de-passe").slice(0, 200);
  if (!login || !password) redirect("/compte?erreur=identifiants");
  const keyLogin = `pw:login:${login.toLowerCase()}`;
  const keyIp = `pw:ip:${ip}`;
  if (!(await allow(db, keyLogin, MAX_LOGIN_TRIES, 15)) || !(await allow(db, keyIp, MAX_IP_TRIES, 15))) redirect("/compte?erreur=trop-d-essais");
  const userId = await checkPassword(db, login, password);
  if (!userId) {
    await record(db, keyLogin);
    await record(db, keyIp);
    redirect("/compte?erreur=identifiants");
  }
  await clear(db, keyLogin);
  await openSession(db, userId);
  redirect("/compte?ajout=connexion");
}

/** Mail limits shared by every action that sends a link. Returns false when a limit is hit. */
async function mailAllowed(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, ip: string, email: string) {
  const okEmail = await allow(db, `mail:email:${email}`, MAX_MAILS, 60);
  const okIp = await allow(db, `mail:ip:${ip}`, MAX_IP_MAILS, 60);
  if (!okEmail || !okIp) return false;
  await record(db, `mail:email:${email}`);
  await record(db, `mail:ip:${ip}`);
  return true;
}

async function send(to: string, kind: MailKind, path: string, token: string) {
  const { origin, lang } = await context();
  return sendMail(to, kind, `${origin}${path}${token}`, lang).then(
    () => true,
    () => false,
  );
}

/**
 * Creates an account with an e-mail, a pseudo and a password. Nothing exists until the e-mail link is
 * opened, so nobody can take an address they do not own. The answer is the same for a known address.
 */
export async function passwordSignUp(form: FormData) {
  const db = await getDb();
  if (!db || !emailConfigured()) redirect("/compte?erreur=config");
  const { ip } = await context();
  const email = normalizeEmail(text(form, "email"));
  const username = text(form, "pseudo").trim();
  const password = text(form, "mot-de-passe");
  if (!email) redirect("/compte?erreur=email");
  const u = usernameProblem(username);
  if (u) redirect(`/compte?erreur=pseudo-${u}`);
  const p = passwordProblem(password, [username, email.split("@")[0]]);
  if (p) redirect(`/compte?erreur=mdp-${p}`);
  if (!(await usernameAvailable(db, username))) redirect("/compte?erreur=pseudo-pris");
  if (!(await mailAllowed(db, ip, email))) redirect("/compte?erreur=trop-d-essais");
  const known = await findUserByLogin(db, email);
  const sent = known
    ? await send(email, "login", "/connexion/email/retour?jeton=", await createEmailToken(db, email, null))
    : await send(email, "signup", "/connexion/inscription/retour?jeton=", await createSignupToken(db, email, username, password));
  redirect(sent ? "/compte?ajout=inscription-envoyee" : "/compte?erreur=envoi");
}

/** Asks for a password reset link. The answer never says whether the address has an account. */
export async function forgotPassword(form: FormData) {
  const db = await getDb();
  if (!db || !emailConfigured()) redirect("/compte?erreur=config");
  const { ip } = await context();
  const email = normalizeEmail(text(form, "email"));
  if (!email) redirect("/compte?erreur=email");
  if (!(await mailAllowed(db, ip, email))) redirect("/compte?erreur=trop-d-essais");
  if (await findUserByLogin(db, email)) {
    const sent = await send(email, "reset", "/compte?reinit=", await createResetToken(db, email));
    if (!sent) redirect("/compte?erreur=envoi");
  }
  redirect("/compte?ajout=reset-envoye");
}

/** Sets a new password from the reset link, then signs in. Every other session of the account ends. */
export async function resetPassword(form: FormData) {
  const db = await getDb();
  if (!db) redirect("/compte?erreur=config");
  const token = text(form, "jeton");
  const password = text(form, "mot-de-passe");
  const back = `/compte?reinit=${encodeURIComponent(token)}`;
  if (password !== text(form, "confirmation")) redirect(`${back}&erreur=mdp-different`);
  const p = passwordProblem(password);
  if (p) redirect(`${back}&erreur=mdp-${p}`);
  const userId = await consumeResetToken(db, token);
  if (!userId) redirect("/compte?erreur=lien");
  await setPassword(db, userId, password);
  await endSessions(db, userId);
  await openSession(db, userId);
  redirect("/compte?ajout=mdp-change");
}

/** Adds or changes the password of the signed-in account (the current one is asked when there is one). */
export async function changePassword(form: FormData) {
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  const password = text(form, "mot-de-passe");
  if (password !== text(form, "confirmation")) redirect("/compte?erreur=mdp-different");
  const p = passwordProblem(password);
  if (p) redirect(`/compte?erreur=mdp-${p}`);
  if (await hasPassword(c.db, c.user.id)) {
    const key = `pw:change:${c.user.id}`;
    if (!(await allow(c.db, key, MAX_LOGIN_TRIES, 15))) redirect("/compte?erreur=trop-d-essais");
    const [row] = await c.db.query<{ hash: string }>(`SELECT hash FROM passwords WHERE user_id = $1`, [c.user.id]);
    if (!row || !(await verifyPassword(text(form, "actuel"), row.hash))) {
      await record(c.db, key);
      redirect("/compte?erreur=mdp-actuel");
    }
    await clear(c.db, key);
  } else if (!(await c.db.query(`SELECT 1 FROM identities WHERE user_id = $1 AND provider = 'email'`, [c.user.id])).length) {
    // Without an e-mail the account could never reset it: ask for one first.
    redirect("/compte?erreur=mdp-sans-email");
  }
  await setPassword(c.db, c.user.id, password);
  const token = (await cookies()).get(USER_COOKIE)?.value;
  await endSessions(c.db, c.user.id, token ? hashToken(token) : null);
  redirect("/compte?ajout=mdp-change");
}

/** Creates or changes the pseudo of the signed-in account. */
export async function changeUsername(form: FormData) {
  const c = await currentUser();
  if (!c) redirect("/compte?erreur=connexion");
  const username = text(form, "pseudo").trim();
  const problem = usernameProblem(username);
  if (problem) redirect(`/compte?erreur=pseudo-${problem}`);
  const key = `username:${c.user.id}`;
  if (!(await allow(c.db, key, 5, 60))) redirect("/compte?erreur=trop-d-essais");
  await record(c.db, key);
  try {
    await setUsername(c.db, c.user.id, username);
  } catch (e) {
    if (e instanceof UsernameTaken) redirect("/compte?erreur=pseudo-pris");
    throw e;
  }
  redirect("/compte?ajout=pseudo");
}
