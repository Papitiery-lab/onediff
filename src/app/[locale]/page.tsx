import { GameHalo } from "@/components/common/game-halo";
import { HomeDecor, MiniOne, OneSticker } from "@/components/common/home-decor";
import { HomeScene, type Scene } from "@/components/common/home-scene";
import { seoPage } from "@/core/site/seo";
import { siteUrl } from "@/core/site/url";
import { Link } from "@/i18n/navigation";
import { HomeSearch } from "./home-search";
import { cn } from "@/lib/utils";
import { SOON_GAMES } from "@/games/soon/catalog";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";

type Game = {
  name: string;
  href: string;
  /** Our own pixel illustration (see home-scene.tsx). */
  scene: Scene;
  /** Open, but without player data yet (LoL waits for its Riot key): marked "Aperçu". */
  preview?: boolean;
};

const GAMES: Game[] = [
  { name: "Age of Empires IV", href: "/aoe4", scene: { game: "aoe4", top: "#f6b52a", mid: "#c8401c" } },
  { name: "League of Legends", href: "/lol", preview: true, scene: { game: "lol", top: "#4fd0ea", mid: "#1b5f86" } },
  { name: "StarCraft II", href: "/sc2", scene: { game: "sc2", top: "#8fb8ff", mid: "#2b3f9e" } },
  { name: "Pokémon Champions", href: "/pokemon-champions", scene: { game: "pokemon-champions", top: "#ffcb05", mid: "#3b5ba7" } },
  { name: "Teamfight Tactics", href: "/tft", preview: true, scene: { game: "tft", top: "#e8c46a", mid: "#0f4a5a" } },
  { name: "Heroes of the Storm", href: "/hots", scene: { game: "hots", top: "#6fe3ef", mid: "#1b5f86" } },
  { name: "World of Warcraft", href: "/wow", scene: { game: "wow", top: "#7fb0ff", mid: "#1f3f8f" } },
  { name: "WoW Forever", href: "/wow/forever", preview: true, scene: { game: "wow-forever", top: "#7fe0b8", mid: "#1f6f55" } },
];
// The games to come are not tiles any more (benchmark 06/12): one discreet row of links under the open games.

const ACCOUNTS = [
  { name: "Steam", color: "#66c0f4", href: "/connexion/steam" },
  { name: "Riot ID", color: "#ff4655" },
  { name: "Battle.net", color: "#3d8bff" },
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
      )}
    >
      <HomeScene scene={g.scene} seed={seed} />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-[#0a080e]/90" />
      <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-extrabold text-on-brand sm:top-4 sm:left-4 sm:px-2.5 sm:py-1 sm:text-[11px]">
        <MiniOne className="h-2.5 w-auto sm:h-3" />
        {g.preview ? t("preview") : t("open")}
      </span>
      <span className="relative text-base leading-tight font-bold tracking-tight sm:text-[26px]">{g.name}</span>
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
        <h1 className="no-bar mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/1diff-logo-jour.svg" alt="1DIFF" width={214} height={120} className="h-[96px] w-auto sm:h-[120px] dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/1diff-logo-nuit.svg" alt="1DIFF" width={214} height={120} className="hidden h-[96px] w-auto sm:h-[120px] dark:block" />
        </h1>
        <p className="mb-8 text-base text-muted-foreground sm:text-lg">
          {t.rich("tagline", { b: (chunks) => <strong className="font-bold text-foreground">{chunks}</strong> })}
        </p>
        <div className="w-full text-left">
          <HomeSearch />
        </div>
      </div>

      <section aria-label={t("games")} className="relative left-1/2 mt-24 grid w-[min(1180px,94vw)] -translate-x-1/2 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {GAMES.map((g, i) => (
          <Tile key={g.name} g={g} seed={17 + i * 31} />
        ))}
      </section>

      <nav aria-label={t("soonRow")} className="relative left-1/2 mt-5 flex w-[min(1180px,94vw)] -translate-x-1/2 flex-wrap items-center gap-2">
        <span className="mr-2 text-sm font-semibold text-muted-foreground">{t("soonRow")}</span>
        {SOON_GAMES.map((g) => (
          <Link
            key={g.id}
            href={`/${g.id}`}
            className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition-colors hover:border-info hover:text-foreground"
          >
            <i aria-hidden className="size-2.5 rounded-[2px]" style={{ background: g.glow }} />
            {g.name}
          </Link>
        ))}
        <span className="basis-full pt-1 text-xs text-muted-foreground">{t("soonHint")}</span>
      </nav>

      <div className="relative left-1/2 mt-7 flex w-[min(1180px,94vw)] -translate-x-1/2 flex-wrap items-center gap-3.5 rounded-2xl border border-info/25 bg-info-surface px-[22px] py-[18px]">
        <p className="mr-auto flex items-center gap-3 text-[17px] font-bold">
          <OneSticker className="size-9 shrink-0 -rotate-6" />
          {t("accounts")}
        </p>
        {ACCOUNTS.map((a) => {
          const inner = (
            <>
              <i aria-hidden className="size-3 rounded-[3px]" style={{ background: a.color }} />
              {a.name}
              {!a.href && <span className="text-xs font-medium text-muted-foreground">{t("soon")}</span>}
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
    </>
  );
}
