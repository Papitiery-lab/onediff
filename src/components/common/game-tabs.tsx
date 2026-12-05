"use client";

import { Link } from "@/i18n/navigation";
import { usePathname } from "@/i18n/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";
import { ScrollRow } from "./scroll-row";

export type GameTab = {
  label: string;
  href: string;
  /** Only this exact path (the game's home). */
  exact?: boolean;
  /** Pages that belong to the tab, shown as a second row when the tab is open. */
  links?: { href: string; label: string }[];
  /** Other path prefixes that open this tab. */
  also?: string[];
};

export type GameNav = { game: string; short: string; colorClass: string; tabs: GameTab[] };

const inPath = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

function activeTab(nav: GameNav, path: string): GameTab | undefined {
  return nav.tabs.find((t) =>
    t.exact ? path === t.href : [t.href, ...(t.also ?? []), ...(t.links ?? []).map((l) => l.href)].some((h) => inPath(path, h)),
  );
}

/** The game's tabs (Accueil, Méta, Guides, E-sport, Moi) and, under the open tab, its pages. */
function Tabs({ nav, path }: { nav: GameNav; path: string }) {
  const tab = activeTab(nav, path);
  const link = tab?.links?.find((l) => inPath(path, l.href)) ?? (tab?.links && path === tab.href ? tab.links[0] : undefined);
  return (
    <div className="border-b border-border/60">
      <ScrollRow aria-label={nav.game} className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none]">
        <span className={cn("mr-3 shrink-0 py-3 font-semibold", nav.colorClass)}>{nav.short}</span>
        {nav.tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 rounded-t-lg border-b-2 px-3.5 py-3 transition-colors",
              // Mockup: the open tab is a warm pill with an orange underline.
              t === tab ? "border-brand bg-brand/10 font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        ))}
      </ScrollRow>
      {tab?.links && tab.links.length > 1 && (
        <ScrollRow aria-label={tab.label} className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 pb-3 whitespace-nowrap [scrollbar-width:none]">
          {tab.links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={l === link ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-sm",
                l === link ? "bg-info/15 text-foreground shadow-[inset_0_-2px_0_var(--info)]" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {l.label}
            </Link>
          ))}
        </ScrollRow>
      )}
    </div>
  );
}

function CurrentTabs({ nav }: { nav: GameNav }) {
  return <Tabs nav={nav} path={usePathname()} />;
}

export function GameTabs({ nav }: { nav: GameNav }) {
  return (
    <div className="-mt-10 mb-8 mx-[calc(50%-50vw)]">
      <Suspense fallback={<Tabs nav={nav} path="" />}>
        <CurrentTabs nav={nav} />
      </Suspense>
    </div>
  );
}
