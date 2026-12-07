import { pageTitle } from "@/i18n/page-title";
import { Suspense } from "react";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { getLastGame } from "@/games/aoe4/aoe4world/client";
import { meHref } from "@/games/aoe4/live/live";

export const generateMetadata = pageTitle("me", { robots: { index: false } });

// aoe4world can be slow: past this, the tab opens the profile rather than wait.
const WAIT_MS = 2500;

/** The "Me" tab: the live game while one of the player's accounts plays, else the profile (Martin, 06/12). */
async function Go() {
  const [locale, mine] = await Promise.all([getLocale(), myProfiles()]);
  const games = await Promise.race([
    Promise.all(mine.slice(0, 5).map((id) => getLastGame(id).catch(() => null))),
    new Promise<[]>((resolve) => setTimeout(() => resolve([]), WAIT_MS)),
  ]);
  redirect({ href: meHref(games), locale });
  return null;
}

export default function MePage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
      <Go />
    </Suspense>
  );
}
