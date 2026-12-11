import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { completeNav, localizeNav } from "@/components/common/game-nav";
import { DOW4_NAV } from "@/games/dow4/nav";

export function Dow4Subnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(completeNav(DOW4_NAV), t)} />;
}
