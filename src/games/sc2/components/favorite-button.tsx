import { Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { currentAccount } from "@/core/account/current";
import { cn } from "@/lib/utils";
import { FavoriteStar } from "@/games/sc2/components/favorite-star";

/** The SC2 favorites of the signed-in player (character ids), and whether anyone is signed in. Read once per page. */
export async function sc2Favorites(): Promise<{ signedIn: boolean; ids: Set<number> }> {
  const a = await currentAccount().catch(() => null);
  return { signedIn: !!a, ids: new Set((a?.favorites ?? []).filter((g) => g.game === "sc2").map((g) => g.profileId)) };
}

/** A star that follows a SC2 character. Signed out, it leads to the account page. */
export async function Sc2FavoriteButton({
  id,
  favorite,
  signedIn,
  className,
}: {
  id: number;
  favorite: boolean;
  signedIn: boolean;
  /** Kept for callers; the star no longer reloads the page. */
  retour?: string;
  className?: string;
}) {
  const t = await getTranslations("Sc2");
  const cls = cn(
    "grid size-9 place-items-center rounded-full border border-border bg-card transition-all hover:scale-110 hover:border-mustard/60 hover:text-mustard-text active:scale-95",
    favorite && "border-mustard/60 text-mustard-text",
    className,
  );
  const star = <Star className={cn("size-4 transition-transform", favorite && "fill-current")} aria-hidden />;
  if (!signedIn)
    return (
      <Link href="/compte" title={t("signInToFollow")} aria-label={t("signInToFollow")} className={cls}>
        {star}
      </Link>
    );
  return <FavoriteStar id={id} favorite={favorite} addLabel={t("addFavorite")} removeLabel={t("removeFavorite")} className={cls} />;
}
