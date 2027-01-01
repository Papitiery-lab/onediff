"use client";

import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { Fragment, Suspense, useEffect, useRef, useState } from "react";
import { BookOpen, ChartColumn, Ellipsis, GraduationCap, House, ScrollText, Swords, Trophy, UserRound, Wrench, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { ScrollRow } from "./scroll-row";
import { useQuickAccounts } from "./use-quick-accounts";
import { activeLink, activeTab, profileIn } from "./nav-match";
import { NewTag } from "./new-tag";
import { taggable } from "@/core/site/is-new";

/** The most recent day among a tab and its tagged pages: what its own tag stands for. */
const tabSince = (t: GameTab) =>
  [t.since, ...[...taggable(t.links ?? [])].map((l) => l.since)].filter((d): d is string => !!d).sort().at(-1);

export type GameLink = {
  href: string;
  label: string;
  /** A grey line of a few words under the label, in the menu. */
  desc?: string;
  /** A heading shared by the consecutive pages that carry it (PvE / PvP): shown in the list and in the row of chips. */
  group?: string;
  /** Other path prefixes that belong to this page. */
  match?: string[];
  /** On the player's own profile (the tab's `mine` prefix + an own id), the rest of the path that is this page: "" for the profile itself. */
  mineRest?: string;
  /** Other sub-pages of the player's own profile that light this line (inner tabs of the page). */
  mineAlso?: string[];
  /** The label of the AoE IV menu line this page fills, when its own label differs (see completeNav). */
  as?: string;
  /** Day this page went live (YYYY-MM-DD): it carries a "New" tag for two weeks (see NewTag). */
  since?: string;
  /** Waiting for a key or for data: greyed out, not a link (the page itself says "Bientôt"). */
  soon?: boolean;
};

export type GameTab = {
  /** The label of the AoE IV tab whose place this one takes, when its own label differs (see completeNav). */
  as?: string;
  /** Day this tab went live (YYYY-MM-DD): a "New" tag for two weeks. */
  since?: string;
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
  /** Path prefixes (followed by a slash) that never open this tab, even when `href` or `links` would match: someone else's sheet is not "Me". */
  except?: string[];
  /** A prefix followed by a profile id (/aoe4/joueurs/): opens this tab only on the player's own accounts. */
  mine?: string;
  /** Waiting for a key or for data: greyed out, not a link (the page itself says "Bientôt"). */
  soon?: boolean;
};

export type GameNav = {
  game: string;
  short: string;
  colorClass: string;
  tabs: GameTab[];
  /** Labels of AoE IV menu lines this game does not want at all (no "Bientôt" line either): LoL has no match-ups, maps or tech tree. */
  hide?: string[];
};

/** Server components cannot hand icons to this client component: they name them. */
const ICONS: Record<string, LucideIcon> = {
  home: House,
  me: UserRound,
  meta: ChartColumn,
  learn: GraduationCap,
  guides: BookOpen,
  builds: ScrollText,
  tools: Wrench,
  train: Swords,
  competition: Trophy,
  esport: Trophy,
};

/**
 * The list of one tab, right under it (Martin, 06/12: only the hovered tab's pages, never the others).
 * `left`: where the tab starts in the row, the row itself scrolls so the list cannot live inside it.
 */
function TabMenu({ tab, link, left, onPick }: { tab: GameTab; link?: GameLink; left: number; onPick: () => void }) {
  const fresh = taggable(tab.links ?? []);
  return (
    <div className="absolute top-full z-[var(--z-menu)] hidden pt-1 md:block" style={{ left }}>
      <ul
        id={`menu-${tab.icon ?? tab.href}`}
        className="w-64 space-y-0.5 rounded-2xl border border-info/25 bg-popover p-2 shadow-[0_18px_40px_rgb(0_0_0/0.25)] animate-in fade-in slide-in-from-top-1 duration-150"
      >
        {tab.links!.map((l, i) => (
          <li key={l.href}>
            {l.group && l.group !== tab.links![i - 1]?.group && (
              <p className={cn("px-2.5 pb-1 text-xs font-semibold tracking-wide text-info-text uppercase", i > 0 && "mt-2 border-t border-border/60 pt-2")}>{l.group}</p>
            )}
            <Link
              href={l.href}
              onClick={onPick}
              aria-current={l === link ? "page" : undefined}
              className={cn("block rounded-lg px-2.5 py-1.5 transition-colors", l === link ? "bg-info/15" : "hover:bg-muted focus-visible:bg-muted")}
            >
              <span className={cn("block text-sm font-medium", l === link && "text-info-text")}>{l.label}{fresh.has(l) && <NewTag since={l.since} />}</span>
              {l.desc && <span className="block truncate text-xs text-muted-foreground">{l.desc}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const BAR_MAX = 5;

/**
 * Phones: the tabs live in a bar fixed at the bottom, within reach of the thumb. Five slots at most (audit 23/12): with more
 * tabs, the first four stay and a "More" slot opens a sheet with the others; "More" lights up when one of them is open.
 */
function BottomBar({ nav, tab, path }: { nav: GameNav; tab?: GameTab; path: string }) {
  const t = useTranslations("Nav");
  const [sheet, setSheet] = useState(false);
  const all = nav.tabs.filter((x) => !x.soon);
  const folded = all.length > BAR_MAX;
  const shown = folded ? all.slice(0, BAR_MAX - 1) : all;
  const rest = folded ? all.slice(BAR_MAX - 1) : [];
  const moreOn = rest.some((x) => x === tab);
  // A new page closes the sheet.
  const [sheetPath, setSheetPath] = useState(path);
  if (sheetPath !== path) {
    setSheetPath(path);
    setSheet(false);
  }
  const cell = (on: boolean) => cn("flex w-full flex-col items-center gap-0.5 px-0.5 pt-2 pb-1.5 text-xs leading-tight tracking-tight", on ? "text-info-text" : "text-muted-foreground");
  const bubble = (on: boolean) => cn("grid h-7 w-11 place-items-center rounded-full transition-colors", on && "bg-info/15");
  return (
    <>
      {sheet && (
        <div className="fixed inset-0 z-[var(--z-menu)] md:hidden" onClick={() => setSheet(false)}>
          <ul
            role="menu"
            aria-label={t("more")}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-2 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] space-y-0.5 rounded-2xl border border-info/30 bg-popover p-2 shadow-[0_24px_60px_rgb(0_0_0/0.35)]"
          >
            {rest.map((x) => {
              const Icon = x.icon ? ICONS[x.icon] : undefined;
              return (
                <li key={x.href}>
                  <Link href={x.href} aria-current={x === tab ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium", x === tab ? "bg-info/15 text-info-text" : "hover:bg-muted")}>
                    {Icon && <Icon className="size-5" aria-hidden />}
                    {x.label}
                    <NewTag since={tabSince(x)} mode="dot" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <nav
        aria-label={nav.game}
        className="game-bottom-bar fixed inset-x-0 bottom-0 z-[var(--z-modal)] border-t border-border/70 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${shown.length + (folded ? 1 : 0)}, minmax(0, 1fr))` }}>
          {shown.map((x) => {
            const Icon = x.icon ? ICONS[x.icon] : undefined;
            const on = x === tab;
            return (
              <li key={x.href}>
                <Link href={x.href} aria-current={on ? "page" : undefined} aria-label={x.label} className={cell(on)}>
                  <span className={cn(bubble(on), "relative")}>
                    {Icon && <Icon className="size-5" aria-hidden />}
                    <NewTag since={tabSince(x)} mode="dot" className="absolute top-0.5 right-1" />
                  </span>
                  {/* Very narrow phones: icons only, the name stays in aria-label. */}
                  <span className="w-full truncate text-center max-[359px]:hidden">{x.label}</span>
                </Link>
              </li>
            );
          })}
          {folded && (
            <li>
              <button type="button" aria-expanded={sheet} aria-haspopup="menu" aria-label={t("more")} onClick={() => setSheet((o) => !o)} className={cell(moreOn || sheet)}>
                <span className={cn(bubble(moreOn || sheet), "relative")}>
                  <Ellipsis className="size-5" aria-hidden />
                  {rest.map((x) => <NewTag key={x.href} since={tabSince(x)} mode="dot" className="absolute top-0.5 right-1" />)}
                </span>
                <span className="w-full truncate text-center max-[359px]:hidden">{t("more")}</span>
              </button>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}

/**
 * The game's tabs, grouped by intention (Martin, 06/12): Accueil, Moi, Méta, Apprendre, Outils,
 * Compétition. Large screens: one row, and under the hovered tab the list of its pages with a line about each.
 * Phones: a bar at the bottom. Everywhere: the pages of the open tab as chips under it.
 */
function Tabs({ nav, path }: { nav: GameNav; path: string }) {
  // Someone else's profile is not "Me": only ask for the player's accounts on a profile page.
  const onProfile = nav.tabs.some((t) => profileIn(path, t.mine));
  const accounts = useQuickAccounts(onProfile);
  const mine = new Set(accounts.filter((a) => a.kind === "mine").map((a) => String(a.profileId)));
  const tab = activeTab(nav, path, mine);
  const link = activeLink(tab, path);

  // The open list: which tab, where it starts, and the page it was opened on (a new page folds it away).
  const [menu, setMenu] = useState<{
    href: string;
    left: number;
    path: string;
  } | null>(null);
  const open = menu && menu.path === path ? nav.tabs.find((t) => t.href === menu.href) : undefined;
  const row = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = (t: GameTab, el: HTMLElement) => {
    window.clearTimeout(timer.current);
    // A tab with one page only goes straight to it: no list to open.
    if (!t.links || t.links.length < 2) return setMenu(null);
    const box = row.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setMenu({ href: t.href, left: r.left - (box?.left ?? 0), path });
  };
  // 150 ms of grace: time to move from the tab down to its list.
  const hide = (ms = 150) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMenu(null), ms);
  };
  const close = () => hide(0);
  // The menu pages load as soon as the pointer or the keyboard comes near the tabs: the click is then instant.
  const router = useRouter();
  const warmed = useRef(false);
  const warm = () => {
    if (warmed.current) return;
    warmed.current = true;
    for (const t of nav.tabs) for (const l of t.links ?? []) if (!t.soon && !l.soon) router.prefetch(l.href);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <div className="border-b border-border/60">
      <div
        ref={row}
        className="relative max-md:hidden"
        onPointerLeave={(e) => e.pointerType === "mouse" && hide()}
        onPointerEnter={() => {
          warm();
          window.clearTimeout(timer.current);
        }}
        onFocus={warm}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && close()}
        onKeyDown={(e) => e.key === "Escape" && close()}
      >
        <ScrollRow
          aria-label={nav.game}
          className="mx-auto flex max-w-5xl xl:max-w-6xl 2xl:max-w-7xl items-center gap-1 overflow-x-auto px-4 text-sm whitespace-nowrap [scrollbar-width:none]"
        >
          <span className={cn("mr-3 shrink-0 py-3 font-semibold", nav.colorClass)}>{nav.short}</span>
          {/* No closed doors (UI/UX review, 13/12): a tab waiting for a key is hidden until the key comes. */}
          {nav.tabs.map((t) => t.soon ? null : (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t === tab ? "page" : undefined}
              aria-haspopup={t.links?.length ? "true" : undefined}
              aria-expanded={t.links?.length ? open === t : undefined}
              aria-controls={open === t ? `menu-${t.icon ?? t.href}` : undefined}
              onPointerEnter={(e) => e.pointerType === "mouse" && show(t, e.currentTarget)}
              onFocus={(e) => open && show(t, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown" || !t.links?.length) return;
                e.preventDefault();
                show(t, e.currentTarget);
                // The list is drawn on the next frame: then its first page takes the focus.
                requestAnimationFrame(() => row.current?.querySelector<HTMLElement>(`[id="menu-${t.icon ?? t.href}"] a`)?.focus());
              }}
              onClick={close}
              className={cn(
                "-mb-px shrink-0 border-b-2 px-3.5 py-3 transition-colors",
                t === tab ? cn("border-current font-bold", nav.colorClass) : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              <NewTag since={tabSince(t)} mode="dot" className="mb-2 ml-1 align-top" />
            </Link>
          ))}
        </ScrollRow>
        {open && <TabMenu tab={open} link={link} left={menu!.left} onPick={close} />}
      </div>
      {tab?.links && tab.links.length > 1 && (
        <ScrollRow
          aria-label={tab.label}
          className="mx-auto flex max-w-5xl xl:max-w-6xl 2xl:max-w-7xl gap-1.5 overflow-x-auto px-4 py-2 whitespace-nowrap [scrollbar-width:none] md:pt-0 md:pb-3"
        >
          {tab.links.map((l, i) => (
            <Fragment key={l.href}>
              {l.group && l.group !== tab.links![i - 1]?.group && (
                <span className={cn("shrink-0 self-center py-1.5 text-xs font-semibold tracking-wide text-info-text uppercase", i > 0 && "ml-2 border-l border-border pl-3")}>{l.group}</span>
              )}
              {(
            <Link
              href={l.href}
              aria-current={l === link ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-lg px-3 py-2 text-sm",
                l === link ? cn("font-bold", nav.colorClass) : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.label}
              {taggable(tab.links ?? []).has(l) && <NewTag since={l.since} />}
            </Link>
          )}
            </Fragment>
          ))}
        </ScrollRow>
      )}
      <BottomBar nav={nav} tab={tab} path={path} />
    </div>
  );
}

function CurrentTabs({ nav }: { nav: GameNav }) {
  return <Tabs nav={nav} path={usePathname()} />;
}

/** What waits for a key or for data is not shown at all (Martin, 23/12: no "Bientôt" on the site); a tab left without page goes too. */
export function openOnly(nav: GameNav): GameNav {
  const tabs: GameTab[] = [];
  for (const t of nav.tabs) {
    if (t.soon) continue;
    if (!t.links) {
      tabs.push(t);
      continue;
    }
    const links = t.links.filter((l) => !l.soon);
    if (links.length) tabs.push({ ...t, links });
  }
  return { ...nav, tabs };
}

export function GameTabs({ nav: full }: { nav: GameNav }) {
  const nav = openOnly(full);
  return (
    // Large screens: the tabs stay under the header while the page scrolls (UI/UX review, 13/12).
    <div data-game-tabs className="-mt-10 mb-8 mx-[calc(50%-50vw)] max-md:-mt-6 max-md:mb-6 md:sticky md:[@media(max-height:500px)]:relative md:[@media(max-height:500px)]:top-0 md:top-[var(--header-h)] md:z-[var(--z-bar)] md:bg-background md:shadow-[0_-1px_0_var(--background)]">
      <Suspense fallback={<Tabs nav={nav} path="" />}>
        <CurrentTabs nav={nav} />
      </Suspense>
    </div>
  );
}
