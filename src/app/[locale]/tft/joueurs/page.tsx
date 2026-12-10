import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { localRedirect } from "@/i18n/local-redirect";
import { Link } from "@/i18n/navigation";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { riotAccounts, riotHref } from "@/games/lol/players/mine";
import { hasRiotKey } from "@/games/lol/riot/client";
import { DEFAULT_PLATFORM, isPlatform, parseRiotId, riotIdSlug } from "@/games/lol/riot/regions";

export async function generateMetadata() {
  return { title: (await getTranslations("Tft"))("playersTitle") };
}

type Search = { id?: string; serveur?: string; chercher?: string };

async function Finder({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const platform = isPlatform(sp.serveur) ? sp.serveur : DEFAULT_PLATFORM;
  const parsed = sp.id ? parseRiotId(sp.id) : null;
  const [t, tl] = await Promise.all([getTranslations("Tft"), getTranslations("Lol")]);
  if (parsed && hasRiotKey()) await localRedirect(`/tft/joueurs/${platform}/${riotIdSlug(parsed.gameName, parsed.tagLine)}`);

  // "Mon profil": one own Riot ID opens it; several show the list of the accounts.
  const accounts = sp.id ? [] : await riotAccounts("tft").catch(() => []);
  const own = accounts.filter((a) => a.kind === "mine");
  if (own.length === 1 && own[0] && !sp.chercher && hasRiotKey()) await localRedirect(riotHref("tft", own[0]));

  return (
    <>
      {accounts.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{tl("myAccounts")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {accounts.map((a) => (
              <li key={`${a.kind}-${a.gameName}-${a.tagLine}`}>
                <Link href={riotHref("tft", a)} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-info">
                  <span className="truncate font-medium">
                    {a.gameName}
                    <span className="text-muted-foreground">#{a.tagLine}</span>
                  </span>
                  <span className="shrink-0 text-xs text-info-text">{a.kind === "mine" ? tl("viewProfile") : "★"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {accounts.length === 0 && !sp.id && (
        <p className="text-sm text-muted-foreground">
          {tl("noAccountYet")}{" "}
          <Link href="/compte#ajout-riot" className="text-brand-text hover:underline">
            {tl("addRiotId")}
          </Link>
        </p>
      )}
      <h2 className="text-lg font-semibold">{tl("searchOther")}</h2>
      <PlayerSearch game="tft" defaultId={sp.id} defaultPlatform={platform} />
      {sp.id && !parsed && <p className="text-sm text-danger">{tl("incompleteId")}</p>}
      {!hasRiotKey() && <EmptyState>{t("waitingKey")}</EmptyState>}
    </>
  );
}

export default async function Page({ searchParams }: PageProps<"/[locale]/tft/joueurs">) {
  const t = await getTranslations("Tft");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("playersTitle")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("playersIntro")}</p>
      </header>
      <Suspense fallback={<PlayerSearch game="tft" />}>
        <Finder searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
