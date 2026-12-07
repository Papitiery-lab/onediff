import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { wowCharacters } from "@/core/account/store";
import { Link } from "@/i18n/navigation";
import { ClassIcon } from "@/games/wow/components/class-icon";

async function List() {
  const t = await getTranslations("Wow");
  const c = await currentUser();
  if (!c) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("myCharsSignIn")}{" "}
        <Link href="/compte" className="font-medium text-brand-text hover:underline">
          {t("myCharsSignInLink")}
        </Link>
      </p>
    );
  }
  const list = await wowCharacters(c.db, c.user.id);
  return (
    <div className="space-y-3">
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("myCharsEmpty")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((x) => (
            <li key={`${x.region}${x.realmSlug}${x.name}`}>
              <Link href={`/wow/personnage/${x.region}/${x.realmSlug}/${encodeURIComponent(x.name)}`} className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5 text-sm transition hover:border-brand">
                <Suspense fallback={<span className="size-8 rounded-md bg-muted" />}>
                  <ClassIcon cls={x.cls} size={32} />
                </Suspense>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{x.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {x.realmSlug} · {x.region.toUpperCase()}
                  </span>
                </span>
                <span className="score shrink-0 text-lg font-bold">{x.level}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a route handler (OAuth redirect), not a page */}
      <a href="/connexion/battlenet" className="inline-block text-sm font-medium text-brand-text hover:underline">
        {list.length === 0 ? t("myCharsConnect") : t("myCharsRefresh")}
      </a>
    </div>
  );
}

/** "My characters": the WoW characters read from the player's Battle.net account when they sign in with it. */
export async function MyCharacters() {
  const t = await getTranslations("Wow");
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{t("myCharsTitle")}</h2>
      <Suspense fallback={<div className="h-16 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
    </section>
  );
}
