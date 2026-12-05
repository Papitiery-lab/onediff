import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, CircleHelp, LogOut, Plus } from "lucide-react";
import { RemoveButton } from "@/components/common/remove-button";
import { Autocomplete } from "@/components/common/autocomplete";
import { readSession } from "@/core/auth/cookies";
import { profileIds, secret } from "@/core/auth/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hasDatabase } from "@/core/db";
import { AccountWithDb } from "./account-db";
import { addManualAccount, removeLinkedAccount, signOut } from "./actions";

export const metadata = { title: "Mon compte" };

type Search = { ajout?: string; erreur?: string };

const NOTICES: Record<string, { ok: boolean; text: string }> = {
  "ajout:steam": { ok: true, text: "Compte Steam relié, avec son profil aoe4world." },
  "ajout:steam-sans-profil": {
    ok: false,
    text: "Compte Steam relié, mais aoe4world ne lui connaît aucun profil Age of Empires IV. Ajoute le profil à la main ci-dessous s'il existe.",
  },
  "ajout:manuel": { ok: true, text: "Profil ajouté. Il reste marqué « non vérifié »." },
  "erreur:config": { ok: false, text: "La connexion n'est pas encore activée sur ce site." },
  "erreur:session": { ok: false, text: "La connexion a expiré. Recommence depuis cette page." },
  "erreur:annule": { ok: false, text: "Connexion Steam annulée." },
  "erreur:steam": { ok: false, text: "Steam n'a pas confirmé la connexion. Réessaie." },
  "ajout:connexion": { ok: true, text: "Tu es connecté à ton compte 1DIFF." },
  "ajout:discord": { ok: true, text: "Discord ajouté : il ouvre maintenant ce compte." },
  "ajout:email": { ok: true, text: "E-mail ajouté : il ouvre maintenant ce compte." },
  "ajout:favori": { ok: true, text: "Joueur ajouté à tes favoris." },
  "ajout:email-envoye": { ok: true, text: "Lien envoyé. Ouvre l'e-mail sur cet appareil : le lien marche 15 minutes, une seule fois." },
  "erreur:deja-relie": { ok: false, text: "Ce compte est déjà relié à un autre compte 1DIFF. Déconnecte-toi puis connecte-toi avec lui." },
  "erreur:derniere-methode": { ok: false, text: "Garde au moins une façon de te connecter." },
  "erreur:discord": { ok: false, text: "Discord n'a pas confirmé la connexion. Réessaie." },
  "erreur:lien": { ok: false, text: "Ce lien a expiré ou a déjà servi. Demande-en un nouveau." },
  "erreur:email": { ok: false, text: "Cette adresse e-mail ne semble pas valide." },
  "erreur:envoi": { ok: false, text: "L'e-mail n'est pas parti. Réessaie dans un instant." },
  "erreur:connexion": { ok: false, text: "Connecte-toi d'abord." },
  "erreur:profil": { ok: false, text: "Profil aoe4world introuvable. Colle le lien de ton profil ou son numéro." },
};

function SteamButton({ label }: { label: string }) {
  return (
    <a
      href="/connexion/steam"
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press"
    >
      <Plus className="size-4" /> {label}
    </a>
  );
}

function ManualForm() {
  return (
    <form action={addManualAccount} className="flex max-w-xl flex-wrap gap-2 pt-2">
      <Autocomplete
        source="joueurs-aoe4"
        name="profil"
        pick="submit"
        firstOnEnter
        type="text"
        label="Pseudo, lien ou numéro du profil aoe4world"
        placeholder="Profil Xbox ou autre : pseudo, lien ou numéro aoe4world"
        className="min-w-0 flex-1"
        inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">Ajouter</button>
    </form>
  );
}

async function Account({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const notice = sp.ajout ? NOTICES[`ajout:${sp.ajout}`] : sp.erreur ? NOTICES[`erreur:${sp.erreur}`] : undefined;
  if (hasDatabase()) {
    return (
      <>
        {notice && (
          <p role="status" className={`border px-3 py-2 text-sm ${notice.ok ? "border-success/50 text-success" : "border-brand/40 text-brand-text"}`}>
            {notice.text}
          </p>
        )}
        <AccountWithDb />
      </>
    );
  }
  const session = await readSession();
  const ids = profileIds(session);
  const empty = session.steam.length === 0 && session.manual.length === 0;

  return (
    <>
      {notice && (
        <p role="status" className={`rounded-md border px-3 py-2 text-sm ${notice.ok ? "border-success/50 text-success" : "border-brand/40 text-brand-text"}`}>
          {notice.text}
        </p>
      )}

      {!secret() ? (
        <p className="text-muted-foreground">La connexion arrive bientôt sur ce site.</p>
      ) : empty ? (
        <section className="max-w-xl space-y-4">
          <p className="text-muted-foreground">
            Connecte-toi avec Steam : le site retrouve ton profil Age of Empires IV tout seul. Tu pourras ensuite relier
            d&apos;autres comptes Steam, ou un profil Xbox à la main. Steam nous donne seulement l&apos;identifiant de ton
            compte, jamais ton mot de passe.
          </p>
          <SteamButton label="Se connecter avec Steam" />
          <p className="pt-2 text-sm text-muted-foreground">Tu joues sur Xbox ? Ajoute ton profil aoe4world :</p>
          <ManualForm />
        </section>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Mes comptes de jeu</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              {session.steam.map((a) => (
                <div key={a.steamId} data-removable className="flex items-center gap-3 py-2.5">
                  {a.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.avatar} alt="" width={32} height={32} className="size-8 rounded" />
                  ) : (
                    <span className="size-8 rounded bg-muted" />
                  )}
                  <div className="min-w-0 flex-1">
                    {a.profileId ? (
                      <Link href={`/aoe4/joueurs/${a.profileId}`} className="font-medium hover:text-brand-text">
                        {a.name}
                      </Link>
                    ) : (
                      <span className="font-medium">{a.name}</span>
                    )}
                    <span className="flex items-center gap-1 text-xs text-success">
                      <BadgeCheck className="size-3.5" /> Vérifié par Steam
                      {!a.profileId && <span className="text-muted-foreground"> · aucun profil AoE IV</span>}
                    </span>
                  </div>
                  <form action={removeLinkedAccount}>
                    <input type="hidden" name="steamId" value={a.steamId} />
                    <RemoveButton label={`Retirer ${a.name}`} done={`${a.name} retiré`} />
                  </form>
                </div>
              ))}
              {session.manual.map((m) => (
                <div key={m.profileId} data-removable className="flex items-center gap-3 py-2.5">
                  <span className="size-8 rounded bg-muted" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/aoe4/joueurs/${m.profileId}`} className="font-medium hover:text-brand-text">
                      {m.name}
                    </Link>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <CircleHelp className="size-3.5" /> Non vérifié (ajouté à la main)
                    </span>
                  </div>
                  <form action={removeLinkedAccount}>
                    <input type="hidden" name="profileId" value={m.profileId} />
                    <RemoveButton label={`Retirer ${m.name}`} done={`${m.name} retiré`} />
                  </form>
                </div>
              ))}
            </CardContent>
          </Card>

          {ids.length > 0 && (
            <Link href={`/aoe4/comptes?ids=${ids.join(",")}`} className="inline-flex items-center gap-1 text-brand-text hover:underline">
              Voir mes statistiques cumulées <ArrowRight className="size-4" />
            </Link>
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Ajouter un compte</h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Pour un autre compte Steam, déconnecte-toi d&apos;abord de Steam sur la page qui s&apos;ouvre, puis connecte-toi
              avec l&apos;autre compte.
            </p>
            <SteamButton label="Relier un autre compte Steam" />
            <ManualForm />
          </section>

          <form action={signOut}>
            <button className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <LogOut className="size-4" /> Se déconnecter et oublier ces comptes sur ce navigateur
            </button>
          </form>
        </>
      )}
    </>
  );
}

export default function AccountPage({ searchParams }: PageProps<"/[locale]/compte">) {
  return (
    <section className="space-y-6">
      <h1 className="text-4xl font-semibold tracking-tight">Mon compte</h1>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <Account searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
