import { Castle, Crown, Flame, Home, Repeat, Sparkles } from "lucide-react";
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
  const games = await loadStyleGames(profileIds);
  if (games.length === 0) return <p className="text-sm text-muted-foreground">Tes prochaines parties dessineront ton style.</p>;
  const main = mainCiv(games);
  const badges = styleBadges(games)
    .map((b) => (b.key === "one_trick" && main ? { ...b, name: `One Trick ${civLabel(main)}` } : b))
    .sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress - a.progress);
  const earned = badges.filter((b) => b.earned).length;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {earned > 0
          ? `${earned} badge${earned > 1 ? "s" : ""} de style sur tes ${games.length} dernières parties. `
          : `Lus sur tes ${games.length} dernières parties. `}
        Ils suivent ton style du moment : change de style, et d&apos;autres badges arrivent.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((b) => {
          const Icon = ICONS[b.key] ?? Sparkles;
          return (
            <li key={b.key} className={`flex gap-3 border p-3 ${b.earned ? "border-foreground bg-card" : "bg-card/60"}`}>
              <span
                className={`flex size-10 shrink-0 items-center justify-center border-2 ${b.earned ? "border-foreground bg-brand text-on-brand" : "border-dashed border-muted-foreground/50 text-muted-foreground"}`}
              >
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className={`font-medium ${b.earned ? "" : "text-muted-foreground"}`}>{b.name}</p>
                <p className="text-xs text-muted-foreground">{b.earned ? b.detail : b.rule}</p>
                {!b.earned && (
                  <div className="h-1.5 w-full overflow-hidden bg-muted" role="progressbar" aria-valuenow={Math.round(b.progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={b.detail}>
                    <div className="h-full bg-brand" style={{ width: `${Math.round(b.progress * 100)}%` }} />
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Lu sur tes {STYLE_WINDOW} dernières parties, tous modes. L&apos;ouverture vient du résumé aoe4world ; quand elle n&apos;est pas
        claire, la partie ne compte pas pour les badges d&apos;ouverture.
      </p>
    </div>
  );
}
