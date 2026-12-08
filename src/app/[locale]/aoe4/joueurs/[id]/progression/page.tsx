import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { playerPageMetadata } from "@/games/aoe4/seo";
import { PlayerHead } from "@/games/aoe4/components/player-head";
import { ProgressView, type ProgressSearch } from "@/games/aoe4/components/progress-view";

export async function generateMetadata({ params }: PageProps<"/[locale]/aoe4/joueurs/[id]/progression">) {
  return playerPageMetadata("player", (await params).id);
}

async function Body({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ mode?: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [sp, t] = await Promise.all([searchParams, getTranslations("Aoe4Progress")]);
  const own = Promise.resolve<ProgressSearch>({ ids: String(id), mode: sp.mode });
  return (
    <div className="space-y-6">
      <PlayerHead id={id} current="progression" own={false} title={(name) => t("playerProgress", { name })} />
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("computingYourReview")}</p>}>
        <ProgressView searchParams={own} embedded path={`/aoe4/joueurs/${id}/progression`} />
      </Suspense>
    </div>
  );
}

export default function PlayerProgressPage({ params, searchParams }: PageProps<"/[locale]/aoe4/joueurs/[id]/progression">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
      <Body params={params} searchParams={searchParams as Promise<{ mode?: string }>} />
    </Suspense>
  );
}
