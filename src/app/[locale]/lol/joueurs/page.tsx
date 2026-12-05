import { redirect } from "next/navigation";
import { Suspense } from "react";
import { hasRiotKey } from "@/games/lol/riot/client";
import { DEFAULT_PLATFORM, isPlatform, parseRiotId, riotIdSlug } from "@/games/lol/riot/regions";
import { PlayerSearch } from "@/games/lol/components/player-search";

export const metadata = { title: "Joueurs League of Legends" };

type Search = { id?: string; serveur?: string };

async function Finder({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const platform = isPlatform(sp.serveur) ? sp.serveur : DEFAULT_PLATFORM;
  const parsed = sp.id ? parseRiotId(sp.id) : null;
  if (parsed && hasRiotKey()) redirect(`/lol/joueurs/${platform}/${riotIdSlug(parsed.gameName, parsed.tagLine)}`);

  return (
    <>
      <PlayerSearch defaultId={sp.id} defaultPlatform={platform} />
      {sp.id && !parsed && <p className="text-sm text-danger">Riot ID incomplet : il faut le # et le tag.</p>}
      {!hasRiotKey() && <WaitingForKey />}
    </>
  );
}

function WaitingForKey() {
  return <p className="text-sm text-muted-foreground">Disponible dès que Riot nous donne l&apos;accès à son API.</p>;
}

export default function LolPlayers({ searchParams }: PageProps<"/[locale]/lol/joueurs">) {
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">Joueurs</h1>
      </header>
      <Suspense fallback={<PlayerSearch />}>
        <Finder searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
