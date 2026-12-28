import { OPEN } from "@/core/site/features";
import { useTranslations } from "next-intl";
import { GameTabs, type GameNav } from "@/components/common/game-tabs";
import { completeNav, localizeNav } from "@/components/common/game-nav";

/** LoL: the same six words as every game (Accueil, Mon profil, Méta, Apprendre, Outils, Compétition), for the tabs that have pages so far. */
/** Labels are keys of the "Nav" messages. */
export const LOL_NAV: GameNav = {
  game: "League of Legends",
  short: "LoL",
  colorClass: "text-game-lol-text",
  // Martin (12/12): no match-ups, maps, team compositions, tech tree, ELO history or best-games list for LoL.
  hide: ["matchups", "maps", "teams", "techTree", "eloHistory", "bestGames"],
  tabs: [
    { label: "home", href: "/lol", exact: true, icon: "home" },
    {
      label: "myProfile",
      // /lol/moi opens the player's own profile (first Riot ID of "Mon compte"), else the page to add one.
      href: "/lol/moi",
      icon: "me",
      soon: !OPEN.riot,
      mine: "/lol/joueurs/",
      also: ["/lol/comptes", "/lol/joueurs"],
      links: [
        { href: "/lol/moi/progression", label: "overview" },
        { href: "/lol/moi", label: "myGames" },
        { href: "/lol/moi/partie-en-cours", label: "liveGame" },
        { href: "/lol/moi/statistiques", label: "statistics" },
      ],
    },
    {
      label: "meta",
      href: "/lol/tier-list",
      icon: "meta",
      links: [
        { href: "/lol/tier-list", label: "tierList" },
      ],
    },
    {
      label: "learn",
      href: "/lol/champions",
      icon: "learn",
      links: [
        { href: "/lol/patchs", label: "patches" },
        { href: "/lol/champions", label: "champions", as: "encyclopedia" },
        { href: "/lol/champions?builds=1", label: "builds" },
        { href: "/lol/quel-champion", label: "lolChampionMatch", desc: "lolChampionMatchDesc", since: "2026-12-28" },
        { href: "/lol/objets", label: "items" },
        { href: "/lol/runes", label: "runes" },
        { href: "/lol/regarder", label: "watch" },
        { href: "/lol/videos", label: "videos" },
      ],
    },
    {
      label: "competition",
      href: "/lol/esport",
      icon: "competition",
      links: [
        { href: "/lol/esport", label: "tournaments", desc: "tournamentsDesc" },
        { href: "/lol/esport/joueurs", label: "proPlayers", desc: "proPlayersDesc" },
        { href: "/lol/tier-list?source=pro", label: "proTierList", desc: "proTierListDesc" },
        { href: "/pronostics?jeu=lol", label: "predictions", desc: "predictionsDesc" },
      ],
    },
  ],
};

export function LolSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(completeNav(LOL_NAV), t)} />;
}
