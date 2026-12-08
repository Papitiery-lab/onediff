import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { heroPortrait, SUB_KEY, SUB_TEXT, type Hero, type Sub } from "@/games/hots/model";

/** A hero as a small card: portrait, name, competitive role. The portraits are 92 px: shown at 48 px, sharp on every screen. */
export async function HeroCard({ hero }: { hero: Hero }) {
  const t = await getTranslations("Hots");
  const sub = hero.sub as Sub;
  return (
    <Link
      href={`/hots/heros/${hero.slug}`}
      className="group flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 transition-colors hover:border-info/60"
    >
      {/* Small static files (8 KB): a plain img, no image-optimisation request. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={heroPortrait(hero.slug)} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-lg bg-muted object-cover" />
      <span className="min-w-0">
        <span className="block truncate font-semibold group-hover:text-brand-text">{hero.name}</span>
        <span className={`block truncate text-xs ${SUB_TEXT[sub] ?? "text-muted-foreground"}`}>{t(`subs.${SUB_KEY[sub] ?? "support"}` as "subs.tank")}</span>
      </span>
    </Link>
  );
}
