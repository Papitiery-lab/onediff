/** E-mails sent with Resend (https://resend.com): sign-in link, sign-up confirmation, password reset. */

import { CONTACT_EMAIL } from "@/core/contact";

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY);

export type MailKind = "login" | "signup" | "reset";
type Lang = "fr" | "en";

const TEXTS: Record<Lang, Record<MailKind, { subject: string; intro: string; button: string }>> = {
  fr: {
    login: { subject: "Ton lien de connexion à 1DIFF", intro: "Clique sur ce lien pour te connecter à 1DIFF. Il marche une seule fois, pendant 15 minutes.", button: "Me connecter à 1DIFF" },
    signup: { subject: "Confirme ton compte 1DIFF", intro: "Clique sur ce lien pour confirmer ton adresse et ouvrir ton compte 1DIFF. Il marche une seule fois, pendant 15 minutes.", button: "Confirmer mon compte" },
    reset: { subject: "Réinitialise ton mot de passe 1DIFF", intro: "Clique sur ce lien pour choisir un nouveau mot de passe. Il marche une seule fois, pendant 15 minutes.", button: "Choisir un nouveau mot de passe" },
  },
  en: {
    login: { subject: "Your 1DIFF sign-in link", intro: "Click this link to sign in to 1DIFF. It works once, for 15 minutes.", button: "Sign in to 1DIFF" },
    signup: { subject: "Confirm your 1DIFF account", intro: "Click this link to confirm your address and open your 1DIFF account. It works once, for 15 minutes.", button: "Confirm my account" },
    reset: { subject: "Reset your 1DIFF password", intro: "Click this link to choose a new password. It works once, for 15 minutes.", button: "Choose a new password" },
  },
};
const IGNORE: Record<Lang, string> = { fr: "Si tu n'as rien demandé, ignore ce message.", en: "If you didn't ask for this, ignore this message." };

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const FOOTER: Record<Lang, { why: string; time: string; fallback: string }> = {
  fr: {
    why: "Tu reçois ce message parce que quelqu'un a demandé ce lien avec cette adresse sur 1DIFF. Si ce n'est pas toi, ignore-le : rien ne se passera.",
    time: "Ce lien marche une seule fois, pendant 15 minutes.",
    fallback: "Le bouton ne marche pas ? Copie ce lien dans ton navigateur :",
  },
  en: {
    why: "You are receiving this because someone asked for this link with this address on 1DIFF. If that was not you, ignore it: nothing will happen.",
    time: "This link works once, for 15 minutes.",
    fallback: "The button does not work? Copy this link into your browser:",
  },
};

/** A simple, light HTML e-mail in the 1DIFF colors (tables and inline styles: that is what mail apps understand). */
export function renderMail(kind: MailKind, link: string, lang: Lang = "fr") {
  const t = TEXTS[lang][kind];
  const f = FOOTER[lang];
  const origin = new URL(link).origin;
  const href = escape(link);
  const text = `${t.intro}\n\n${link}\n\n${f.time}\n${f.why}\n\n1DIFF · ${origin}`;
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(t.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4efe6;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escape(t.intro)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4efe6;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6dccb;">
<tr><td style="background:#120904;padding:20px 24px;" align="left">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;"><img src="${origin}/app-icons/icon-192.png" width="44" height="44" alt="1DIFF" style="display:block;border-radius:10px;border:0;"></td>
<td style="font:700 22px/1 'Courier New',monospace;letter-spacing:2px;color:#ff8f1f;">1DIFF</td>
</tr></table></td></tr>
<tr><td style="height:4px;background:#ff8f1f;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td style="padding:28px 24px 8px;font:16px/1.55 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#2a1a10;">
<p style="margin:0 0 20px;font-size:20px;font-weight:700;color:#120904;">${escape(t.subject)}</p>
<p style="margin:0 0 24px;">${escape(t.intro)}</p>
<p style="margin:0 0 24px;" align="center"><a href="${href}" style="display:inline-block;background:#ff8f1f;color:#1b0f08;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:10px;">${escape(t.button)}</a></p>
<p style="margin:0 0 6px;font-size:13px;color:#6b5a4a;">${f.fallback}</p>
<p style="margin:0 0 20px;font-size:12px;line-height:1.4;word-break:break-all;"><a href="${href}" style="color:#b25a00;">${href}</a></p>
</td></tr>
<tr><td style="padding:0 24px 24px;font:12px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#8a7a6a;border-top:1px solid #eee5d6;"><p style="margin:16px 0 0;">${f.time} ${f.why}</p></td></tr>
</table>
<p style="margin:14px 0 0;font:12px/1.4 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#8a7a6a;">1DIFF · ${origin.replace(/^https?:\/\//, "")}</p>
</td></tr></table></body></html>`;
  return { subject: t.subject, text, html };
}

export async function sendMail(to: string, kind: MailKind, link: string, lang: Lang = "fr"): Promise<void> {
  const mail = renderMail(kind, link, lang);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "1DIFF <onboarding@resend.dev>",
      reply_to: CONTACT_EMAIL,
      to: [to],
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    }),
    cache: "no-store",
  });
  // Never log the link or the key: only the status and the reason Resend gives (e.g. "domain is not verified").
  if (!res.ok) {
    const reason = await res.json().then((j: { name?: string; message?: string }) => `${j.name ?? ""} ${j.message ?? ""}`.trim(), () => "");
    console.error(`Resend refused a ${kind} e-mail: ${res.status} ${reason}`);
    throw new Error(`resend ${res.status}`);
  }
}

/** Kept for the existing sign-in link flow. */
export const sendSignInLink = (to: string, link: string, lang: Lang = "fr") => sendMail(to, "login", link, lang);
