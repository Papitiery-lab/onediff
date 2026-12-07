import { Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { currentAccount } from "@/core/account/current";
import { cn } from "@/lib/utils";
import { toggleSc2Favorite } from "@/games/sc2/actions";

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
  retour,
  className,
}: {
  id: number;
  favorite: boolean;
  signedIn: boolean;
  retour: string;
  className?: string;
}) {
  const t = await getTranslations("Sc2");
  const label = favorite ? t("removeFavorite") : t("addFavorite");
  const cls = cn(
    "grid size-9 place-items-center rounded-full border border-border bg-card transition-all hover:scale-110 hover:border-mustard/60 hover:text-mustard active:scale-95",
    favorite && "border-mustard/60 text-mustard",
    className,
  );
  const star = <Star className={cn("size-4 transition-transform", favorite && "fill-current")} aria-hidden />;
  if (!signedIn)
    return (
      <Link href="/compte" title={t("signInToFollow")} aria-label={t("signInToFollow")} className={cls}>
        {star}
      </Link>
    );
  return (
    <form action={toggleSc2Favorite}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={favorite ? "remove" : "add"} />
      <input type="hidden" name="retour" value={retour} />
      <button title={label} aria-label={label} aria-pressed={favorite} className={cls}>
        {star}
      </button>
    </form>
  );
}
