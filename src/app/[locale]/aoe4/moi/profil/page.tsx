import { pageTitle } from "@/i18n/page-title";
import { Suspense } from "react";
import { localRedirect } from "@/i18n/local-redirect";
import { myProfiles } from "@/games/aoe4/my-profiles";

export const generateMetadata = pageTitle("me", { robots: { index: false } });

/** "Profil" in the "Mon profil" menu: the profile page of the main account, like any other player's (Martin, 14/12). */
async function Go() {
  const mine = await myProfiles();
  await localRedirect(mine.length ? `/aoe4/joueurs/${mine[0]}` : "/compte");
  return null;
}

export default function MyProfilePage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <Go />
    </Suspense>
  );
}
