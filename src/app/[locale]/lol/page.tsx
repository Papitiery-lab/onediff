import { cn } from "@/lib/utils";
import { seoPage } from "@/core/site/seo";
import { HeroBackdrop } from "@/components/common/hero-backdrop";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { getChampions, getItems, getRunes, type Lang } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";
import { PlayerSearch } from "@/games/lol/components/player-search";

export const generateMetadata = () => seoPage("lol", "/lol");

async function Sections() {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Lol");
  const [champions, items, runes] = await Promise.all([getChampions(lang), getItems(lang), getRunes(lang)]);
  const links = [
    { href: "/lol/champions", label: t("champions"), n: champions.length },
    { href: "/lol/objets", label: t("items"), n: items.length },
    { href: "/lol/runes", label: t("runes"), n: runes.reduce((s, p) => s + p.keystones.length + p.rows.flat().length, 0) },
  ];
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {links.map((l, i) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className={cn(
              "flex items-baseline justify-between gap-2 rounded-xl border border-border bg-card p-4 font-medium transition-colors hover:border-brand/60",
              i === 0 && "shadow-stack mr-2.5 mb-2.5",
            )}
          >
            {l.label}
            <span className="score text-sm text-muted-foreground">{l.n}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function LolHome() {
  return (
    <div className="space-y-8">
      <header className="relative isolate space-y-2 pt-4">
        <HeroBackdrop game="/lol" short />
        <h1 className="text-4xl font-semibold tracking-tight">League of Legends</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <PlayerSearch />
      <Suspense fallback={null}>
        <Sections />
      </Suspense>
    </div>
  );
}
