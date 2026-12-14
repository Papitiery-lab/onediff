import { notFound } from "next/navigation";
import { Suspense } from "react";
import { playerPageMetadata } from "@/games/aoe4/seo";
import LiveGamePage from "../../../partie-en-cours/page";

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/partie-en-cours">) {
  return playerPageMetadata("player", (await params).id);
}

async function Body({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/partie-en-cours">) {
  const { id, locale } = await params;
  if (!/^\d+$/.test(id)) notFound();
  return <LiveGamePage params={Promise.resolve({ locale })} searchParams={Promise.resolve({ ids: id })} />;
}

/** Someone's live game inside their profile (same tabs as "Mon profil", Martin 14/12). */
export default function PlayerLivePage(props: PageProps<"/[locale]/aoe4/joueurs/[id]/partie-en-cours">) {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <Body {...props} />
    </Suspense>
  );
}
