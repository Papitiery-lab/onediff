import { Suspense } from "react";
import { HomeDecor } from "@/components/common/home-decor";
import { WowSubnav } from "@/games/wow/components/subnav";

export default function WowLayout({ children }: LayoutProps<"/[locale]/wow">) {
  return (
    <>
      <HomeDecor sides />
      {/* The menu reads the address (Retail or Forever): outside Suspense a dynamic page cannot be prerendered. */}
      <Suspense fallback={null}>
        <WowSubnav />
      </Suspense>
      {children}
    </>
  );
}
