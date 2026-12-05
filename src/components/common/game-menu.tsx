"use client";

import { Link } from "@/i18n/navigation";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { DismissibleDetails } from "./dismissible-details";

/** The games of 1DIFF, in the header. Add a game here when its module opens. */
export const GAMES = [
  { href: "/aoe4", short: "AoE IV", name: "Age of Empires IV" },
  { href: "/lol", short: "LoL", name: "League of Legends" },
];

const LINK = "text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground";

/** Inline links from sm up (short names, full name on hover); a small menu on phones. */
export function GameMenu() {
  const t = useTranslations("GameMenu");
  return (
    <>
      <DismissibleDetails className="group relative sm:hidden">
        <summary className={`${LINK} flex cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden`}>
          {t("games")} <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="absolute top-full left-0 z-40 mt-2 min-w-48 rounded-xl border border-border bg-card py-1 shadow-[0_18px_48px_rgb(0_0_0/0.3)]">
          {GAMES.map((g) => (
            <li key={g.href}>
              <Link href={g.href} className="block px-3 py-2 text-sm hover:bg-muted">
                {g.name}
              </Link>
            </li>
          ))}
        </ul>
      </DismissibleDetails>
      {GAMES.map((g) => (
        <Link key={g.href} href={g.href} title={g.name} className={`${LINK} hidden sm:inline`}>
          {g.short}
        </Link>
      ))}
    </>
  );
}
