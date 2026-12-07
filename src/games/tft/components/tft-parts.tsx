/* eslint-disable @next/next/no-img-element -- Data Dragon icons, already sized by Riot */
import { getTranslations } from "next-intl/server";
import { Autocomplete } from "@/components/common/autocomplete";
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

export function IconGrid({ items }: { items: { id: string; name: string; icon: string }[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
      {items.map((c) => (
        <li key={c.id} className="flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2 text-center">
          <img src={c.icon} alt="" width={64} height={64} loading="lazy" className="size-16 rounded-lg" />
          <span className="w-full text-sm leading-tight font-medium">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}

export async function TftSources() {
  const t = await getTranslations("Tft");
  return <PageSources>{t("sourceDdragon")}</PageSources>;
}
