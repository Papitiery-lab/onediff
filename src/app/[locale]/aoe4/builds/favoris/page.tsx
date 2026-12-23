import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { pageTitle } from "@/i18n/page-title";
import { currentUser } from "@/core/account/current";
import { CivFlag } from "@/games/aoe4/components/civ-flag";
import { MAX_IMPORT, myFavorites } from "@/games/aoe4/builds/favorites";
import { dropFavorite, importFavorites } from "../actions";

export const generateMetadata = pageTitle("buildFavorites", { robots: { index: false } });

type Search = { ajoutes?: string; lus?: string; erreur?: string };

/** The signed-in player's favourites and the box that brings some from elsewhere. Read per request. */
async function Favorites({ searchParams }: { searchParams: Promise<Search> }) {
  await connection();
  const [sp, t, c] = await Promise.all([searchParams, getTranslations("Aoe4BuildFavorites"), currentUser()]);
  if (!c)
    return (
      <p className="rounded-xl border border-border bg-card p-4 text-sm">
        {t("signin")}{" "}
        <Link href="/compte" className="font-semibold text-info-text underline underline-offset-4">{t("signinLink")}</Link>
      </p>
    );
  const favs = await myFavorites(c.db, c.user.id).catch(() => []);
  const added = /^\d{1,2}$/.test(sp.ajoutes ?? "") ? Number(sp.ajoutes) : null;
  const read = /^\d{1,2}$/.test(sp.lus ?? "") ? Number(sp.lus) : 0;
  return (
    <>
      {sp.erreur ? <p role="alert" className="text-sm text-danger">{t("tooMany")}</p> : null}
      {added !== null ? <p role="status" className="text-sm text-teal-text">{t("imported", { added, read })}</p> : null}
      {favs.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
          {favs.map((f) => (
            <li key={f.id} data-motion="1" className="flex items-center gap-3 py-1 pl-4 pr-1">
              <CivFlag code={f.civ} />
              <Link href={`/aoe4/builds/${f.id}`} className="min-w-0 flex-1 truncate py-2 font-medium hover:underline">{f.title}</Link>
              <form action={dropFavorite}>
                <input type="hidden" name="id" value={f.id} />
                <button type="submit" aria-label={t("remove", { title: f.title })} title={t("remove", { title: f.title })} className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="size-4" aria-hidden />
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("none")}</p>
      )}
      <form action={importFavorites} className="space-y-2 rounded-xl border border-border bg-card p-4">
        <label htmlFor="links" className="block text-sm font-semibold">{t("importTitle")}</label>
        <p className="text-sm text-muted-foreground">{t("importHint", { max: MAX_IMPORT })}</p>
        <textarea id="links" name="links" required rows={4} placeholder="https://aoe4guides.com/builds/…" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-base focus-visible:border-info focus-visible:outline-none sm:text-sm" />
        <button type="submit" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:opacity-90">{t("importGo")}</button>
      </form>
    </>
  );
}

/** Favourite AoE IV builds (Martin, 23/12). */
export default function BuildFavoritesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const t = useTranslations("Aoe4BuildFavorites");
  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Favorites searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
