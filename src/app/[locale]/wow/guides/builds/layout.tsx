import { SoonPage } from "@/components/common/soon-page";
import { OPEN } from "@/core/site/features";

/** Waits for a key or for data: see src/core/site/features.ts. Set the switch to true and this page opens again. */
export default function Layout({ children }: LayoutProps<"/[locale]/wow/guides/builds">) {
  if (!OPEN.warcraftlogs) return <SoonPage page="wowBuilds" home="/wow/guides" homeLabel="WoW" />;
  return children;
}
