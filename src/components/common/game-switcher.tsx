"use client";

import { LayoutGrid, X } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SOON_GAMES } from "@/games/soon/catalog";
import { RAIL } from "./game-rail";
import { GameTile } from "./game-tile";

/**
 * The games button, at the top left of every page (Martin, 05/12): it opens a vertical column with
 * the 1DIFF logo (back to the home page), then each game, to jump from one to another. The tiles
 * slide in one after the other.
 */
function Switcher({ path }: { path: string }) {
  const t = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const warmed = useRef(false);
  // The first sign of intent (hover, focus, touch) loads the pages of every game, so the click is instant.
  const warm = () => {
    if (warmed.current) return;
    warmed.current = true;
    for (const g of RAIL) router.prefetch(g.href);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);

  useEffect(() => {
    if (!open || !list.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // GSAP is loaded on the first opening, not with every page.
    let tween: { revert: () => void } | undefined;
    let gone = false;
    import("gsap").then(({ default: gsap }) => {
      if (gone || !list.current) return;
      tween = gsap.from(list.current.children, { opacity: 0, x: -14, duration: 0.18, ease: "power2.out", stagger: 0.02, clearProps: "all" });
    });
    return () => {
      gone = true;
      tween?.revert();
    };
  }, [open]);

  const tile = "grid size-10 shrink-0 place-items-center rounded-xl font-sans text-xs font-extrabold";
  const row = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition-colors hover:bg-muted",
      active && "bg-info/15 font-semibold text-foreground shadow-[inset_2px_0_0_var(--info)]",
    );

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onPointerEnter={warm}
        onFocus={warm}
        onTouchStart={warm}
        aria-expanded={open}
        aria-label={t(open ? "closeGames" : "openGames")}
        title={t("games")}
        className={cn(
          "grid size-[38px] place-items-center rounded-full border border-border bg-card/60 text-foreground transition-[color,border-color,box-shadow] hover:border-info hover:text-info-text",
          open && "border-info text-info-text shadow-[0_0_0_3px_color-mix(in_oklab,var(--info)_25%,transparent)]",
        )}
      >
        {open ? <X className="size-[18px]" aria-hidden /> : <LayoutGrid className="size-[18px]" aria-hidden />}
      </button>
      {open && (
        <nav
          aria-label={t("games")}
          className="fixed top-16 left-3 z-50 max-h-[calc(100vh-5rem)] w-72 overflow-y-auto rounded-2xl border border-info/30 bg-popover p-2 shadow-[0_24px_60px_rgb(0_0_0/0.35)] sm:absolute sm:top-full sm:left-0 sm:mt-2"
        >
          <ul ref={list} className="flex flex-col gap-1">
            <li>
              <Link href="/" className={row(path === "/")} aria-current={path === "/" ? "page" : undefined}>
                <span className={cn(tile, "bg-[#120904]")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/1diff-un-nuit.svg" alt="" width={20} height={25} className="h-6 w-auto" />
                </span>
                {t("home1diff")}
              </Link>
            </li>
            <li aria-hidden className="mx-2 my-1 h-px bg-border" />
            {RAIL.map((g) => {
              const active = path === g.href || path.startsWith(`${g.href}/`);
              return (
                <li key={g.href}>
                  <Link href={g.href} className={row(active)} aria-current={active ? "page" : undefined}>
                    <GameTile game={g.id} active={active} className="size-9 rounded-lg" />
                    {g.name}
                  </Link>
                </li>
              );
            })}
            <li aria-hidden className="mx-2 my-1 h-px bg-border" />
            {SOON_GAMES.map((g) => {
              const active = path === `/${g.id}` || path.startsWith(`/${g.id}/`);
              return (
                <li key={g.id}>
                  <Link href={`/${g.id}`} className={cn(row(active), "text-muted-foreground")} aria-current={active ? "page" : undefined}>
                    <GameTile game={g.id} soon className="size-9 rounded-lg" />
                    <span className="min-w-0 flex-1 truncate">{g.name}</span>
                    <span className="text-[10px] font-semibold uppercase">{t("soonBadge")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

function ForPath() {
  const path = usePathname();
  // A new page closes the menu (the key remounts it).
  return <Switcher key={path} path={path} />;
}

export function GameSwitcher() {
  return (
    <Suspense fallback={<Switcher path="" />}>
      <ForPath />
    </Suspense>
  );
}
