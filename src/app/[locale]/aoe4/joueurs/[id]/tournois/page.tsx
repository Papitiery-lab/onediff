import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { getDb, hasDatabase } from "@/core/db";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { PlayerHead } from "@/games/aoe4/components/player-head";
import { DraftSeriesSection } from "@/games/aoe4/components/draft-series";
import { TourneysView } from "@/games/aoe4/components/tourneys-view";
import { tourneysOf } from "@/games/aoe4/tourney/store";

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/tournois">) {
  // Same player, same title as the profile: one address per player in search results is enough.
  return { ...(await playerPageMetadata("player", (await params).id, "/tournois")), robots: { index: false, follow: true } };
}

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const t = await getTranslations("Aoe4MyTourneys");
  const db = hasDatabase() ? await getDb() : null;
  const list = db ? await tourneysOf(db, { profile: id }).catch(() => []) : [];
  return (
    <div className="space-y-6">
      <PlayerHead id={id} current="tournois" own={false} title={(name) => t("playerTitle", { name })} />
      <TourneysView items={list.map((x) => ({ t: x, e: x.state.entrants.findIndex((en) => en.profile === id), organizer: false }))} own={false} />
      <DraftSeriesSection id={id} />
    </div>
  );
}

/** Someone's 1DIFF tournaments: the "Tournois" tab of their profile, same sections as "Mes tournois". */
export default function PlayerTourneysPage({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/tournois">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <Body params={params} />
    </Suspense>
  );
}
