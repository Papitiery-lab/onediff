import { getDb } from "@/core/db";
import { linkData } from "@/games/dofus/links";

/**
 * A short share link of a Dofus build: sends to La Forge, which opens the build. The sign-in check stays where it is, on La Forge.
 * The address is relative: behind the server's proxy, the request does not know the public name of the site.
 */
export async function GET(_req: Request, { params }: RouteContext<"/[locale]/d/[code]">) {
  const { locale, code } = await params;
  const db = await getDb().catch(() => null);
  const data = db && (await linkData(db, code).catch(() => null));
  const to = `${locale === "en" ? "/en" : ""}/dofus/la-forge?${data ? `partage=${data}` : "lien=inconnu"}`;
  return new Response(null, { status: 307, headers: { Location: to, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" } });
}
