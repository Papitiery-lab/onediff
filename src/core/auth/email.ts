/** E-mails sent with Resend (https://resend.com): sign-in link, sign-up confirmation, password reset. */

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

export async function sendMail(to: string, kind: MailKind, link: string, lang: Lang = "fr"): Promise<void> {
  const t = TEXTS[lang][kind];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "1DIFF <onboarding@resend.dev>",
      to: [to],
      subject: t.subject,
      text: `${t.intro}\n\n${link}\n\n${IGNORE[lang]}`,
      html: `<p>${t.intro}</p><p><a href="${escape(link)}">${t.button}</a></p><p>${IGNORE[lang]}</p>`,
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
