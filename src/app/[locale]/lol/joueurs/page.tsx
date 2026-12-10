import { EmptyState } from "@/components/common/empty-state";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { hasRiotKey } from "@/games/lol/riot/client";
import { DEFAULT_PLATFORM, isPlatform, parseRiotId, riotIdSlug } from "@/games/lol/riot/regions";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { riotAccounts, riotHref } from "@/games/lol/players/mine";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Lol");
  return { title: t("playersTitle") };
}

type Search = { id?: string; serveur?: string; chercher?: string };

async function Finder({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const platform = isPlatform(sp.serveur) ? sp.serveur : DEFAULT_PLATFORM;
  const parsed = sp.id ? parseRiotId(sp.id) : null;
  const t = await getTranslations("Lol");
  if (parsed && hasRiotKey()) await localRedirect(`/lol/joueurs/${platform}/${riotIdSlug(parsed.gameName, parsed.tagLine)}`);

  // "Mon profil": a signed-in player with one Riot ID lands on it; with several, on the list of their accounts.
  const accounts = sp.id ? [] : await riotAccounts("lol").catch(() => []);
  const own = accounts.filter((a) => a.kind === "mine");
  if (own.length === 1 && own[0] && !sp.chercher && hasRiotKey()) await localRedirect(riotHref("lol", own[0]));

  return (
    <>
      {accounts.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("myAccounts")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {accounts.map((a) => (
              <li key={`${a.kind}-${a.gameName}-${a.tagLine}`}>
                <Link href={riotHref("lol", a)} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-info">
                  <span className="truncate font-medium">
                    {a.gameName}
                    <span className="text-muted-foreground">#{a.tagLine}</span>
                  </span>
                  <span className="shrink-0 text-xs text-info-text">{a.kind === "mine" ? t("viewProfile") : "★"}</span>
                </Link>
              </li>
            ))}
          </ul>
          {own.length > 1 && (
            <Link href="/lol/comptes" className="inline-block text-sm text-brand-text hover:underline">
              {t("cumulLink")} →
            </Link>
          )}
        </section>
      )}
      {accounts.length === 0 && !sp.id && <p className="text-sm text-muted-foreground">{t("noAccountYet")} <Link href="/compte#ajout-riot" className="text-brand-text hover:underline">{t("addRiotId")}</Link></p>}
      <h2 className="text-lg font-semibold">{t("searchOther")}</h2>
      <PlayerSearch defaultId={sp.id} defaultPlatform={platform} />
      {sp.id && !parsed && <p className="text-sm text-danger">{t("incompleteId")}</p>}
      {!hasRiotKey() && <WaitingForKey />}
    </>
  );
}

function WaitingForKey() {
  const t = useTranslations("Lol");
  return <EmptyState>{t("waitingKey")}</EmptyState>;
}

export default async function LolPlayers({ searchParams }: PageProps<"/[locale]/lol/joueurs">) {
  const t = await getTranslations("Lol");
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">{t("players")}</h1>
      </header>
      <Suspense fallback={<PlayerSearch />}>
        <Finder searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
