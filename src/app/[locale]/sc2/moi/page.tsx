import { Suspense } from "react";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { pageTitle } from "@/i18n/page-title";
import { mySc2Characters } from "@/games/sc2/my-characters";

export const generateMetadata = pageTitle("me", { robots: { index: false } });

/** The "My profile" tab: opens the player's best StarCraft II character, else the page that lists or searches them. */
async function Go() {
  const [locale, me] = await Promise.all([getLocale(), mySc2Characters()]);
  const best = me.characters[0];
  redirect({ href: best ? `/sc2/joueurs/${best.id}` : "/sc2/joueurs", locale });
  return null;
}

export default function Sc2Me() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse border border-border bg-muted" />}>
      <Go />
    </Suspense>
  );
}
