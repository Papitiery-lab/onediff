/** Sign-in links by e-mail, sent with Resend (https://resend.com). */

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY);

export async function sendSignInLink(to: string, link: string): Promise<void> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "1DIFF <onboarding@resend.dev>",
      to: [to],
      subject: "Ton lien de connexion à 1DIFF",
      text: `Clique sur ce lien pour te connecter à 1DIFF. Il marche une seule fois, pendant 15 minutes.\n\n${link}\n\nSi tu n'as rien demandé, ignore ce message.`,
      html: `<p>Clique sur ce lien pour te connecter à 1DIFF. Il marche une seule fois, pendant 15 minutes.</p><p><a href="${link}">Me connecter à 1DIFF</a></p><p>Si tu n'as rien demandé, ignore ce message.</p>`,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`resend ${res.status}`);
}
