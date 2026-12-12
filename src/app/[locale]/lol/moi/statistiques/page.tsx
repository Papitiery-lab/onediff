import { Suspense } from "react";
import { localRedirect } from "@/i18n/local-redirect";
import { riotAccounts } from "@/games/lol/players/mine";

async function Go(): Promise<null> {
  const mine = await riotAccounts("lol");
  return localRedirect(mine.length ? "/lol/comptes" : "/lol/joueurs");
}

/** Progress and statistics: the totals over all the player's accounts and the rank history (/lol/comptes). */
export default function Page() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
      <Go />
    </Suspense>
  );
}
