"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { GameTabs } from "@/components/common/game-tabs";
import { localizeNav } from "@/components/common/game-nav";
import { WOW_FOREVER_NAV, WOW_NAV } from "@/games/wow/nav";

/** The menu of WoW, or of WoW Forever when the page is under /wow/forever. */
export function WowSubnav() {
  const t = useTranslations("Nav");
  const path = usePathname();
  return <GameTabs nav={localizeNav(path.startsWith("/wow/forever") ? WOW_FOREVER_NAV : WOW_NAV, t)} />;
}
