import { useId, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ratingWhy, type Axis } from "@/games/aoe4/analysis/rating";
import { cn } from "@/lib/utils";

/**
 * Wraps a 1DIFF rating: on hover, or on tap/click (focus), a card says which axes pulled it
 * up and which held it back. Pure CSS, so it works in server components and inside a link.
 */
export function RatingWhy({
  axes,
  children,
  align = "right",
  placement = "bottom",
  compact = false,
}: {
  axes: Axis[] | null | undefined;
  children: ReactNode;
  align?: "left" | "right";
  /** "top" opens the card upward: for a rating at the bottom of a card that clips its content (the home's game tiles, 10/12). */
  placement?: "bottom" | "top";
  /** Narrower card, for a tile that is itself narrow. */
  compact?: boolean;
}) {
  const t = useTranslations("RatingWhy");
  const id = useId();
  if (!axes?.length) return <>{children}</>;
  const { up, down } = ratingWhy(axes);
  const list = (xs: Axis[]) => xs.map((a) => `${t(`axes.${a.key}`)} ${a.value}`).join(", ");
  return (
    <span tabIndex={0} aria-describedby={id} className="group/why relative inline-flex cursor-help rounded outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {children}
      <span
        id={id}
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-[var(--z-popover)] hidden max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-popover p-3 text-left text-xs leading-relaxed font-normal text-popover-foreground normal-case opacity-0 shadow-lg transition-opacity",
          // Hidden rather than invisible: an invisible card still widened the page on a phone (08/12 audit).
          "group-hover/why:block group-hover/why:opacity-100 group-focus/why:block group-focus/why:opacity-100",
          compact ? "w-56" : "w-64",
          placement === "top" ? "bottom-full mb-2" : "top-full mt-2",
          // Phone: always grow rightwards from the trigger (score boxes sit at the left of a row; a right-anchored card left the screen, Martin 10/12).
          "max-sm:right-auto max-sm:left-0 max-sm:w-[min(16rem,calc(100vw-2rem))]",
          align === "right" ? "sm:right-0" : "sm:left-0",
        )}
      >
        <span className="mb-1 block font-semibold">{t("title")}</span>
        {up.length > 0 && (
          <span className="block">
            <span className="text-success">▲</span> {t("up", { list: list(up) })}
          </span>
        )}
        {down.length > 0 && (
          <span className="block">
            <span className="text-danger">▼</span> {t("down", { list: list(down) })}
          </span>
        )}
        {up.length === 0 && down.length === 0 && <span className="block">{t("even")}</span>}
        <span className="mt-1 block text-muted-foreground">{t("scale")}</span>
      </span>
    </span>
  );
}
