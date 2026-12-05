import { Link } from "@/i18n/navigation";
import { ArrowRight, BadgeCheck, CircleHelp, LogOut, Star } from "lucide-react";
import { RemoveButton } from "@/components/common/remove-button";
import { Autocomplete } from "@/components/common/autocomplete";
import { currentAccount } from "@/core/account/current";
import type { GameAccount, Provider } from "@/core/account/store";
import { discordConfigured } from "@/core/auth/discord";
import { emailConfigured } from "@/core/auth/email";
import { addManualAccount, removeLinkedAccount, removeSignInMethod, sendEmailLink, signOut } from "./actions";

const PROVIDERS: Record<Provider, string> = { discord: "Discord", steam: "Steam", email: "E-mail" };

function SignInButtons({ linking }: { linking: boolean }) {
  const cls = "inline-flex h-10 items-center gap-2 border-2 border-foreground bg-card px-4 text-sm font-medium hover:bg-muted";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <a href="/connexion/steam" className={linking ? cls : "inline-flex h-10 items-center bg-brand px-4 text-sm font-medium text-on-brand btn-press"}>
          {linking ? "Relier un compte Steam" : "Continuer avec Steam"}
        </a>
        {discordConfigured() && (
          <a href="/connexion/discord" className={cls}>
            {linking ? "Relier Discord" : "Continuer avec Discord"}
          </a>
        )}
      </div>
      {emailConfigured() && (
        <form action={sendEmailLink} className="flex max-w-xl flex-wrap gap-2">
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            aria-label="Adresse e-mail"
            placeholder="ton@adresse.fr"
            className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
          />
          <button className={cls}>{linking ? "Ajouter cet e-mail" : "Recevoir un lien de connexion"}</button>
        </form>
      )}
    </div>
  );
}

function AccountRow({ a }: { a: GameAccount }) {
  return (
    <div data-removable className="flex items-center gap-3 py-2.5">
      {a.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.avatar} alt="" width={32} height={32} className="size-8" />
      ) : (
        <span className="grid size-8 place-items-center bg-muted font-pixel text-xs">{a.name.slice(0, 1).toUpperCase()}</span>
      )}
      <div className="min-w-0 flex-1">
        <Link href={`/aoe4/joueurs/${a.profileId}`} className="font-medium hover:text-brand-text">
          {a.name}
        </Link>
        {a.kind === "mine" && (
          <span className={`flex items-center gap-1 text-xs ${a.verified ? "text-success" : "text-muted-foreground"}`}>
            {a.verified ? <BadgeCheck className="size-3.5" /> : <CircleHelp className="size-3.5" />}
            {a.verified ? "Vérifié par Steam" : "Non vérifié (ajouté à la main)"}
          </span>
        )}
      </div>
      <form action={removeLinkedAccount}>
        <input type="hidden" name="profileId" value={a.profileId} />
        <RemoveButton label={`Retirer ${a.name}`} done={`${a.name} retiré`} />
      </form>
    </div>
  );
}

function AddProfile({ type, placeholder }: { type: "mien" | "favori"; placeholder: string }) {
  return (
    <form action={addManualAccount} className="flex max-w-xl flex-wrap gap-2 pt-2">
      <input type="hidden" name="type" value={type} />
      <Autocomplete
        source="joueurs-aoe4"
        name="profil"
        pick="submit"
        firstOnEnter
        type="text"
        label={placeholder}
        placeholder={placeholder}
        className="min-w-0 flex-1"
        inputClassName="h-10 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 border border-border px-4 text-sm hover:bg-muted">Ajouter</button>
    </form>
  );
}

/** "Mon compte" once the site has a database: a 1DIFF account, its sign-in methods, own accounts and favorites. */
export async function AccountWithDb() {
  const a = await currentAccount();
  if (!a) {
    return (
      <section className="max-w-xl space-y-4">
        <p className="text-muted-foreground">
          Crée ton compte 1DIFF en te connectant avec Steam, Discord ou un lien reçu par e-mail. Pas de mot de passe. Ensuite,
          relie tous tes comptes de jeu et ajoute les joueurs que tu suis en favoris.
        </p>
        <SignInButtons linking={false} />
      </section>
    );
  }
  const ids = a.mine.map((g) => g.profileId);
  return (
    <div className="space-y-10">
      <p className="text-muted-foreground">
        Connecté en tant que <span className="font-medium text-foreground">{a.user.name}</span>.
      </p>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Mes comptes</h2>
        {a.mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun compte de jeu pour l&apos;instant. Relie ton compte Steam ou ajoute ton profil aoe4world.</p>
        ) : (
          <div className="divide-y divide-border border-y border-border">{a.mine.map((g) => <AccountRow key={g.profileId} a={g} />)}</div>
        )}
        {ids.length > 0 && (
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Link href={`/aoe4/comptes?ids=${ids.join(",")}`} className="inline-flex items-center gap-1 text-brand-text hover:underline">
              Statistiques cumulées <ArrowRight className="size-4" />
            </Link>
            <Link href="/aoe4/historique" className="inline-flex items-center gap-1 text-brand-text hover:underline">
              Historique de classement <ArrowRight className="size-4" />
            </Link>
          </p>
        )}
        <AddProfile type="mien" placeholder="Profil Xbox ou autre : pseudo, lien ou numéro aoe4world" />
      </section>

      <section className="space-y-3">
        <h2 id="favoris" className="text-2xl font-bold">Comptes favoris</h2>
        {a.favorites.length === 0 ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Star className="size-4" /> Ajoute des joueurs depuis leur profil, ou colle leur lien aoe4world ci-dessous.
          </p>
        ) : (
          <div className="divide-y divide-border border-y border-border">{a.favorites.map((g) => <AccountRow key={g.profileId} a={g} />)}</div>
        )}
        <AddProfile type="favori" placeholder="Joueur à suivre : pseudo, lien ou numéro aoe4world" />
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Connexion</h2>
        <p className="text-sm text-muted-foreground">Chacune de ces méthodes ouvre ce même compte.</p>
        <ul className="divide-y divide-border border-y border-border text-sm">
          {a.identities.map((i) => (
            <li key={`${i.provider}:${i.subject}`} data-removable className="flex items-center gap-3 py-2.5">
              <span className="w-20 font-pixel text-[11px] uppercase text-muted-foreground">{PROVIDERS[i.provider]}</span>
              <span className="flex-1 truncate">{i.label}</span>
              {a.identities.length > 1 && (
                <form action={removeSignInMethod}>
                  <input type="hidden" name="provider" value={i.provider} />
                  <input type="hidden" name="subject" value={i.subject} />
                  <RemoveButton label={`Retirer ${PROVIDERS[i.provider]} ${i.label}`} done={`${PROVIDERS[i.provider]} retiré`} />
                </form>
              )}
            </li>
          ))}
        </ul>
        <SignInButtons linking />
        <p className="text-xs text-muted-foreground">
          Pour relier un autre compte Steam, déconnecte-toi d&apos;abord de Steam sur la page qui s&apos;ouvre.
        </p>
      </section>

      <form action={signOut}>
        <button className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <LogOut className="size-4" /> Se déconnecter
        </button>
      </form>
    </div>
  );
}
