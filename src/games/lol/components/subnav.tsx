import { useTranslations } from "next-intl";
import { GameTabs, type GameNav } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";

/** LoL: the tabs that have pages so far. */
/** Labels are keys of the "Nav" messages. */
export const LOL_NAV: GameNav = {
  game: "League of Legends",
  short: "LoL",
  colorClass: "text-game-lol-text",
  tabs: [
    { label: "home", href: "/lol", exact: true },
    {
      label: "meta",
      href: "/lol/tier-list",
      links: [
        { href: "/lol/tier-list", label: "tierList" },
        { href: "/lol/patchs", label: "patches" },
      ],
    },
    {
      label: "guides",
      href: "/lol/champions",
      links: [
        { href: "/lol/champions", label: "champions" },
        { href: "/lol/objets", label: "items" },
        { href: "/lol/runes", label: "runes" },
      ],
    },
    { label: "esport", href: "/lol/esport" },
    { label: "me", href: "/lol/joueurs" },
  ],
};

export function LolSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(LOL_NAV, t)} />;
}
