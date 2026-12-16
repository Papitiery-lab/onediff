import { Suspense } from "react";
import { autoSeo } from "@/core/site/seo";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { localRedirect } from "@/i18n/local-redirect";
import { MyHub } from "@/games/lol/components/my-hub";
import { PlayerSearch } from "@/games/lol/components/player-search";
import { hasRiotKey } from "@/games/lol/riot/client";
import { DEFAULT_PLATFORM, isPlatform, parseRiotId, riotIdSlug } from "@/games/lol/riot/regions";

export async function generateMetadata() {
  return autoSeo("/tft/joueurs", (await getTranslations("Tft"))("playersTitle"));
}

type Search = { id?: string; serveur?: string; chercher?: string };

async function Finder({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const platform = isPlatform(sp.serveur) ? sp.serveur : DEFAULT_PLATFORM;
  const parsed = sp.id ? parseRiotId(sp.id) : null;
  const [t, tl] = await Promise.all([getTranslations("Tft"), getTranslations("Lol")]);
  if (parsed && hasRiotKey()) await localRedirect(`/tft/joueurs/${platform}/${riotIdSlug(parsed.gameName, parsed.tagLine)}`);

  return (
    <>
      {!sp.id && <MyHub game="tft" />}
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
