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
}: {
  label: string;
  items: { value: string; label: string; href: string; icon?: ReactNode; /** Show only the icon (the label stays for screen readers and the tooltip). */ iconOnly?: boolean }[];
  current: string;
  wrap?: boolean;
}) {
  return (
    <ScrollRow aria-label={label} className={cn("-mx-4 flex gap-1 overflow-x-auto px-4 pb-1", wrap && "sm:flex-wrap")}>
      {items.map((i) => {
        const active = i.value === current;
        return (
          <Link
            key={i.value}
            href={i.href}
            aria-current={active ? "page" : undefined}
            title={i.iconOnly ? i.label : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border px-3 py-2 text-sm whitespace-nowrap sm:min-h-0 transition-colors",
              active
                ? "border-info/60 bg-info/15 text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {i.icon}
            <span className={i.iconOnly ? "sr-only" : "max-w-[60vw] truncate"}>{i.label}</span>
          </Link>
        );
      })}
    </ScrollRow>
  );
}

/** Builds a URL for the current page with some search params changed. */
export function withParams(path: string, base: Record<string, string | undefined>, change: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...change })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
