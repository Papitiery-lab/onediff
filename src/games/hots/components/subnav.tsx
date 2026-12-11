import { useTranslations } from "next-intl";
import { GameTabs } from "@/components/common/game-tabs";
import { completeNav, localizeNav } from "@/components/common/game-nav";
import { HOTS_NAV } from "@/games/hots/nav";

export function HotsSubnav() {
  const t = useTranslations("Nav");
  return <GameTabs nav={localizeNav(completeNav(HOTS_NAV), t)} />;
}
