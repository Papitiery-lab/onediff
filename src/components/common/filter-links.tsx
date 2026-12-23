import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ScrollRow } from "./scroll-row";

/** A row of links that act as filters (one is the current choice). */
export function FilterLinks({
  label,
  items,
  current,
  wrap = false,
  menu = false,
}: {
  label: string;
  items: { value: string; label: string; href: string; icon?: ReactNode; /** Show only the icon (the label stays for screen readers and the tooltip). */ iconOnly?: boolean; /** A shorter label for phones. */ short?: string; /** A choice that leads nowhere (no game): shown greyed, not a link. */ disabled?: boolean }[];
  current: string;
  /** true: on wide screens only; "always": on phones too, so every choice shows without scrolling. */
  wrap?: boolean | "always";
  /** Always a "Label Value ▾" menu, whatever the number of values (the tier lists put Mode, Rank and Map side by side). */
  menu?: boolean;
}) {
  // One shape for filters (lot D): outlined chips; beyond 4 values on a wide screen, or 3 on a phone, a "Label  Value ▾" menu.
  const many = menu || items.length > 4;
  const some = menu || items.length > 3;
  const current_ = items.find((i) => i.value === current);
  return (
    <>
      {some && (
        <details className={cn("group relative", many ? "" : "sm:hidden")}>
          <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full border border-border px-3 text-sm hover:border-info/60 [&::-webkit-details-marker]:hidden">
            <span className="text-muted-foreground">{label}</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              {current_?.icon}
              {current_?.label ?? ""}
            </span>
            <ChevronDown aria-hidden className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="absolute top-full left-0 z-[var(--z-popover)] mt-1 max-h-80 min-w-48 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg">
            {items.map((i) => (
              <Link
                key={i.value}
                href={i.href}
                aria-current={i.value === current ? "page" : undefined}
                className={cn("flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap", i.value === current ? "bg-info/12 font-medium text-info-text" : "hover:bg-muted")}
              >
                {i.icon}
                {i.label}
              </Link>
            ))}
          </div>
        </details>
      )}
    <ScrollRow aria-label={label} className={cn("-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1", many ? "hidden" : some ? "max-sm:hidden" : "", wrap === "always" ? "flex-wrap gap-1.5" : wrap && "sm:flex-wrap")}>
      {items.map((i) => {
        const active = i.value === current;
        if (i.disabled && !active)
          return (
            <span key={i.value} aria-disabled className="flex min-h-11 shrink-0 items-center rounded-md border border-transparent px-2 py-2 sm:px-3 text-sm whitespace-nowrap text-muted-foreground/45 sm:min-h-0">
              {i.label}
            </span>
          );
        return (
          <Link
            key={i.value}
            href={i.href}
            aria-current={active ? "page" : undefined}
            title={i.iconOnly ? i.label : undefined}
            className={cn(
              "flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border py-2 text-sm whitespace-nowrap transition-colors",
              // Wrapped rows are short choices that must all fit a phone's width.
              wrap === "always" ? "px-1.5 sm:px-3" : "px-3",
              active
                ? "border-info bg-info/12 font-medium text-info-text"
                : "border-border text-muted-foreground hover:border-info/60 hover:text-foreground",
            )}
          >
            {i.icon}
            {i.short ? (
              <>
                <span className="sm:hidden" title={i.label}>{i.short}</span>
                <span className="hidden sm:inline">{i.label}</span>
              </>
            ) : (
              <span className={i.iconOnly ? "sr-only" : "max-w-[80vw] break-words"}>{i.label}</span>
            )}
          </Link>
        );
      })}
    </ScrollRow>
    </>
  );
}

/** Builds a URL for the current page with some search params changed. */
export function withParams(path: string, base: Record<string, string | undefined>, change: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...change })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
