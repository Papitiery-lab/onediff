import { Link } from "@/i18n/navigation";
import { ChevronDown } from "lucide-react";
import { readSession } from "@/core/auth/cookies";
import { currentAccount } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import { signOut } from "@/app/[locale]/compte/actions";
import { DismissibleDetails } from "./dismissible-details";

/** Signed-out header link. Also the fallback while the session cookie is read. */
export function SignInLink() {
  return (
    <Link
      href="/compte"
      className="ml-auto inline-flex h-9 items-center rounded-lg border border-brand px-3 text-sm font-medium whitespace-nowrap hover:bg-muted"
    >
      Se connecter
    </Link>
  );
}

/** Header badge: who is signed in, with a menu to the account pages and sign out. */
export async function AccountIndicator() {
  let accounts: { name: string; avatar?: string }[];
  let via: string | null = null;
  let display: string | null = null;
  if (hasDatabase()) {
    const a = await currentAccount();
    if (!a) return <SignInLink />;
    accounts = a.mine.map((g) => ({ name: g.name, avatar: g.avatar ?? undefined }));
    via = { discord: "Discord", steam: "Steam", email: "e-mail" }[a.identities[0]?.provider ?? "steam"];
    display = a.user.name;
  } else {
    const session = await readSession();
    accounts = [...session.steam.map((s) => ({ name: s.name, avatar: s.avatar })), ...session.manual.map((m) => ({ name: m.name }))];
    if (accounts.length === 0) return <SignInLink />;
  }
  const first = accounts[0] ?? { name: display ?? "Moi" };
  const others = Math.max(0, accounts.length - 1);

  return (
    <DismissibleDetails className="group relative ml-auto">
      <summary
        className="flex h-9 cursor-pointer list-none items-center gap-2 border border-foreground bg-card pr-2 pl-1 text-sm shadow-[2px_2px_0_var(--mustard)] [&::-webkit-details-marker]:hidden"
        aria-label={`Connecté : ${first.name}. Ouvrir le menu du compte`}
      >
        {first.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={first.avatar} alt="" width={28} height={28} className="size-7 [image-rendering:pixelated]" />
        ) : (
          <span className="grid size-7 place-items-center rounded-full bg-brand font-pixel text-xs text-on-brand">{first.name.slice(0, 1).toUpperCase()}</span>
        )}
        <span className="flex flex-col leading-none">
          <span className="flex items-center gap-1 font-pixel text-[9px] uppercase text-success">
            <span className="inline-block size-1.5 bg-success" aria-hidden />
            Connecté
          </span>
          <span className="max-w-28 truncate font-medium sm:max-w-40">
            {first.name}
            {others > 0 && <span className="text-muted-foreground"> +{others}</span>}
          </span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-56 border border-foreground bg-card py-1 text-sm shadow-[4px_4px_0_var(--shadow-hard)]">
        <p className="border-b border-border px-3 pt-1 pb-2 text-xs text-muted-foreground">
          {via && <span className="block">Connecté avec {via}</span>}
          {first.name} · {accounts.length} compte{accounts.length > 1 ? "s" : ""} relié{accounts.length > 1 ? "s" : ""}
        </p>
        <Link href="/compte" className="block px-3 py-2 hover:bg-muted">
          Mes comptes de jeu
        </Link>
        {hasDatabase() && (
          <Link href="/compte#favoris" className="block px-3 py-2 hover:bg-muted">
            Comptes favoris
          </Link>
        )}
        <Link href="/aoe4/partie-en-cours" className="block px-3 py-2 hover:bg-muted">
          Partie en cours
        </Link>
        <Link href="/aoe4/historique" className="block px-3 py-2 hover:bg-muted">
          Historique de classement
        </Link>
        <Link href="/aoe4/progression" className="block px-3 py-2 hover:bg-muted">
          Coach et objectifs
        </Link>
        <form action={signOut} className="border-t border-border">
          <button type="submit" className="w-full px-3 py-2 text-left text-danger hover:bg-muted">
            Se déconnecter
          </button>
        </form>
      </div>
    </DismissibleDetails>
  );
}
