import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/format";
import { TYPE_COLOR, typeName, TYPES } from "../dex";

/**
 * The type filter as coloured badges (the type's colour, white text), like the badges on the cards. The chosen ones are
 * ringed, the others are dimmed. With max 2, a Pokémon must have both types (Normal + Electric); a third pick replaces the oldest.
 */
export function TypeFilter({ current, href, allLabel, label, lang, max = 1 }: { current: string[]; href: (types: string[]) => string; allLabel: string; label: string; lang: Lang; max?: number }) {
  const toggle = (x: string) => (current.includes(x) ? current.filter((y) => y !== x) : [...current, x].slice(-max));
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1.5">
      <Link
        href={href([])}
        aria-current={!current.length ? "page" : undefined}
        className={cn("rounded-full border px-3 py-1 text-xs font-bold tracking-wide uppercase transition-colors", !current.length ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground")}
      >
        {allLabel}
      </Link>
      {TYPES.map((x) => {
        const on = current.includes(x);
        return (
          <Link
            key={x}
            href={href(toggle(x))}
            aria-current={on ? "page" : undefined}
            className={cn("rounded-full px-3 py-1 text-xs font-bold tracking-wide text-white uppercase transition-[opacity,box-shadow,transform] hover:-translate-y-px hover:opacity-100", on ? "opacity-100 ring-2 ring-foreground ring-offset-2 ring-offset-background" : current.length ? "opacity-45" : "opacity-90")}
            style={{ backgroundColor: TYPE_COLOR[x], textShadow: "0 1px 1px rgb(0 0 0 / .35)" }}
          >
            {typeName(x, lang)}
          </Link>
        );
      })}
    </nav>
  );
}
