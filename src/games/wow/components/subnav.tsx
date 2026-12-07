import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";
import { WOW_NAV } from "@/games/wow/nav";

export function WowSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(WOW_NAV, t)} />;
}
