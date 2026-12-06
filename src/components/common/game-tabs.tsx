"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { BookOpen, ChartColumn, GraduationCap, House, Trophy, UserRound, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollRow } from "./scroll-row";
import { useQuickAccounts } from "./use-quick-accounts";
import { activeLink, activeTab, profileIn } from "./nav-match";

export type GameLink = {
  href: string;
  label: string;
  /** A grey line of a few words under the label, in the menu. */
  desc?: string;
  /** Other path prefixes that belong to this page. */
  match?: string[];
};

export type GameTab = {
  label: string;
  href: string;
  /** Only this exact path (the game's home). */
  exact?: boolean;
  /** Icon key (see ICONS), for the bottom bar on phones and the menu. */
  icon?: string;
  /** Pages that belong to the tab: a column of the menu, and a row of chips under it. */
  links?: GameLink[];
  /** Other path prefixes that open this tab. */
  also?: string[];
  /** A prefix followed by a profile id (/aoe4/joueurs/): opens this tab only on the player's own accounts. */
  mine?: string;
};

export type GameNav = { game: string; short: string; colorClass: string; tabs: GameTab[] };

/** Server components cannot hand icons to this client component: they name them. */
const ICONS: Record<string, LucideIcon> = {
  home: House,
  me: UserRound,
  meta: ChartColumn,
  learn: GraduationCap,
  guides: BookOpen,
  tools: Wrench,
  competition: Trophy,
  esport: Trophy,
};

/** The menu that opens on hover (or keyboard focus) on large screens: one column per tab, a line per page. */
function MegaMenu({ nav, tab, link, onPick }: { nav: GameNav; tab?: GameTab; link?: GameLink; onPick: () => void }) {
  const columns = nav.tabs.filter((t) => t.links?.length);
  return (
    <div className="absolute inset-x-0 top-full z-40 hidden pt-1 md:block">
      <div
        className="mx-auto grid max-w-5xl gap-x-4 gap-y-2 rounded-2xl border border-info/25 bg-popover p-4 shadow-[0_24px_60px_rgb(0_0_0/0.35)] animate-in fade-in slide-in-from-top-1 duration-150"
        style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
      >
        {columns.map((c) => {
          const Icon = c.icon ? ICONS[c.icon] : undefined;
          const open = c === tab;
          return (
            <div key={c.href} className="min-w-0">
              <p className={cn("mb-1.5 flex items-center gap-1.5 px-2 text-xs font-semibold tracking-wide uppercase", open ? "text-info-text" : "text-muted-foreground")}>
                {Icon && <Icon className="size-3.5" aria-hidden />}
                {c.label}
              </p>
              <ul className="space-y-0.5">
                {c.links!.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={onPick}
                      aria-current={l === link ? "page" : undefined}
                      className={cn(
                        "block rounded-lg px-2 py-1.5 transition-colors",
                        l === link ? "bg-info/15 text-foreground" : "hover:bg-muted",
                      )}
                    >
                      <span className={cn("block text-sm font-medium", l === link && "text-info-text")}>{l.label}</span>
                      {l.desc && <span className="block truncate text-xs text-muted-foreground">{l.desc}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Phones: the tabs live in a bar fixed at the bottom, within reach of the thumb. */
function BottomBar({ nav, tab }: { nav: GameNav; tab?: GameTab }) {
  return (
    <nav
      aria-label={nav.game}
      className="game-bottom-bar fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${nav.tabs.length}, minmax(0, 1fr))` }}>
        {nav.tabs.map((t) => {
          const Icon = t.icon ? ICONS[t.icon] : undefined;
          const on = t === tab;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                aria-label={t.label}
                className={cn("flex flex-col items-center gap-0.5 px-0.5 pt-2 pb-1.5 text-[10px] leading-tight", on ? "text-info-text" : "text-muted-foreground")}
              >
                <span className={cn("grid h-7 w-11 place-items-center rounded-full transition-colors", on && "bg-info/15")}>
                  {Icon && <Icon className="size-5" aria-hidden />}
                </span>
                {/* Very narrow phones: icons only, the name stays in aria-label. */}
                <span className="w-full truncate text-center max-[359px]:hidden">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The game's tabs, grouped by intention (Martin, 06/12): Accueil, Moi, Méta, Apprendre, Outils,
 * Compétition. Large screens: one row and a menu on hover that shows every page with a line about it.
 * Phones: a bar at the bottom. Everywhere: the pages of the open tab as chips under it.
 */
function Tabs({ nav, path }: { nav: GameNav; path: string }) {
  // Someone else's profile is not "Me": only ask for the player's accounts on a profile page.
  const onProfile = nav.tabs.some((t) => profileIn(path, t.mine));
  const accounts = useQuickAccounts(onProfile);
  const mine = new Set(accounts.filter((a) => a.kind === "mine").map((a) => String(a.profileId)));
  const tab = activeTab(nav, path, mine);
  const link = activeLink(tab, path);

  // The menu belongs to the page it was opened on: a new page folds it away.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const timer = useRef<number | undefined>(undefined);
  const later = (v: boolean, ms: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpenOn(v ? path : null), ms);
  };
  const close = () => later(false, 0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const hasMenu = nav.tabs.some((t) => t.links?.length);

  return (
    <div className="border-b border-border/60">
      <div
        className="relative max-md:hidden"
        onPointerEnter={(e) => e.pointerType === "mouse" && hasMenu && later(true, 90)}
        onPointerLeave={(e) => e.pointerType === "mouse" && later(false, 140)}
        onFocus={() => hasMenu && later(true, 0)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && later(false, 0)}
        onKeyDown={(e) => e.key === "Escape" && close()}
      >
        <ScrollRow aria-label={nav.game} className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none]">
          <span className={cn("mr-3 shrink-0 py-3 font-semibold", nav.colorClass)}>{nav.short}</span>
          {nav.tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t === tab ? "page" : undefined}
              aria-haspopup={t.links?.length ? "true" : undefined}
              aria-expanded={t.links?.length ? open : undefined}
              className={cn(
                "-mb-px shrink-0 rounded-t-lg border-b-2 px-3.5 py-3 transition-colors",
                t === tab ? "border-info bg-info/15 font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </Link>
          ))}
        </ScrollRow>
        {open && <MegaMenu nav={nav} tab={tab} link={link} onPick={close} />}
      </div>
      {tab?.links && tab.links.length > 1 && (
        <ScrollRow aria-label={tab.label} className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 py-2 whitespace-nowrap [scrollbar-width:none] md:pt-0 md:pb-3">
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
      <BottomBar nav={nav} tab={tab} />
    </div>
  );
}

function CurrentTabs({ nav }: { nav: GameNav }) {
  return <Tabs nav={nav} path={usePathname()} />;
}

export function GameTabs({ nav }: { nav: GameNav }) {
  return (
    <div className="-mt-10 mb-8 mx-[calc(50%-50vw)] max-md:-mt-6 max-md:mb-6">
      <Suspense fallback={<Tabs nav={nav} path="" />}>
        <CurrentTabs nav={nav} />
      </Suspense>
    </div>
  );
}
