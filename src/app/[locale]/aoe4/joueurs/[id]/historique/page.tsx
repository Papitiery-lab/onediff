import { notFound } from "next/navigation";
import { Suspense } from "react";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { RatingHistoryView } from "@/games/aoe4/components/rating-history-view";

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/historique">) {
  return playerPageMetadata("player", (await params).id);
}

async function Body({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/historique">) {
  const id = (await params).id;
  if (!/^\d+$/.test(id)) notFound();
  const sp = searchParams.then((s) => ({ mode: typeof s.mode === "string" ? s.mode : undefined, ids: id }));
  return <RatingHistoryView searchParams={sp} path={`/aoe4/joueurs/${id}/historique`} />;
}

/** Someone's rank history inside their profile (same tabs as "Mon profil", Martin 14/12). */
export default function PlayerHistoryPage(props: PageProps<"/[locale]/aoe4/joueurs/[id]/historique">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <Body {...props} />
    </Suspense>
  );
}
