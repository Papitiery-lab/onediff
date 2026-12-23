"use server";

import { getLocale } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { throttled } from "@/core/account/rate-limit";
import { redirect } from "@/i18n/navigation";
import { anyBuild } from "@/games/aoe4/builds/any-build";
import { addFavorite, buildIdFrom, buildIdsIn, isFavorite, removeFavorite } from "@/games/aoe4/builds/favorites";

export type FavoriteResult = { ok: true; on: boolean } | { ok: false; error: "signin" | "busy" | "notFound" | "limit" };

/** The heart of a build: adds it to the signed-in player's favourites, or takes it away. The civ and title are read from the build itself. */
export async function toggleFavorite(rawId: string): Promise<FavoriteResult> {
  const c = await currentUser();
  if (!c) return { ok: false, error: "signin" };
  const id = buildIdFrom(String(rawId));
  if (!id) return { ok: false, error: "notFound" };
  if (await isFavorite(c.db, c.user.id, id)) {
    await removeFavorite(c.db, c.user.id, id);
    return { ok: true, on: false };
  }
  if (await throttled(c.db, `build-fav:${c.user.id}`, 120, 60)) return { ok: false, error: "busy" };
  const b = await anyBuild(c.db, id);
  if (!b) return { ok: false, error: "notFound" };
  return (await addFavorite(c.db, c.user.id, { id, civ: b.civ ?? "", title: b.title })) ? { ok: true, on: true } : { ok: false, error: "limit" };
}

const HOME = "/aoe4/builds/favoris";

/** Favourites brought from elsewhere: build links pasted in the form (aoe4guides or 1DIFF), each read once. */
export async function importFavorites(form: FormData): Promise<void> {
  const locale = await getLocale();
  const c = await currentUser();
  if (!c) return redirect({ href: "/compte", locale });
  if (await throttled(c.db, `build-fav-import:${c.user.id}`, 10, 60)) return redirect({ href: `${HOME}?erreur=trop`, locale });
  const ids = buildIdsIn(String(form.get("links") ?? ""));
  let added = 0;
  // One after the other: a handful of small reads, never a burst on aoe4guides.
  for (const id of ids) {
    const b = await anyBuild(c.db, id);
    if (b && (await addFavorite(c.db, c.user.id, { id, civ: b.civ ?? "", title: b.title }))) added++;
  }
  redirect({ href: `${HOME}?ajoutes=${added}&lus=${ids.length}`, locale });
}

/** The cross of a line of the favourites page. */
export async function dropFavorite(form: FormData): Promise<void> {
  const locale = await getLocale();
  const c = await currentUser();
  const id = buildIdFrom(String(form.get("id") ?? ""));
  if (c && id) await removeFavorite(c.db, c.user.id, id);
  redirect({ href: HOME, locale });
}
