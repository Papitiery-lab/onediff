import { GameHalo } from "@/components/common/game-halo";
import { HomeDecor, OneSticker } from "@/components/common/home-decor";
import { HomeScene, type Scene } from "@/components/common/home-scene";
import { seoPage } from "@/core/site/seo";
import { siteUrl } from "@/core/site/url";
import { Link } from "@/i18n/navigation";
import { HomeSearch } from "./home-search";
import { cn } from "@/lib/utils";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { io } from "next/cache";
import { requestTime } from "@/esport/components/format";
import { ScrollRow } from "@/components/common/scroll-row";
import { GameTile } from "@/components/common/game-tile";
import { DOOR_PAGES, playerDoors, visitorDoors, type Door, type DoorGame } from "./home-doors";
import { readSession } from "@/core/auth/cookies";
import { profileIds } from "@/core/auth/session";
import { currentAccount } from "@/core/account/current";
import { hasDatabase } from "@/core/db";
import { isPausedGame } from "@/core/site/features";
import { myProfiles } from "@/games/aoe4/my-profiles";
import { mergeGames } from "@/games/aoe4/aoe4world/accounts";
import { getPlayerGames } from "@/games/aoe4/aoe4world/client";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";

type Game = {
  name: string;
  href: string;
  /** What the player finds there, said on the tile instead of a vague "Open" (UI/UX review, 13/12). Key of Home.tags. */
  tag: "aoe4" | "dow4" | "sc2" | "pokemon" | "hots" | "lol" | "tft" | "wow" | "forever" | "dofus";
  /** Our own pixel illustration (see home-scene.tsx). */
  scene: Scene;
  /** Open, but without player data yet (LoL waits for its Riot key): marked "Aperçu". */
  preview?: boolean;
};

const ALL_GAMES: Game[] = [
  { name: "Age of Empires IV", href: "/aoe4", tag: "aoe4", scene: { game: "aoe4", top: "#f6b52a", mid: "#c8401c" } },
  { name: "Dawn of War IV", href: "/dow4", tag: "dow4", scene: { game: "dow4", top: "#ff8a5c", mid: "#7a2a14" } },
  { name: "StarCraft II", href: "/sc2", tag: "sc2", scene: { game: "sc2", top: "#8fb8ff", mid: "#2b3f9e" } },
  { name: "Pokémon Champions", href: "/pokemon-champions", tag: "pokemon", scene: { game: "pokemon-champions", top: "#ffcb05", mid: "#3b5ba7" } },
  { name: "Heroes of the Storm", href: "/hots", tag: "hots", scene: { game: "hots", top: "#6fe3ef", mid: "#1b5f86" } },
  { name: "League of Legends", href: "/lol", tag: "lol", preview: true, scene: { game: "lol", top: "#4fd0ea", mid: "#1b5f86" } },
  { name: "Teamfight Tactics", href: "/tft", tag: "tft", preview: true, scene: { game: "tft", top: "#e8c46a", mid: "#0f4a5a" } },
  // Signed-in players only: a visitor lands on the page that offers to sign in (invite-gate).
  { name: "Dofus PvP", href: "/dofus", tag: "dofus", scene: { game: "dofus", top: "#ff6a55", mid: "#8f2415" } },
  { name: "World of Warcraft", href: "/wow", tag: "wow", scene: { game: "wow", top: "#7fb0ff", mid: "#1f3f8f" } },
  { name: "WoW Forever", href: "/wow/forever", tag: "forever", preview: true, scene: { game: "wow-forever", top: "#7fe0b8", mid: "#1f6f55" } },
];
const GAMES: Game[] = ALL_GAMES.filter((g) => !isPausedGame(g.tag));
// The games to come are not tiles any more (benchmark 06/12): one discreet row of links under the open games.

const ACCOUNTS = [
  { name: "Steam", color: "#66c0f4", href: "/connexion/steam" },
  { name: "Battle.net", color: "#3d8bff", href: "/connexion/battlenet" },
];

function Tile({ g, seed }: { g: Game; seed: number }) {
  const t = useTranslations("Home");
  return (
    <Link
      href={g.href}
      className={cn(
        "group relative flex h-[150px] flex-col justify-end overflow-hidden rounded-2xl border border-info/25 bg-[#2b160c] p-3.5 text-[#f7e8c8] sm:h-[240px] sm:p-[22px]",
        // Hover and focus: the tile lifts with the logo's stacked shadow.
        "lift-stack hover:border-info focus-visible:border-info focus-visible:outline-none",
        // Odd number of tiles on two columns: the last one takes the full width.
        "max-lg:last:odd:col-span-2",
      )}
    >
      <HomeScene scene={g.scene} seed={seed} />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-[#0a080e]/90" />
      <span className="absolute top-4 left-4 hidden max-w-[60%] truncate rounded-full bg-brand px-2.5 py-1 text-xs font-extrabold text-on-brand sm:block">{t(`tags.${g.tag}`)}</span>
      <span className="relative text-base leading-tight font-bold tracking-tight sm:text-[26px]">{g.name}</span>
      <span className="relative truncate text-xs opacity-80 sm:hidden">{t(`tags.${g.tag}`)}</span>
    </Link>
  );
}

export const generateMetadata = () => seoPage("home", "");

/**
 * Tells search engines the site's name, its other spellings (people type "one diff") and that it can be
 * searched (sitelinks search box). Organization gives Google the logo next to the name.
 */
function SiteJsonLd() {
  const base = siteUrl();
  const names = { name: "1DIFF", alternateName: ["OneDiff", "One Diff", "1 DIFF", "onediff.app"] };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        ...names,
        url: `${base}/`,
        inLanguage: ["fr", "en"],
        publisher: { "@id": `${base}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${base}/aoe4/recherche?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        ...names,
        url: `${base}/`,
        logo: `${base}/app-icons/icon-512.png`,
      },
    ],
  };
  // JSON.stringify output is safe inside a script tag once "<" is escaped.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export default async function Home() {
  const t = await getTranslations("Home");
  return (
    <>
      <span data-home hidden />
      <SiteJsonLd />
      <div className="relative isolate z-10 mx-auto flex w-full max-w-[980px] flex-col items-center pt-4 text-center sm:pt-10">
        <div aria-hidden className="pointer-events-none absolute inset-x-[calc(50%-50vw)] -top-28 bottom-[-4rem] -z-20 overflow-hidden">
          <GameHalo path="" />
        </div>
        <HomeDecor />
        <div className="no-bar mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/1diff-logo-jour.svg" alt="1DIFF" width={214} height={120} className="h-[96px] w-auto sm:h-[120px] dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width={214} height={120} className="hidden h-[96px] w-auto sm:h-[120px] dark:block" />
        </div>
        <h1 className="no-bar mb-2 max-w-[34ch] text-balance text-lg font-bold sm:text-2xl">{t("h1")}</h1>
        <p className="mb-8 text-base text-muted-foreground sm:text-lg">
          {t.rich("tagline", { b: (chunks) => <strong className="font-bold text-foreground">{chunks}</strong> })}
        </p>
        <div className="w-full text-left">
          <HomeSearch />
        </div>
        <Suspense fallback={null}>
          <DoorsForPlayer />
        </Suspense>
      </div>

      <section aria-label={t("games")} className="relative left-1/2 mt-24 grid w-[min(1180px,94vw)] -translate-x-1/2 grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        {GAMES.map((g, i) => (
          <Tile key={g.name} g={g} seed={17 + i * 31} />
        ))}
      </section>

      <section aria-labelledby="what-1diff" className="mx-auto mt-16 w-full max-w-[980px] px-1">
        <h2 id="what-1diff" className="mb-4 text-xl font-bold">{t("what.title")}</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {(["a", "b", "c"] as const).map((k) => (
            <li key={k} className="rounded-xl border border-border p-4">
              <h3 className="mb-1 font-semibold">{t(`what.${k}.t`)}</h3>
              <p className="text-sm text-muted-foreground">{t(`what.${k}.d`)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground italic">{t("what.example")}</p>
      </section>

      <Suspense fallback={null}>
        <AccountsBanner />
      </Suspense>
    </>
  );
}

/** Signed in with at least one account (any game with a database, AoE IV accounts from the cookie otherwise). */
async function signedIn(): Promise<boolean> {
  if (hasDatabase()) return Boolean(await currentAccount().catch(() => null));
  return profileIds(await readSession()).length > 0;
}

/** "Link your accounts": only for someone who has not done it yet (UI/UX review, 13/12). */
async function AccountsBanner() {
  if (await signedIn()) return null;
  const t = await getTranslations("Home");
  return (
      <div className="relative left-1/2 mt-5 flex w-[min(1180px,94vw)] -translate-x-1/2 flex-wrap items-center gap-3.5 rounded-2xl border border-info/25 bg-info-surface px-[22px] py-[18px]">
        <p className="mr-auto flex items-center gap-3 text-[17px] font-bold">
          <OneSticker className="size-9 shrink-0 -rotate-6" />
          {t("accounts")}
        </p>
        {ACCOUNTS.map((a) => {
          const inner = (
            <>
              <i aria-hidden className="size-3 rounded-[3px]" style={{ background: a.color }} />
              {a.name}
            </>
          );
          const cls = "flex items-center gap-2.5 rounded-[10px] border border-border px-3.5 py-2.5 text-sm font-semibold";
          return a.href ? (
            <a key={a.name} href={a.href} className={cn(cls, "transition-colors hover:border-info")}>
              {inner}
            </a>
          ) : (
            <span key={a.name} className={cn(cls, "text-muted-foreground")}>
              {inner}
            </span>
          );
        })}
      </div>
  );
}

/** The shortcuts under the search: the player's own games when signed in, else a mix of open games (Martin, 14/12). */
async function DoorsForPlayer() {
  const a = hasDatabase() ? await currentAccount().catch(() => null) : null;
  const fromPlatforms = (a?.platforms ?? []).flatMap((p) => (p.platform === "battlenet" ? ["sc2", "wow"] : p.platform === "riot" ? ["lol", "tft"] : []));
  const linked = Array.from(new Set([...(a?.mine ?? []).map((g) => g.game), ...fromPlatforms])).filter((g): g is DoorGame => g in DOOR_PAGES && !isPausedGame(g));
  const ids = await myProfiles().catch(() => [] as number[]);
  if (linked.length === 0 && ids.length > 0) linked.push("aoe4");
  if (linked.length === 0) {
    await io();
    return <Doors doors={visitorDoors(Math.floor(requestTime() / 86_400_000))} />;
  }
  let last: string | null = null;
  if (linked[0] === "aoe4" && ids.length > 0) {
    const lists = await Promise.all(ids.slice(0, 3).map(async (id) => ({ account: id, games: (await getPlayerGames(id, { limit: 3 }).catch(() => ({ games: [] }))).games })));
    const g = mergeGames(lists).find((x) => x.me?.result === "win" || x.me?.result === "loss");
    last = g ? `/aoe4/joueurs/${g.account}/parties/${g.game.game_id}` : null;
  }
  return <Doors doors={playerDoors(linked, last)} />;
}

async function Doors({ doors }: { doors: Door[] }) {
  const t = await getTranslations("Home");
  const name = (g: DoorGame) => GAMES.find((x) => x.href === DOOR_PAGES[g].home)?.name ?? g;
  const label = (d: Door) => (d.kind === "meta" ? t("doors.meta", { game: name(d.game) }) : d.kind === "competition" ? t("doors.competition", { game: name(d.game) }) : d.kind === "lastGame" ? t("doors.lastGame") : t("doors.analyse", { game: name(d.game) }));
  return (
    <ScrollRow aria-label={t("doors.label")} className="mt-5 flex w-full gap-2.5 overflow-x-auto px-1 whitespace-nowrap [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:overflow-visible">
      {doors.map((d) => (
        <Link key={`${d.kind}-${d.href}`} href={d.href} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-info/40 bg-card/70 py-1 pr-4 pl-2 text-sm font-semibold transition-colors hover:border-info hover:text-info-text">
          <GameTile game={d.game} className="size-7 rounded-lg" />
          {label(d)} <ArrowRight className="size-4" aria-hidden />
        </Link>
      ))}
    </ScrollRow>
  );
}
