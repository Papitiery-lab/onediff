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
  tabs: [
    { label: "home", href: "/lol", exact: true, icon: "home" },
    { label: "myProfile", href: "/lol/joueurs", icon: "me", soon: !OPEN.riot },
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
        { href: "/pronostics", label: "predictions", desc: "predictionsDesc" },
      ],
    },
  ],
};

export function LolSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(completeNav(LOL_NAV), t)} />;
}
