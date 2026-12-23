import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { PlayerHead } from "@/games/aoe4/components/player-head";
import { BadgesView } from "@/games/aoe4/components/badges-view";

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/badges">) {
  // Same player, same title as the profile: one address per player in search results is enough.
  return { ...(await playerPageMetadata("player", (await params).id, "/badges")), robots: { index: false, follow: true } };
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const t = await getTranslations("Aoe4Progress");
  return (
    <div className="space-y-6">
      <PlayerHead id={id} current="badges" own={false} title={(name) => t("playerBadges", { name })} />
      <BadgesView ids={[id]} />
    </div>
  );
}

/** Someone's badges: the "Badges" tab of their profile. */
export default function PlayerBadgesPage({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/badges">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <Body params={params} />
    </Suspense>
  );
}
