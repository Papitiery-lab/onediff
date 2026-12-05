"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type SubnavItem = { href: string; label: string; exact?: boolean; also?: string };

/** The bar of links under the header, one per page of a game. Shared by every game module. */
export function GameSubnav(props: { game: string; short: string; colorClass: string; items: SubnavItem[] }) {
  return <GameSubnavLinks {...props} path={usePathname()} />;
}

/** Same bar without the current page highlighted (used while the path is unknown). */
export function GameSubnavLinks({
  game,
  short,
  colorClass,
  items,
  path,
}: {
  game: string;
  short: string;
  colorClass: string;
  items: SubnavItem[];
  path: string;
}) {
  return (
    <div className="border-b border-border/60">
      <nav aria-label={game} className="mx-auto flex max-w-5xl gap-6 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none]">
        <span className={cn("shrink-0 py-3 font-semibold", colorClass)}>{short}</span>
        {items.map((i) => {
          const active = i.exact ? path === i.href : path.startsWith(i.href) || (i.also ? path.startsWith(i.also) : false);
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
