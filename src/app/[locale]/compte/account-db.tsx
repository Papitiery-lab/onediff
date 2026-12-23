import { isPausedGame } from "@/core/site/features";
import { Link } from "@/i18n/navigation";
import { ArrowRight, BadgeCheck, Check, CircleHelp, Globe, LogOut, Plus, Star } from "lucide-react";
import { RemoveButton } from "@/components/common/remove-button";
import { Autocomplete } from "@/components/common/autocomplete";
import { currentAccount } from "@/core/account/current";
import type { GameAccount, Identity, PlatformAccount, Provider } from "@/core/account/store";
import { platform, PLATFORMS } from "@/core/account/platforms";
import { OPEN } from "@/core/site/features";
import { parseRiotId, riotIdSlug } from "@/games/lol/riot/regions";
import { getDb } from "@/core/db";
import { discordConfigured } from "@/core/auth/discord";
import { emailConfigured } from "@/core/auth/email";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { hasPassword } from "@/core/account/credentials";
import { LevelsSummary } from "./levels-summary";
import { Suspense } from "react";
import { ScrollRow } from "@/components/common/scroll-row";
import { PasswordSignIn, ProfileSecurity } from "./password-forms";
import { addManualAccount, removeLinkedAccount, removeSignInMethod, sendEmailLink, signOut, unlinkPlatformAccount, addRiotId, togglePublicProfile } from "./actions";


function SignInButtons({ linking }: { linking: boolean }) {
  const t = useTranslations("Account");
  const cls = "inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:border-info hover:bg-muted";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler that redirects to the provider */}
        <a href="/connexion/steam" className={linking ? cls : "inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press"}>
          {linking ? t("linkSteam") : t("continueSteam")}
        </a>
        {discordConfigured() && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- route handler that redirects to the provider
          <a href="/connexion/discord" className={cls}>
            {linking ? t("linkDiscord") : t("continueDiscord")}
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
            aria-label={t("emailLabel")}
            placeholder={t("emailPlaceholder")}
            className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
          />
          <button className={cls}>{linking ? t("addEmail") : t("getLink")}</button>
        </form>
      )}
    </div>
  );
}

function AccountRow({ a }: { a: GameAccount }) {
  const t = useTranslations("Account");
  return (
    <div data-removable className="flex items-center gap-3 py-2.5">
      {a.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.avatar} alt="" width={32} height={32} className="size-8 rounded-lg" />
      ) : (
        <span className="grid size-8 place-items-center rounded-lg bg-brand/15 text-sm font-semibold text-brand-text">{a.name.slice(0, 1).toUpperCase()}</span>
      )}
      <div className="min-w-0 flex-1">
        <Link href={`/${a.game}/joueurs/${a.profileId}`} className="font-medium hover:text-brand-text">
          {a.name}
        </Link>
        {a.kind === "mine" && (
          <span className={`flex items-center gap-1 text-xs ${a.verified ? "text-success" : "text-muted-foreground"}`}>
            {a.verified ? <BadgeCheck className="size-3.5" /> : <CircleHelp className="size-3.5" />}
            {a.verified
              ? t("verifiedBy", { platform: platform(a.platform)?.name ?? "Steam" })
              : a.platform
                ? t("unverifiedOn", { platform: platform(a.platform)?.name ?? a.platform })
                : t("unverified")}
          </span>
        )}
        {/* A verified own AoE IV profile can be opened to search engines (Martin, 15/12). */}
        {a.kind === "mine" && a.verified && a.game === "aoe4" && (
          <form action={togglePublicProfile} className="mt-1">
            <input type="hidden" name="profileId" value={a.profileId} />
            <input type="hidden" name="public" value={a.publicProfile ? "0" : "1"} />
            <button
              type="submit"
              role="switch"
              aria-checked={!!a.publicProfile}
              title={t("publicProfileHelp")}
              className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
            >
              <span className={`relative inline-block h-4 w-7 rounded-full transition-colors ${a.publicProfile ? "bg-success" : "bg-muted-foreground/40"}`}>
                <span className={`absolute top-0.5 size-3 rounded-full bg-white transition-all ${a.publicProfile ? "left-3.5" : "left-0.5"}`} />
              </span>
              <Globe className="size-3.5" aria-hidden />
              {a.publicProfile ? t("publicProfileOn") : t("publicProfileOff")}
            </button>
          </form>
        )}
      </div>
      <form action={removeLinkedAccount}>
        <input type="hidden" name="profileId" value={a.profileId} />
        <input type="hidden" name="game" value={a.game} />
        <RemoveButton label={t("remove", { name: a.name })} done={t("removed", { name: a.name })} />
      </form>
    </div>
  );
}

function AddProfile({ type, placeholder }: { type: "mien" | "favori"; placeholder: string }) {
  const t = useTranslations("Account");
  return (
    <form id={type === "mien" ? "ajout-profil" : undefined} action={addManualAccount} className="flex max-w-xl scroll-mt-24 flex-wrap gap-2 pt-2">
      <input type="hidden" name="type" value={type} />
      {type === "mien" && <input type="hidden" name="plateforme" value="xbox" />}
      <Autocomplete
        source="joueurs-aoe4"
        quick={false}
        name="profil"
        pick="submit"
        firstOnEnter
        type="text"
        label={placeholder}
        placeholder={placeholder}
        className="min-w-0 flex-1"
        inputClassName="h-10 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-lg border border-border px-4 text-sm hover:border-info hover:bg-muted">{t("add")}</button>
    </form>
  );
}

/** Accounts that are not an aoe4world profile (BattleTags, Riot IDs), in the same rows as the game accounts. */
function PlatformRow({ x, href, soon }: { x: PlatformAccount; href?: string; soon?: boolean }) {
  const t = useTranslations("Account");
  const p = platform(x.platform);
  return (
    <div data-removable className="flex items-center gap-3 py-2.5">
      <span className="grid size-8 place-items-center rounded-lg bg-brand/15 text-sm font-semibold text-brand-text">{x.label.slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        {href ? (
          <Link href={href} className="font-medium hover:text-brand-text hover:underline">
            {x.label}
          </Link>
        ) : (
          <span className="font-medium">{x.label}</span>
        )}
        {soon && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{t("soon")}</span>}
        <span className={`flex items-center gap-1 text-xs ${x.verified ? "text-success" : "text-muted-foreground"}`}>
          {x.verified ? <BadgeCheck className="size-3.5" /> : <CircleHelp className="size-3.5" />}
          {x.verified ? t("verifiedBy", { platform: p?.name ?? x.platform }) : t("unverifiedOn", { platform: p?.name ?? x.platform })}
        </span>
      </div>
      <form action={unlinkPlatformAccount}>
        <input type="hidden" name="platform" value={x.platform} />
        <input type="hidden" name="externalId" value={x.externalId} />
        <RemoveButton label={t("remove", { name: x.label })} done={t("removed", { name: x.label })} />
      </form>
    </div>
  );
}

function GameGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
      <div className="divide-y divide-border rounded-xl border border-border bg-card px-4">{children}</div>
    </div>
  );
}

/** Profile of a typed Riot ID (EUW unless looked up elsewhere), for LoL or TFT. */
function riotLink(game: "lol" | "tft", x: PlatformAccount) {
  const id = parseRiotId(x.label);
  return id ? `/${game}/joueurs/euw1/${riotIdSlug(id.gameName, id.tagLine)}` : undefined;
}

function AddRiotId() {
  const t = useTranslations("Account");
  return (
    <form id="ajout-riot" action={addRiotId} className="flex max-w-xl scroll-mt-24 flex-wrap gap-2 pt-2">
      <input
        name="riot"
        required
        maxLength={22}
        autoComplete="off"
        aria-label={t("riotLabel")}
        placeholder={t("riotPlaceholder")}
        className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-lg border border-border px-4 text-sm hover:border-info hover:bg-muted">{t("add")}</button>
    </form>
  );
}

/**
 * Every platform a player can link, in one row: Steam signs in and verifies, Xbox is added
 * by hand (aoe4world profile), the others say "Bientôt" until their game or key is ready.
 */
function Platforms({ identities, mine, linked: accounts }: { identities: Identity[]; mine: GameAccount[]; linked: PlatformAccount[] }) {
  const t = useTranslations("Account");
  const pill = "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors";
  return (
    <ul aria-label={t("platforms")} className="flex flex-wrap gap-2">
      {PLATFORMS.map((p) => {
        const dot = <span aria-hidden className="size-2.5 rounded-full" style={{ background: p.color }} />;
        const linked =
          p.id === "steam" ? identities.some((i) => i.provider === "steam") : mine.some((g) => g.platform === p.id) || accounts.some((x) => x.platform === p.id);
        if (p.status === "soon") {
          return (
            <li key={p.id} className={`${pill} border-border text-muted-foreground`}>
              {dot} {p.name} <span className="text-xs">{t("platformSoon")}</span>
            </li>
          );
        }
        const href = p.id === "steam" ? "/connexion/steam" : p.id === "battlenet" ? "/connexion/battlenet" : p.id === "riot" ? "#ajout-riot" : "#ajout-profil";
        // Battle.net can be linked again for another BattleTag; Riot IDs are typed below, several allowed.
        const several = p.id === "battlenet" || p.id === "riot";
        const action = linked && !several ? (
          <span className="inline-flex items-center gap-1 text-xs text-success">
            <Check className="size-3.5" /> {t("platformLinked")}
          </span>
        ) : linked ? (
          <span className="inline-flex items-center gap-1 text-xs text-success">
            <Check className="size-3.5" /> {t("platformAnother")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-info-text">
            <Plus className="size-3.5" /> {p.status === "manual" ? t("platformManual") : t("platformLink")}
          </span>
        );
        return (
          <li key={p.id}>
            <a href={href} className={`${pill} border-info/40 bg-info-surface hover:border-info`}>
              {dot} {p.name} {action}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** "Mon compte" once the site has a database: a 1DIFF account, its sign-in methods, own accounts and favorites. */
export async function AccountWithDb() {
  const t = await getTranslations("Account");
  const providers: Record<Provider, string> = { discord: "Discord", steam: "Steam", email: t("providerEmail") };
  const a = await currentAccount();
  if (!a) {
    return (
      <section className="space-y-6">
        <p className="max-w-xl text-muted-foreground">{t("dbIntro")}</p>
        <SignInButtons linking={false} />
        <PasswordSignIn canMail={emailConfigured()} />
      </section>
    );
  }
  // Games on pause (PAUSED_GAMES) are hidden here, not deleted: their accounts come back when the game is switched on again.
  const mine = a.mine.filter((g) => !isPausedGame(g.game));
  const favorites = a.favorites.filter((g) => !isPausedGame(g.game));
  const ids = mine.map((g) => g.profileId);
  const riotIds = a.platforms.filter((x) => x.platform === "riot");
  const otherPlatforms = a.platforms.filter((x) => x.platform !== "riot");
  const db = await getDb();
  const pw = db ? await hasPassword(db, a.user.id) : false;
  const groups = [
    { id: "profil", label: t("groupProfile") },
    { id: "connexion", label: t("groupSecurity") },
    { id: "comptes-jeu", label: t("groupGames") },
    { id: "preferences", label: t("groupPrefs") },
  ];
  return (
    <div className="lg:grid lg:grid-cols-[13rem_1fr] lg:gap-10">
      {/* Table of contents: sticky under the header on phones (sideways row), a column on the left on desktop. */}
      <nav aria-label={t("toc")} className="sticky top-[var(--header-h)] z-20 -mx-4 mb-6 border-b border-border bg-background px-4 lg:top-[calc(var(--header-h)+1rem)] lg:mx-0 lg:mb-0 lg:self-start lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none">
        <ScrollRow className="flex gap-1 overflow-x-auto py-2 lg:flex-col lg:overflow-visible lg:py-0">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground">
              {g.label}
            </a>
          ))}
        </ScrollRow>
      </nav>
      <div className="min-w-0 space-y-12">
      <section id="profil" aria-labelledby="profil-titre" className="scroll-mt-40 space-y-6">
        <h2 id="profil-titre" className="border-b border-border pb-2 text-2xl font-bold">{t("groupProfile")}</h2>
      <p className="text-muted-foreground">
        {t.rich("signedInAs", { name: a.user.name, b: (chunks) => <span className="font-medium text-foreground">{chunks}</span> })}
      </p>

      <Suspense fallback={<p className="animate-pulse text-sm text-muted-foreground">…</p>}>
        <LevelsSummary account={a} />
      </Suspense>

      </section>
      <section id="connexion" aria-labelledby="connexion-titre" className="scroll-mt-40 space-y-6">
        <h2 id="connexion-titre" className="border-b border-border pb-2 text-2xl font-bold">{t("groupSecurity")}</h2>
      <ProfileSecurity username={a.user.username} hasPassword={pw} hasEmail={a.identities.some((i) => i.provider === "email")} />

      <section className="space-y-3">
        <h3 className="text-xl font-bold">{t("signIn")}</h3>
        <p className="text-sm text-muted-foreground">{t("signInMethods")}</p>
        <ul className="divide-y divide-border border-y border-border text-sm">
          {a.identities.map((i) => (
            <li key={`${i.provider}:${i.subject}`} data-removable className="flex items-center gap-3 py-2.5">
              <span className="w-20 font-pixel text-xs uppercase text-muted-foreground">{providers[i.provider]}</span>
              <span className="flex-1 truncate">{i.label}</span>
              {a.identities.length > 1 && (
                <form action={removeSignInMethod}>
                  <input type="hidden" name="provider" value={i.provider} />
                  <input type="hidden" name="subject" value={i.subject} />
                  <RemoveButton label={t("remove", { name: `${providers[i.provider]} ${i.label}` })} done={t("removed", { name: providers[i.provider] })} />
                </form>
              )}
            </li>
          ))}
        </ul>
        <SignInButtons linking />
        <p className="text-xs text-muted-foreground">{t("steamLinkHint")}</p>
      </section>

      </section>
      <section id="comptes-jeu" aria-labelledby="comptes-jeu-titre" className="scroll-mt-40 space-y-6">
        <h2 id="comptes-jeu-titre" className="border-b border-border pb-2 text-2xl font-bold">{t("groupGames")}</h2>
      <section id="mes-comptes" className="scroll-mt-24 space-y-3">
        <h3 className="text-xl font-bold">{t("myAccounts")}</h3>
        <Platforms identities={a.identities} mine={a.mine} linked={a.platforms} />
        {mine.length === 0 && a.platforms.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noAccounts")}</p>
        ) : (
          // One block per game: cumulative stats only under AoE IV; LoL and TFT each open their own profile.
          <div className="space-y-5">
            {mine.length > 0 && (
              <div className="space-y-1.5">
                <GameGroup title="Age of Empires IV">
                  {mine.map((g) => <AccountRow key={`${g.game}-${g.profileId}`} a={g} />)}
                </GameGroup>
                <p className="text-xs text-muted-foreground">{t("publicProfileHelp")}</p>
                <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <Link href={`/aoe4/comptes?ids=${ids.join(",")}`} className="inline-flex items-center gap-1 text-brand-text hover:underline">
                    {t("stats")} <ArrowRight className="size-4" />
                  </Link>
                  <Link href="/aoe4/historique" className="inline-flex items-center gap-1 text-brand-text hover:underline">
                    {t("rankHistory")} <ArrowRight className="size-4" />
                  </Link>
                </p>
              </div>
            )}
            {riotIds.length > 0 && (
              <div className="space-y-1.5">
                <GameGroup title="League of Legends">
                  {riotIds.map((x) => <PlatformRow key={`lol-${x.externalId}`} x={x} href={riotLink("lol", x)} />)}
                </GameGroup>
                <p className="text-sm">
                  <Link href="/lol/comptes" className="inline-flex items-center gap-1 text-brand-text hover:underline">
                    {t("lolStats")} <ArrowRight className="size-4" />
                  </Link>
                </p>
              </div>
            )}
            {riotIds.length > 0 && !isPausedGame("tft") && (
              <GameGroup title="Teamfight Tactics">
                {riotIds.map((x) => <PlatformRow key={`tft-${x.externalId}`} x={x} soon={!OPEN.tftPlayers} href={OPEN.tftPlayers ? riotLink("tft", x) : undefined} />)}
              </GameGroup>
            )}
            {otherPlatforms.length > 0 && (
              <GameGroup title={t("otherAccounts")}>
                {otherPlatforms.map((x) => <PlatformRow key={`${x.platform}-${x.externalId}`} x={x} />)}
              </GameGroup>
            )}
          </div>
        )}
        <AddProfile type="mien" placeholder={t("manualPlaceholder")} />
        <AddRiotId />
        <p className="text-xs text-muted-foreground">{t("severalHint")}</p>
      </section>

      <section className="space-y-3">
        <h3 id="favoris" className="scroll-mt-40 text-xl font-bold">{t("favorites")}</h3>
        {favorites.length === 0 ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Star className="size-4" /> {t("noFavorites")}
          </p>
        ) : (
          <div className="divide-y divide-border border-y border-border">{favorites.map((g) => <AccountRow key={`${g.game}-${g.profileId}`} a={g} />)}</div>
        )}
        <AddProfile type="favori" placeholder={t("favoritePlaceholder")} />
      </section>

      </section>
      <section id="preferences" aria-labelledby="preferences-titre" className="scroll-mt-40 space-y-6">
        <h2 id="preferences-titre" className="border-b border-border pb-2 text-2xl font-bold">{t("groupPrefs")}</h2>
      <form action={signOut}>
        <button className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <LogOut className="size-4" /> {t("signOut")}
        </button>
      </form>
      </section>
      </div>
    </div>
  );
}
