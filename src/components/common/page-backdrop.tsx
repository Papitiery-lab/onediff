"use client";

import { Suspense } from "react";
import { usePathname } from "@/i18n/navigation";

// The homes have their own big hero (HeroBackdrop).
const HOMES = new Set(["/", "/aoe4", "/lol"]);

/**
 * The common page template (mockup « Gabarit commun à toutes les pages »), behind every page title:
 * a halo of the game's colour at the top right, and the small stacked "1" of the logo at the bottom
 * right, cut by the bottom edge. Hidden on phones, where the halo alone stays.
 */
function Backdrop() {
  const path = usePathname();
  if (HOMES.has(path)) return null;
  const lol = path.startsWith("/lol");
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-[calc(50%-50vw)] top-0 -z-10 h-[210px] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(40% 70% at 85% 0%, ${lol ? "rgb(42 167 201 / 0.22)" : "rgb(227 162 26 / 0.2)"} 0%, transparent 100%)`,
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/1diff-un-nuit.svg"
        alt=""
        width={198}
        height={250}
        className="page-one absolute right-[max(1rem,calc(50vw-34rem))] bottom-[-50px] h-[190px] w-auto max-md:hidden"
      />
    </div>
  );
}

export function PageBackdrop() {
  return (
    <Suspense fallback={null}>
      <Backdrop />
    </Suspense>
  );
}
