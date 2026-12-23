import { LogIn } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { readSession } from "@/core/auth/cookies";
import { currentAccount } from "@/core/account/current";
import { getDb, hasDatabase } from "@/core/db";
import { signOut } from "@/app/[locale]/compte/actions";
import { Suspense } from "react";
import { getPlayer } from "@/games/aoe4/aoe4world/client";
import { rankLevelLabel } from "@/games/aoe4/aoe4world/stats";
import { isPausedGame } from "@/core/site/features";
import { platform, type PlatformId } from "@/core/account/platforms";
import { DismissibleDetails } from "./dismissible-details";
import { GameTile } from "./game-tile";
import { CoinBalance } from "./coin-balance";
import { wallet } from "@/core/predictions/store";

type MenuRow = { key: string; game: string; name: string; href?: string; aoe4Id?: number; platform?: PlatformId | null };

/** Solo rank and rating of an AoE IV account: loaded after the menu is there, never in its way. */
async function MenuRank({ id }: { id: number }) {
  const modes = await getPlayer(id).then((p) => p.modes).catch(() => undefined);
  // Solo first, then team, then whatever ladder the player has a rating in.
  const m = modes?.rm_solo?.rating ? modes.rm_solo : modes?.rm_team?.rating ? modes.rm_team : Object.values(modes ?? {}).find((x) => x?.rating);
  if (!m?.rating) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className="text-xs whitespace-nowrap text-muted-foreground">
      {rankLevelLabel(m.rank_level)} <b className="font-mono font-semibold text-foreground tabular-nums">{m.rating}</b>
    </span>
  );
}

/** "My accounts" in the profile menu: one line per account, with the game's icon and its rank. */
async function MenuAccounts({ rows }: { rows: MenuRow[] }) {
  const t = await getTranslations("AccountsSummary");
  return (
    <ul aria-label={t("title")} className="max-h-72 overflow-y-auto border-b border-border py-1">
      {rows.map((r) => (
        <li key={r.key}>
          <Link href={r.href ?? "/compte"} className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 hover:bg-muted">
            <GameTile game={r.game} className="size-7 shrink-0 rounded-lg" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{platform(r.platform)?.name}</span>
            </span>
            {r.aoe4Id ? (
              <Suspense fallback={<span className="text-xs text-muted-foreground">…</span>}>
                <MenuRank id={r.aoe4Id} />
              </Suspense>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Signed-out header link. Also the fallback while the session cookie is read. */
export function SignInLink() {
  const t = useTranslations("AccountMenu");
  return (
    <Link
      href="/compte"
      aria-label={t("signIn")}
      className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-brand px-2.5 text-sm font-medium whitespace-nowrap hover:bg-muted sm:px-3"
    >
      {/* Icon only on phones, so the search, the profile and the settings fit on one line. */}
      <LogIn className="size-4 sm:hidden" aria-hidden />
      <span className="max-sm:sr-only">{t("signIn")}</span>
    </Link>
  );
}

/**
 * Holds the account's place while the session is read (cookie, then database).
 * Neutral on purpose: showing "Se connecter" here made signed-in players look signed out
 * for a moment on every language switch or slow page.
 */
export function AccountSlot() {
  return <span aria-hidden className="ml-auto inline-block h-9 w-9 shrink-0 animate-pulse rounded-full bg-muted" />;
}

/**
 * Header badge: who is signed in, with a menu to the account pages and sign out. Only what is valid
 * for every game (Martin, 06/12): the live game, rating history and goals live in the game's "Mon profil".
 */
export async function AccountIndicator() {
  const t = await getTranslations("AccountMenu");
  let accounts: { name: string; avatar?: string }[];
  let via: string | null = null;
  let display: string | null = null;
  const rows: MenuRow[] = [];
  let coins: { balance: number; pending: number } | null = null;
  if (hasDatabase()) {
    const a = await currentAccount();
    if (!a) return <SignInLink />;
    accounts = a.mine.map((g) => ({ name: g.name, avatar: g.avatar ?? undefined }));
    via = { discord: "Discord", steam: "Steam", email: t("email") }[a.identities[0]?.provider ?? "steam"];
    display = a.user.name;
    const db = await getDb();
    coins = db ? await wallet(db, a.user.id).catch(() => null) : null;
    for (const g of a.mine.filter((x) => !isPausedGame(x.game))) rows.push({ key: `${g.game}-${g.profileId}`, game: g.game, name: g.name, href: `/${g.game}/joueurs/${g.profileId}`, aoe4Id: g.game === "aoe4" ? g.profileId : undefined, platform: g.platform ?? "steam" });
    for (const p of a.platforms) for (const game of p.platform === "battlenet" ? ["sc2", "wow"] : p.platform === "riot" ? ["lol", "tft"] : []) if (!isPausedGame(game)) rows.push({ key: `${p.platform}-${game}-${p.externalId}`, game, name: p.label, platform: p.platform });
  } else {
    const session = await readSession();
    accounts = [...session.steam.map((s) => ({ name: s.name, avatar: s.avatar })), ...session.manual.map((m) => ({ name: m.name }))];
    if (accounts.length === 0) return <SignInLink />;
  }
  const first = accounts[0] ?? { name: display ?? t("me") };
  const others = Math.max(0, accounts.length - 1);

  const menu = (
    <DismissibleDetails className="group relative ml-auto">
      <summary
        className="relative flex cursor-pointer list-none rounded-full transition-transform hover:scale-105 [&::-webkit-details-marker]:hidden"
        aria-label={t("open", { name: first.name, others })}
        title={first.name}
      >
        {first.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={first.avatar} alt="" width={38} height={38} className="size-[38px] rounded-full object-cover" />
        ) : (
          <span className="grid size-[38px] place-items-center rounded-full bg-brand font-extrabold text-on-brand">
            {first.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        {/* Signed in: a teal dot. */}
        <span aria-hidden className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-background bg-teal shadow-[0_0_8px_var(--teal)]" />
      </summary>
      <div className="absolute right-0 z-[var(--z-menu)] mt-2 w-72 animate-in overflow-hidden rounded-xl border border-border bg-popover p-1 text-sm shadow-xl fade-in slide-in-from-top-1 duration-150">
        <p className="border-b border-border px-3 pt-1 pb-2 text-xs text-muted-foreground">
          {via && <span className="block">{t("via", { provider: via })}</span>}
          {/* The accounts by name (Martin, 06/12), not a count. */}
          {rows.length === 0 && <span className="block truncate">{accounts.map((x) => x.name).join(" · ") || first.name}</span>}
        </p>
        {rows.length > 0 && <MenuAccounts rows={rows} />}
        <Link href="/compte" className="block rounded-lg px-3 py-2 hover:bg-muted">
          {t("myAccounts")}
        </Link>
        {hasDatabase() && (
          <Link href="/compte#favoris" className="block rounded-lg px-3 py-2 hover:bg-muted">
            {t("favorites")}
          </Link>
        )}
        <form action={signOut} className="mt-1 border-t border-border pt-1">
          <button type="submit" className="w-full rounded-lg px-3 py-2 text-left text-danger hover:bg-muted">
            {t("signOut")}
          </button>
        </form>
      </div>
    </DismissibleDetails>
  );
  if (!coins) return menu;
  return (
    <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
      <CoinBalance key={`${coins.balance}-${coins.pending}`} initial={coins.balance} pending={coins.pending} />
      {menu}
    </div>
  );
}
