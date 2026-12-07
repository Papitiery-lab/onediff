import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Lang } from "@/i18n/format";
import { TYPE_COLOR, typeName, TYPES } from "../dex";

/** The type filter as coloured badges (the type's colour, white text), like the badges on the cards. The chosen one is ringed, the others are dimmed. */
export function TypeFilter({ current, href, allLabel, label, lang }: { current: string; href: (type: string | undefined) => string; allLabel: string; label: string; lang: Lang }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-1.5">
      <Link
        href={href(undefined)}
        aria-current={!current ? "page" : undefined}
        className={cn("rounded-full border px-3 py-1 text-xs font-bold tracking-wide uppercase transition-colors", !current ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground")}
      >
        {allLabel}
      </Link>
      {TYPES.map((x) => {
        const on = current === x;
        return (
          <Link
            key={x}
            href={href(x)}
            aria-current={on ? "page" : undefined}
            className={cn("rounded-full px-3 py-1 text-xs font-bold tracking-wide text-white uppercase transition-[opacity,box-shadow,transform] hover:-translate-y-px hover:opacity-100", on ? "opacity-100 ring-2 ring-foreground ring-offset-2 ring-offset-background" : current ? "opacity-45" : "opacity-90")}
            style={{ backgroundColor: TYPE_COLOR[x], textShadow: "0 1px 1px rgb(0 0 0 / .35)" }}
          >
            {typeName(x, lang)}
          </Link>
        );
      })}
    </nav>
  );
}
