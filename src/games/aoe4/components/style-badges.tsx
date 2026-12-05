import { Castle, Crown, Flame, Home, Repeat, Sparkles } from "lucide-react";
import { BadgeGrid } from "./badge-grid";
import type { LucideIcon } from "lucide-react";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { loadStyleGames } from "@/games/aoe4/gamification/load";
import { mainCiv, styleBadges, STYLE_WINDOW } from "@/games/aoe4/gamification/styles";

const ICONS: Record<string, LucideIcon> = {
  boomer: Home,
  fast_castle: Castle,
  rusher: Flame,
  cav: Crown,
  cow: Sparkles,
  one_trick: Repeat,
};

/** Style badges read on the last games: earned ones first, the others with how to get them. */
export async function StyleBadges({ profileIds }: { profileIds: number[] }) {
  const { games } = await loadStyleGames(profileIds);
  if (games.length === 0) return <p className="text-sm text-muted-foreground">Tes prochaines parties dessineront ton style.</p>;
  const main = mainCiv(games);
  const badges = styleBadges(games)
    .map((b) => (b.key === "one_trick" && main ? { ...b, name: `One Trick ${civLabel(main)}` } : b));
  const earned = badges.filter((b) => b.earned).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {earned > 0
          ? `${earned} badge${earned > 1 ? "s" : ""} de style sur tes ${games.length} dernières parties. `
          : `Lus sur tes ${games.length} dernières parties. `}
        Ils suivent ton style du moment : change de style, et d&apos;autres badges arrivent.
      </p>
      <BadgeGrid badges={badges} icons={ICONS} />
      <p className="text-xs text-muted-foreground">
        Lu sur tes {STYLE_WINDOW} dernières parties, tous modes. L&apos;ouverture vient du résumé aoe4world ; quand elle n&apos;est pas
        claire, la partie ne compte pas pour les badges d&apos;ouverture.
      </p>
    </div>
  );
}
