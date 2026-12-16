import { EmptyState } from "@/components/common/empty-state";
import { autoSeo } from "@/core/site/seo";
import { localRedirect } from "@/i18n/local-redirect";
import { Suspense } from "react";
import { hasRiotKey } from "@/games/lol/riot/client";
import { DEFAULT_PLATFORM, isPlatform, parseRiotId, riotIdSlug } from "@/games/lol/riot/regions";
import { MyHub } from "@/games/lol/components/my-hub";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("Lol");
  return autoSeo("/lol/joueurs", t("playersTitle"));
}

type Search = { id?: string; serveur?: string; chercher?: string };

async function Finder({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const platform = isPlatform(sp.serveur) ? sp.serveur : DEFAULT_PLATFORM;
  const parsed = sp.id ? parseRiotId(sp.id) : null;
  const t = await getTranslations("Lol");
  if (parsed && hasRiotKey()) await localRedirect(`/lol/joueurs/${platform}/${riotIdSlug(parsed.gameName, parsed.tagLine)}`);

  return (
    <>
      {!sp.id && <MyHub game="lol" />}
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
