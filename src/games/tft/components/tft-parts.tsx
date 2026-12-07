/* eslint-disable @next/next/no-img-element -- Data Dragon icons, already sized by Riot */
import { getTranslations } from "next-intl/server";
import { Autocomplete } from "@/components/common/autocomplete";
import { Link } from "@/i18n/navigation";
import { PageSources } from "@/components/common/page-sources";
import type { TftData } from "@/games/tft/data/ddragon";

/** Title of a TFT page, with the set and patch the data comes from. */
export async function TftHeader({ title, data }: { title: string; data?: TftData | null }) {
  const t = await getTranslations("Tft");
  return (
    <header className="space-y-1">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      {data && (
        <p className="text-sm text-muted-foreground">{data.set ? t("setPatch", { set: data.set, patch: data.patch }) : t("patchOnly", { patch: data.patch })}</p>
      )}
    </header>
  );
}

/** The search of a TFT list: autocomplete over everything of the set, then a filter by `?q=`. */
export async function TftSearch({ path, q }: { path: string; q?: string }) {
  const t = await getTranslations("Tft");
  return (
    <form action={path} className="flex flex-wrap items-center gap-2" role="search">
      <Autocomplete
        source="tft"
        defaultValue={q}
        label={t("searchLabel")}
        placeholder={t("searchPlaceholder")}
        className="min-w-0 flex-1 sm:max-w-sm"
        inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
      />
      <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">{t("search")}</button>
    </form>
  );
}

export const matches = (q: string | undefined, ...fields: string[]) => {
  const needle = q?.trim().toLowerCase();
  return !needle || fields.join(" ").toLowerCase().includes(needle);
};

/** Icons with their names; with `href`, each one opens its page. */
export function IconGrid({ items, href }: { items: { id: string; name: string; icon: string; sub?: string[] }[]; href?: string }) {
  const inner = (c: { name: string; icon: string; sub?: string[] }) => (
    <>
      <img src={c.icon} alt="" width={64} height={64} loading="lazy" className="size-16 rounded-lg" />
      <span className="w-full text-sm leading-tight font-medium">{c.name}</span>
      {c.sub && c.sub.length > 0 && <span className="w-full text-[11px] leading-tight text-muted-foreground">{c.sub.join(" · ")}</span>}
    </>
  );
  const box = "flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-center";
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
      {items.map((c) => (
        <li key={c.id}>
          {href ? (
            <Link href={`${href}/${c.id}`} className={`${box} transition-colors hover:border-brand/60`}>
              {inner(c)}
            </Link>
          ) : (
            <div className={box}>{inner(c)}</div>
          )}
        </li>
      ))}
    </ul>
  );
}

export async function TftSources({ wiki = false }: { wiki?: boolean }) {
  const t = await getTranslations("Tft");
  return (
    <PageSources>
      {t("sourceDdragon")}
      {wiki ? ` ${t("sourceWiki")}` : ""}
    </PageSources>
  );
}

/** Link to a list page with its filters, empty ones left out. */
export const tftHref = (path: string, params: Record<string, string | undefined>) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  return sp.size ? `${path}?${sp}` : path;
};

/** Origin or class of a trait, from the wiki ("Origin", "Class") or Data Dragon's own names. */
export const traitKind = (kind?: string): "origin" | "class" | "other" => (/origin/i.test(kind ?? "") ? "origin" : /class/i.test(kind ?? "") ? "class" : "other");

/** The text of a trait or ability comes from the English wiki: said once, where it shows. */
export async function WikiNote() {
  const t = await getTranslations("Tft");
  return <p className="text-xs text-muted-foreground">{t("wikiNote")}</p>;
}
