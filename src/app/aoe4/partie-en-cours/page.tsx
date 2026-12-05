import Link from "next/link";
import { Suspense } from "react";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { parseProfileIds } from "@/games/aoe4/aoe4world/accounts";
import { LivePanel } from "@/games/aoe4/live/live-panel";
import { LIVE_TEXTS } from "@/games/aoe4/live/texts";

export const metadata = { title: "Partie en cours" };

type Search = { ids?: string };
const t = LIVE_TEXTS.fr;

/** The signed-in player's accounts, or the ?ids= of a friend to follow. */
async function Live({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const ids = sp.ids ? parseProfileIds([sp.ids], 5) : profileIds(await readSession()).slice(0, 5);
  if (ids.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-muted-foreground">{t.noAccount}</p>
        <Link href="/compte" className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
          {t.linkAccount}
        </Link>
      </div>
    );
  }
  return <LivePanel ids={ids} lang="fr" />;
}

export default function LiveGamePage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">{t.title}</h1>
        <p className="max-w-2xl text-muted-foreground">{t.intro}</p>
      </header>
      <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
        <Live searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
