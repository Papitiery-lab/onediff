import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { classLabel, realmLabel } from "@/games/wow/classes";
import { currentUser } from "@/core/account/current";
import { wowCharacters } from "@/core/account/store";
import { Link } from "@/i18n/navigation";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { getCharSummary } from "@/games/wow/my-summary";

/** Only the best-levelled characters get their ratings read (the others are alts): keeps the calls few. */
const RICH = 8;

async function Rating({ region, realmSlug, name }: { region: string; realmSlug: string; name: string }) {
  const t = await getTranslations("Wow");
  const s = await getCharSummary(region, realmSlug, name);
  return (
    <>
      <span className="block truncate text-xs text-muted-foreground">{[s.spec, s.ilvl && t("ilvl", { n: s.ilvl })].filter(Boolean).join(" · ")}</span>
      <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs">
        {s.mythic != null && <span><span className="text-muted-foreground">{t("myCharsMythic")}</span> <b className="score">{s.mythic}</b></span>}
        {s.pvp && <span><span className="text-muted-foreground">{t("myCharsPvp")} {s.pvp.label.toUpperCase()}</span> <b className="score">{s.pvp.rating}</b></span>}
      </span>
    </>
  );
}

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
  const lang = await getLocale();
  const list = await wowCharacters(c.db, c.user.id);
  const maxLevel = list[0]?.level ?? 0;
  return (
    <div className="space-y-3">
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("myCharsEmpty")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {list.map((x, i) => (
            <li key={`${x.region}${x.realmSlug}${x.name}`}>
              <Link href={`/wow/personnage/${x.region}/${x.realmSlug}/${encodeURIComponent(x.name)}`} className="flex items-start gap-3 rounded-lg border border-border bg-card p-2.5 text-sm transition hover:border-brand">
                <Suspense fallback={<span className="size-8 rounded-md bg-muted" />}>
                  <ClassIcon cls={x.cls} size={32} />
                </Suspense>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{x.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {classLabel(x.cls, lang)} · {realmLabel(x.realmSlug)} · {x.region.toUpperCase()}
                  </span>
                  {i < RICH && x.level >= maxLevel && (
                    <Suspense fallback={<span className="mt-1 block h-4 w-24 animate-pulse rounded bg-muted/60" />}>
                      <Rating region={x.region} realmSlug={x.realmSlug} name={x.name} />
                    </Suspense>
                  )}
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
export async function MyCharacters({ embedded = false }: { embedded?: boolean } = {}) {
  const t = await getTranslations("Wow");
  return (
    <section className="space-y-2">
      {!embedded && <h2 className="text-lg font-semibold">{t("myCharsTitle")}</h2>}
      <Suspense fallback={<div className="h-16 animate-pulse rounded-xl bg-muted/60" />}>
        <List />
      </Suspense>
    </section>
  );
}
