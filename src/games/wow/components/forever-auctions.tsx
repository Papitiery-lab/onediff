/* eslint-disable @next/next/no-img-element -- Blizzard CDN icons */
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { getForeverAuctionIndex, getForeverItem, getForeverPrices, QUALITY_COLOR, type ForeverPrice } from "@/games/wow/blizzard";
import { isRegion, type WowRegion } from "@/games/wow/model";

/** Copper to "12g 34s 56c". */
export const money = (c: number) => {
  const g = Math.floor(c / 10000);
  const s = Math.floor((c % 10000) / 100);
  const k = c % 100;
  return [g && `${g.toLocaleString("fr-FR")}g`, (g || s) && `${s}s`, `${k}c`].filter(Boolean).join(" ");
};

const SHOWN = 40;
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Prices of the WoW Forever auction houses: pick the ruleset and the house, see what is traded most and what is worth most, look an item up by its number. */
export async function ForeverAuctions({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, t, locale] = await Promise.all([searchParams, getTranslations("WowAh"), getLocale()]);
  const loc = locale === "en" ? "en_GB" : "fr_FR";
  const region: WowRegion = isRegion(one(sp.region)) ? (one(sp.region) as WowRegion) : "eu";
  const index = await getForeverAuctionIndex(region, loc, Number(one(sp.ruleset)) || undefined);
  if (!index) return <EmptyState>{t("unavailable")}</EmptyState>;
  const ruleset = index.rulesets.find((r) => r.id === Number(one(sp.ruleset)))?.id ?? index.rulesets[0].id;
  const house = index.houses.includes(Number(one(sp.house))) ? Number(one(sp.house)) : index.houses[0];
  const sort = one(sp.tri) === "valeur" ? "valeur" : "echanges";
  const lookup = Number(one(sp.objet)) || 0;
  const all = await getForeverPrices(region, ruleset, house, loc);
  const href = (patch: Record<string, string | number>) => {
    const q = new URLSearchParams({ region, ruleset: String(ruleset), house: String(house), tri: sort, ...(lookup ? { objet: String(lookup) } : {}), ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    return `/wow/forever/hotel-des-ventes?${q}`;
  };
  const pill = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  let rows: ForeverPrice[] = [];
  if (all) {
    rows = lookup ? all.filter((p) => p.id === lookup) : (sort === "valeur" ? all.filter((p) => p.listings >= 2).sort((a, b) => b.median - a.median) : [...all].sort((a, b) => b.qty - a.qty)).slice(0, SHOWN);
  }
  const items = await Promise.all(rows.map((r) => getForeverItem(r.id, loc, region)));
  return (
    <div className="space-y-5">
      <nav aria-label={t("rulesets")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {index.rulesets.map((r) => (
          <Link key={r.id} href={href({ ruleset: r.id, house: "" })} className={pill(r.id === ruleset)}>
            {r.name}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("houses")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {index.houses.map((h) => (
          <Link key={h} href={href({ house: h })} className={pill(h === house)}>
            {t("house", { n: h })}
          </Link>
        ))}
      </nav>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex gap-2">
          <Link href={href({ tri: "echanges", objet: "" })} className={pill(sort === "echanges" && !lookup)}>
            {t("sortTraded")}
          </Link>
          <Link href={href({ tri: "valeur", objet: "" })} className={pill(sort === "valeur" && !lookup)}>
            {t("sortValue")}
          </Link>
        </div>
        <form action="/wow/forever/hotel-des-ventes" className="flex flex-1 gap-2">
          <input type="hidden" name="region" value={region} />
          <input type="hidden" name="ruleset" value={ruleset} />
          <input type="hidden" name="house" value={house} />
          <input name="objet" inputMode="numeric" defaultValue={lookup || ""} aria-label={t("lookup")} placeholder={t("lookup")} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm focus:border-info focus:outline-none" />
          <button className="btn-press h-11 rounded-xl bg-brand px-4 text-sm font-bold text-on-brand">{t("search")}</button>
        </form>
      </div>
      {!all && <EmptyState>{t("housesDown")}</EmptyState>}
      {all && rows.length === 0 && <p className="text-muted-foreground">{lookup ? t("noItem") : t("empty")}</p>}
      {rows.length > 0 && (
        <ul className="grid gap-2 md:grid-cols-2">
          {rows.map((r, i) => {
            const it = items[i];
            const color = it ? QUALITY_COLOR[it.quality] : undefined;
            return (
              <li key={r.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                {it?.icon ? <img src={it.icon} alt="" width={40} height={40} className="size-10 shrink-0 rounded-md border-2" style={{ borderColor: color }} loading="lazy" /> : <span className="size-10 shrink-0 rounded-md bg-muted" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium" style={{ color }}>
                    {it?.name || t("itemN", { n: r.id })}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{t("stock", { qty: r.qty.toLocaleString("fr-FR"), listings: r.listings.toLocaleString("fr-FR") })}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="score block text-sm font-semibold">{money(r.min)}</span>
                  <span className="block text-xs text-muted-foreground">{t("median", { price: money(r.median) })}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}
