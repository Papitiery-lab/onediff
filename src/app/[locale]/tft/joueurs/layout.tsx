import { SoonPage } from "@/components/common/soon-page";
import { OPEN } from "@/core/site/features";

/** Waits for a key or for data: see src/core/site/features.ts. Set the switch to true and this page opens again. */
export default function Layout({ children }: LayoutProps<"/[locale]/tft/joueurs">) {
  if (!OPEN.tftPlayers) return <SoonPage page="tftPlayers" home="/tft" homeLabel="TFT" />;
  return children;
}
