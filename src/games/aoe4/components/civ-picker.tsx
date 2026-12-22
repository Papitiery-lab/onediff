import { Link } from "@/i18n/navigation";
import { ScrollRow } from "@/components/common/scroll-row";
import { flagSrc } from "@/games/aoe4/components/civ-flag";
import { cn } from "@/lib/utils";

/** One civilization of the picker: its aoe4world slug (for the flag), its name, and where it leads. */
export type CivChoice = {
  key: string;
  slug: string;
  label: string;
  href: string;
  active?: boolean;
  /** A small mark under the name, e.g. "variante". */
  note?: string;
};

const TILE =
  "group flex w-[4.75rem] shrink-0 flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition-[border-color,background-color,opacity] duration-150";
const tone = (active?: boolean) =>
  active ? "border-info bg-info/15 text-foreground" : "border-transparent text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground";

function Face({ c }: { c: CivChoice }) {
  return (
    <>
      {/* Flags are small static files (104×56). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={flagSrc(c.slug)} alt="" width={104} height={56} loading="lazy" className="h-7 w-auto rounded-[3px] shadow-sm transition-transform duration-150 group-hover:scale-110 motion-reduce:group-hover:scale-100" />
      <span className="w-full truncate text-xs leading-tight">{c.label}</span>
      {c.note && <span className="-mt-1 text-xs text-muted-foreground uppercase">{c.note}</span>}
    </>
  );
}

/**
 * Choose a civilization by its flag, with its name under it (Martin, 05/12: the flag is quicker and
 * nicer than the name alone). A row that scrolls sideways on phones, a grid that wraps from `sm` up
 * (or always, with `wrap`). The chosen one is in blue. `all`: a first tile for "every civilization".
 */
export function CivPicker({
  label,
  choices,
  all,
  wrap = false,
  className,
}: {
  label: string;
  choices: CivChoice[];
  all?: { label: string; href: string; active?: boolean };
  wrap?: boolean;
  className?: string;
}) {
  const row = cn("-mx-4 flex gap-1 px-4 pb-1", wrap ? "flex-wrap" : "sm:flex-wrap", className);
  const allTile = all && (
    <span className="grid h-7 place-items-center text-xs font-semibold">{all.label}</span>
  );

  return (
    <ScrollRow aria-label={label} className={row}>
      {all && (
        <Link href={all.href} rel="nofollow" scroll={false} aria-current={all.active ? "page" : undefined} className={cn(TILE, tone(all.active))}>
          {allTile}
        </Link>
      )}
      {choices.map((c) => (
        <Link
          key={c.key}
          href={c.href}
          rel="nofollow"
          scroll={false}
          title={c.label}
          aria-current={c.active ? "page" : undefined}
          className={cn(TILE, tone(c.active))}
        >
          <Face c={c} />
        </Link>
      ))}
    </ScrollRow>
  );
}
