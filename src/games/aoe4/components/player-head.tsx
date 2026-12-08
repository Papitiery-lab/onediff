import { ChevronRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { PlayerTabs } from "./player-tabs";

/** Name of someone's profile with the profile tabs under it: the head of every sub-page (Games, Progress). */
export async function PlayerHead({ id, current, own, title }: { id: number; current: "profil" | "parties" | "statistiques" | "progression"; own: boolean; title?: (name: string) => string }) {
  const [player, t] = await Promise.all([getPlayer(id), getTranslations("Nav")]);
  return (
    <header className="space-y-3">
      <div>
        {!own && (
          <p className="mb-1 flex items-center gap-1 text-sm text-muted-foreground">
            <Link href="/aoe4/recherche" className="hover:text-foreground">
              {t("player")}
            </Link>
            <ChevronRight className="size-3.5" aria-hidden />
            <Link href={`/aoe4/joueurs/${id}`} className="truncate text-foreground/80 hover:underline">
              {player.name}
            </Link>
          </p>
        )}
        <h1 className="text-4xl font-semibold tracking-tight">{title ? title(player.name) : player.name}</h1>
      </div>
      <PlayerTabs id={id} current={current} own={own} />
    </header>
  );
}
