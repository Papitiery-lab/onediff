"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

/**
 * Pixel icons of the end-of-game titles (Martin, 06/12: cumulative titles shown as icons, the name on
 * hover or on tap). A 12 × 12 tile with cut corners, in the colour of the title's family (the same
 * colours as the score parts), with an 8 × 8 glyph. Distinct from the badges (octagon) and the ranks
 * (shield). A strong point (not the best of the game) is drawn hollow.
 */

/** 8-column glyphs, "#" = pixel. */
const GLYPHS: Record<string, string[]> = {
  mvp: ["........", "#..##..#", "##.##.##", "########", "########", ".######.", "........", "########"],
  hero: ["...##...", "...##...", "########", ".######.", "..####..", ".##..##.", ".#....#.", "........"],
  general: [".......#", "......##", ".....##.", "#...##..", ".#.##...", "..##....", ".#.#....", "#......."],
  raider: ["...#....", "..##.#..", "..####..", ".######.", ".##..##.", "..####..", "...##...", "...##..."],
  aggressor: ["#.......", "##...##.", ".##.##..", "..###...", "..####..", ".##.###.", "##...###", "#.....##"],
  butcher: [".######.", "########", "#..##..#", "#..##..#", "########", ".##..##.", "..####..", "..#..#.."],
  steward: ["..####..", "...##...", ".######.", "########", "###..###", "########", "########", ".######."],
  scholar: ["........", "###..###", "#..##..#", "#..##..#", "#..##..#", "###..###", "...##...", "........"],
  builder: ["...##...", "..####..", ".######.", "########", ".#....#.", ".#.##.#.", ".#.##.#.", ".######."],
  wall: ["########", "#......#", "#.####.#", "#.####.#", "#.####.#", ".#.##.#.", "..#..#..", "...##..."],
  scout: ["........", "....#...", "....##..", "########", "########", "....##..", "....#...", "........"],
  pioneer: ["##......", "######..", "########", "######..", "##......", "#.......", "#.......", "#......."],
  steady: ["........", "#.#.#.#.", "#.#.#.#.", "#.#.#.#.", "#.#.#.#.", "#.#.#.#.", "#.#.#.#.", "########"],
  thrifty: ["...##...", "########", "#..##..#", "#..##..#", "##.##.##", "...##...", "...##...", ".######."],
  defender: ["#.#..#.#", "########", ".######.", ".##..##.", ".######.", ".######.", ".##..##.", "########"],
  survivor: [".##..##.", "########", "########", "########", ".######.", "..####..", "...##...", "........"],
  support: ["...##...", "...##...", "...##...", "########", "########", "...##...", "...##...", "...##..."],
  cav: ["..##....", ".###....", ".####...", "######..", "#.####..", "..####..", "..####.#", "..##.###"],
};

/** [edge, body] per family: military, economy, technology, society, MVP gold, neutral. */
const FAMILY: Record<string, [string, string]> = {
  military: ["#7a2408", "#ff8f1f"],
  economy: ["#064f49", "#14c4b4"],
  technology: ["#0c3a85", "#3d8bff"],
  society: ["#6e0f33", "#ff6fb5"],
  gold: ["#7a4d00", "#f6b52a"],
  neutral: ["#3b3b3b", "#a8a29e"],
};
const FAMILY_OF: Record<string, keyof typeof FAMILY> = {
  mvp: "gold",
  hero: "gold",
  general: "military",
  raider: "military",
  aggressor: "military",
  butcher: "military",
  wall: "military",
  cav: "military",
  steward: "economy",
  thrifty: "economy",
  steady: "economy",
  survivor: "economy",
  scholar: "technology",
  scout: "technology",
  pioneer: "technology",
  builder: "society",
  defender: "society",
  support: "neutral",
};

/** Tile rows: [first column, last column] on a 12-wide grid, corners cut. */
const TILE: [number, number][] = [[2, 9], [1, 10], ...Array.from({ length: 8 }, () => [0, 11] as [number, number]), [1, 10], [2, 9]];

export const hasTitleGlyph = (id: string) => id in GLYPHS;

function Emblem({ id, hollow, size }: { id: string; hollow: boolean; size: number }) {
  const [edge, body] = FAMILY[FAMILY_OF[id] ?? "neutral"];
  const rows = GLYPHS[id] ?? GLYPHS.support;
  return (
    <svg viewBox="0 0 12 12" width={size} height={size} shapeRendering="crispEdges" aria-hidden="true" className="block">
      {TILE.map(([a, b], y) => (
        <rect key={`e${y}`} x={a} y={y} width={b - a + 1} height={1} fill={edge} />
      ))}
      {TILE.slice(1, -1).map(([a, b], i) => (
        <rect key={`b${i}`} x={a + 1} y={i + 1} width={b - a - 1} height={1} fill={hollow ? "transparent" : body} />
      ))}
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (c === "#" ? <rect key={`g${x}-${y}`} x={x + 2} y={y + 2} width={1} height={1} fill={hollow ? body : edge} /> : null)),
      )}
    </svg>
  );
}

/**
 * One title as an icon button: the name and its reason show on hover, on keyboard focus and on tap
 * (a second tap, a tap elsewhere or Escape closes it).
 */
export function TitleEmblem({ id, label, detail, hollow = false, size = 24 }: { id: string; label: string; detail: string; hollow?: boolean; size?: number }) {
  const [open, setOpen] = useState(false);
  // Fixed position from the icon, drawn in the body: a transformed or clipped parent (unfolded game row, scrolling table) would otherwise move or cut it.
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  const tip = useId();
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = ref.current?.getBoundingClientRect();
      if (r) setAt({ x: Math.min(Math.max(r.left + r.width / 2, 136), window.innerWidth - 136), y: r.top });
    };
    place();
    window.addEventListener("scroll", place, { capture: true, passive: true });
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", place, { capture: true });
    };
  }, [open]);
  return (
    <span ref={ref} className="relative inline-flex" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
      <button
        type="button"
        aria-label={`${label} : ${detail}`}
        aria-describedby={open ? tip : undefined}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOpen(true)}
        onBlur={() => setOpen(false)}
        // A strong point (not the best of the game) is dashed and dimmed, so two players with the same icon read apart.
        className={cn(
          "grid size-9 place-items-center rounded-md transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand motion-reduce:hover:translate-y-0",
          hollow && "border border-dashed border-muted-foreground/50 opacity-70",
        )}
      >
        <Emblem id={id} hollow={hollow} size={size} />
      </button>
      {open && at && createPortal(
        <span
          style={{ left: at.x, top: at.y }}
          id={tip}
          role="tooltip"
          className={cn(
            "pointer-events-none fixed z-50 w-max max-w-[16rem] -translate-x-1/2 -translate-y-full -mt-1 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md",
          )}
        >
          <span className="block font-semibold">{label}</span>
          <span className="block text-muted-foreground">{detail}</span>
        </span>,
        document.body,
      )}
    </span>
  );
}
