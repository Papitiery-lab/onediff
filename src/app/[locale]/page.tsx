import { GameHalo } from "@/components/common/game-halo";
import { HomeDecor, MiniOne, OneSticker } from "@/components/common/home-decor";
import { seoPage } from "@/core/site/seo";
import { siteUrl } from "@/core/site/url";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { HomeSearch } from "./home-search";
import { cn } from "@/lib/utils";
import { SOON_GAMES } from "@/games/soon/catalog";
import { getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";

type Game = {
  name: string;
  href?: string;
  /** Official art: Steam key art (Microsoft) or a Data Dragon splash (Riot). */
  art?: { src: string; position?: string };
  /** Short mark and glow color for the games still to come. */
  mark?: string;
  glow?: string;
  /** Not open yet: the tile leads to a home page marked "Bientôt". */
  soon?: boolean;
  /** Open, but without player data yet (LoL waits for its Riot key): marked "Aperçu". */
  preview?: boolean;
};

const GAMES: Game[] = [
  {
    name: "Age of Empires IV",
    href: "/aoe4",
    // Our own pixel illustration (Martin, 06/12: the Steam art looked poor next to LoL and SC2): the keep of the rail, large.
    art: { src: "/games/aoe4-1diff.svg", position: "70% 40%" },
  },
  { name: "League of Legends", href: "/lol", preview: true, art: { src: "/games/lol-jinx.jpg", position: "62% 30%" } },
  {
    name: "StarCraft II",
    href: "/sc2",
    art: {
      src: "https://blz-contentstack-images.akamaized.net/v3/assets/blt9c12f249ac15c7ec/bltbe2068a317e02d9f/6966bac0fb2fd910dbda4a26/og_image.webp",
      position: "50% 30%",
    },
  },
  {
    name: "Pokémon Champions",
    href: "/pokemon-champions",
    art: { src: "https://champions.pokemon.com/images/meta/share-fb.jpg", position: "50% 40%" },
  },
  {
    name: "Teamfight Tactics",
    href: "/tft",
    preview: true,
    art: {
      src: "https://cmsassets.rgpub.io/sanity/images/dsfx7636/news_live/2d4421dccbeccae802de94be809a4d8a19ce1859-1920x1080.jpg",
      position: "50% 35%",
    },
  },
];
// The games to come are not tiles any more (benchmark 06/12): one discreet row of links under the open games.

const ACCOUNTS = [
  { name: "Steam", color: "#66c0f4", href: "/connexion/steam" },
  { name: "Riot ID", color: "#ff4655" },
  { name: "Battle.net", color: "#3d8bff" },
];

/** `first`: one of the tiles at the top of the screen, whose picture is fetched before anything else. */
function Tile({ g, first = false }: { g: Game; first?: boolean }) {
  const t = useTranslations("Home");
  const body = (
    <>
      {g.art ? (
        <Image
          src={g.art.src}
          alt=""
          fill
          preload={first}
          sizes="(min-width: 640px) 590px, 94vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
          style={{ objectPosition: g.art.position }}
        />
      ) : (
        <>
          <span aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(circle at 85% 0%, ${g.glow}88, transparent 65%)` }} />
          <span aria-hidden className="absolute top-1.5 right-3 text-5xl font-extrabold sm:right-5 sm:text-8xl tracking-tighter opacity-15">
            {g.mark}
          </span>
        </>
      )}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-[#0a080e]/90" />
      <span
        className={cn(
          "absolute top-3 left-3 rounded-full px-2 py-0.5 text-[10px] font-extrabold sm:top-4 sm:left-4 sm:px-2.5 sm:py-1 sm:text-[11px]",
          "flex items-center gap-1",
          g.soon ? "bg-[#0a080e]/70 text-[#c9b498]" : "bg-brand text-on-brand",
        )}
      >
        {!g.soon && <MiniOne className="h-2.5 w-auto sm:h-3" />}
        {g.soon ? t("soon") : g.preview ? t("preview") : t("open")}
      </span>
      <span className="relative text-base leading-tight font-bold tracking-tight sm:text-[26px]">{g.name}</span>
    </>
  );
  const cls =
    "group relative flex h-[150px] flex-col justify-end overflow-hidden rounded-2xl border border-info/25 bg-[#111522] p-3.5 text-[#f7e8c8] sm:h-[260px] sm:p-[22px]";
  return g.href ? (
    <Link
      href={g.href}
      className={cn(
        cls,
        // Hover and focus: the tile lifts with the logo's stacked shadow.
        "lift-stack hover:border-info focus-visible:border-info focus-visible:outline-none",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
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

      <section aria-label={t("games")} className="relative left-1/2 mt-24 grid w-[min(1180px,94vw)] -translate-x-1/2 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {GAMES.map((g, i) => (
          <Tile key={g.name} g={g} first={i < 2} />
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
