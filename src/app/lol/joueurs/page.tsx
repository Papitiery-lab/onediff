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
      {sp.id && !parsed && (
        <p className="text-sm text-danger">Écris le Riot ID en entier, avec le # et le tag : par exemple Pseudo#EUW.</p>
      )}
      {!hasRiotKey() && <WaitingForKey />}
    </>
  );
}

function WaitingForKey() {
  return (
    <div className="max-w-2xl space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
      <p>
        La recherche s&apos;active dès que Riot Games nous donne une clé de production pour son API. Riot l&apos;accorde sur
        dossier, à un site déjà en ligne.
      </p>
      <p className="text-muted-foreground">
        Tu verras alors le rang en solo/duo et en flexible, les 10 dernières parties (champion, rôle, KDA, CS par minute,
        objets, rune clé) et un bilan par champion. 1DIFF ne calcule pas de MMR caché : Riot l&apos;interdit.
      </p>
    </div>
  );
}

export default function LolPlayers({ searchParams }: PageProps<"/lol/joueurs">) {
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">Joueurs</h1>
        <p className="text-muted-foreground">Cherche un joueur par son Riot ID pour voir ses dernières parties et son rang.</p>
      </header>
      <Suspense fallback={<PlayerSearch />}>
        <Finder searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
