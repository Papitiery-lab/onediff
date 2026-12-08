import { SoonPage } from "@/components/common/soon-page";
import { OPEN } from "@/core/site/features";

/** Waits for a key or for data: see src/core/site/features.ts. Set the switch to true and this page opens again. */
export default function Layout({ children }: LayoutProps<"/[locale]/wow/guides/pvp">) {
  if (!OPEN.blizzard) return <SoonPage page="wowPvpGuides" home="/wow/guides" homeLabel="WoW" />;
  return children;
}
