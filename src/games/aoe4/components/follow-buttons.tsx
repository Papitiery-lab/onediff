import { Check, Plus, Star } from "lucide-react";
import { currentAccount } from "@/core/account/current";
import { addManualAccount } from "@/app/[locale]/compte/actions";
import { hasDatabase } from "@/core/db";
import { AddToMyAccounts } from "./my-accounts";

const cls = "inline-flex items-center gap-1.5 border border-brand/40 px-3 py-1.5 text-sm text-brand-text hover:bg-brand/10";

/** On a player profile: add to my accounts or to my favorites (1DIFF account), or the browser list before the database exists. */
export async function FollowButtons({ id }: { id: number }) {
  if (!hasDatabase()) return <AddToMyAccounts id={id} />;
  const a = await currentAccount();
  if (!a) return null;
  const mine = a.mine.some((g) => g.profileId === id);
  const fav = a.favorites.some((g) => g.profileId === id);
  const here = `/aoe4/joueurs/${id}`;
  if (mine)
    return (
      <span className={cls}>
        <Check className="size-3.5" /> Dans mes comptes
      </span>
    );
  return (
    <span className="flex flex-wrap gap-2">
      {fav ? (
        <span className={cls}>
          <Star className="size-3.5 fill-current" /> Dans mes favoris
        </span>
      ) : (
        <form action={addManualAccount}>
          <input type="hidden" name="profil" value={id} />
          <input type="hidden" name="type" value="favori" />
          <input type="hidden" name="retour" value={here} />
          <button className={cls}>
            <Star className="size-3.5" /> Ajouter aux favoris
          </button>
        </form>
      )}
      <form action={addManualAccount}>
        <input type="hidden" name="profil" value={id} />
        <input type="hidden" name="type" value="mien" />
        <input type="hidden" name="retour" value={here} />
        <button className={cls}>
          <Plus className="size-3.5" /> C&apos;est mon compte
        </button>
      </form>
    </span>
  );
}
