import { Suspense } from "react";
import { HomeOnlyDecor } from "@/components/common/page-backdrop";
import { WowSubnav } from "@/games/wow/components/subnav";

export default function WowLayout({ children }: LayoutProps<"/[locale]/wow">) {
  return (
    <>
      <HomeOnlyDecor />
      {/* The menu reads the address (Retail or Forever): outside Suspense a dynamic page cannot be prerendered. */}
      <Suspense fallback={null}>
        <WowSubnav />
      </Suspense>
      {children}
    </>
  );
}
