import { SoonPage } from "@/components/common/soon-page";
import { Suspense } from "react";
import { PvePvpToggle } from "@/games/wow/components/pve-pvp-toggle";
import { OPEN } from "@/core/site/features";

/** Waits for a key or for data: see src/core/site/features.ts. Set the switch to true and this page opens again. */
export default function Layout({ children }: LayoutProps<"/[locale]/wow/forever/meta">) {
  if (!OPEN.wowForever) return <SoonPage page="wowForeverMeta" home="/wow/forever" homeLabel="WoW Forever" />;
  return (
    <>
      <Suspense>
        <PvePvpToggle pve="/wow/forever/meta" pvp="/wow/forever/meta/pvp" />
      </Suspense>
      {children}
    </>
  );
}
