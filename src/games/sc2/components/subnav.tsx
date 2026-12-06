import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";
import { SC2_NAV } from "@/games/sc2/nav";

export function Sc2Subnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(SC2_NAV, t)} />;
}
