"use client";

import Link from "next/link";
import { useRef } from "react";
import { ChevronDown } from "lucide-react";

/** The games of 1DIFF, in the header. Add a game here when its module opens. */
export const GAMES = [
  { href: "/aoe4", short: "AoE IV", name: "Age of Empires IV" },
  { href: "/lol", short: "LoL", name: "League of Legends" },
  { href: "/esport", short: "E-sport", name: "E-sport" },
];

const LINK = "text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground";

/** Inline links from sm up (short names, then full names from lg); a small menu on phones. */
export function GameMenu() {
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => menu.current?.removeAttribute("open");
  return (
    <>
      <details ref={menu} className="group relative sm:hidden">
        <summary className={`${LINK} flex cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden`}>
          Jeux <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="absolute top-full left-0 z-40 mt-2 min-w-48 border border-border bg-card py-1 shadow-[2px_2px_0_var(--mustard)]">
          {GAMES.map((g) => (
            <li key={g.href}>
              <Link href={g.href} onClick={close} className="block px-3 py-2 text-sm hover:bg-muted">
                {g.name}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      {GAMES.map((g) => (
        <Link key={g.href} href={g.href} className={`${LINK} hidden sm:inline`}>
          <span className="lg:hidden">{g.short}</span>
          <span className="hidden lg:inline">{g.name}</span>
        </Link>
      ))}
    </>
  );
}
