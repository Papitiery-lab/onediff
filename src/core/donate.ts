/**
 * Donation link of 1DIFF (no reward, no payment inside the site: only a link to an outside page).
 * Set NEXT_PUBLIC_DONATE_URL (https only) in the Vercel environment variables once the page exists, then redeploy.
 * Empty or invalid: the "Support 1DIFF" link is simply not shown anywhere.
 */
export function donateUrl(raw: string | undefined = process.env.NEXT_PUBLIC_DONATE_URL): string | null {
  const v = raw?.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
