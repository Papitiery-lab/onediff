"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/aoe4", label: "Vue d'ensemble", exact: true },
  { href: "/aoe4/recherche", label: "Joueurs", also: "/aoe4/joueurs" },
  { href: "/aoe4/progression", label: "Ma progression" },
  { href: "/aoe4/historique", label: "Historique Elo" },
  { href: "/aoe4/comptes", label: "Mes comptes" },
  { href: "/aoe4/classements", label: "Classements" },
  { href: "/aoe4/civilisations", label: "Civilisations" },
  { href: "/aoe4/builds", label: "Builds" },
  { href: "/aoe4/encyclopedie", label: "Encyclopédie" },
  { href: "/aoe4/outils", label: "Outils" },
];

export function Aoe4Subnav() {
  return <SubnavLinks path={usePathname()} />;
}

/** Same bar without the current page highlighted (used while the path is unknown). */
export function SubnavLinks({ path }: { path: string }) {
  return (
    <div className="border-b border-border/60">
      <nav
        aria-label="Age of Empires IV"
        className="mx-auto flex max-w-5xl gap-6 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none]"
      >
        <span className="shrink-0 py-3 font-semibold text-game-aoe4-text">AoE IV</span>
        {ITEMS.map((i) => {
          const active = i.exact
            ? path === i.href
            : path.startsWith(i.href) || (i.also ? path.startsWith(i.also) : false);
          return (
            <Link
              key={i.href}
              href={i.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 border-b-2 py-3 transition-colors",
                active ? "border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {i.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
