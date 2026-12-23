/* eslint-disable @next/next/no-img-element -- Blizzard CDN icons */
import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { getForeverAuctionIndex, getForeverItem, getForeverItemClass, getForeverPrices, getRetailItemLite, QUALITY_COLOR, searchItemIds, type ForeverHouse, type ForeverPrice } from "@/games/wow/blizzard";
import { isRegion, type WowRegion } from "@/games/wow/model";

/** Copper to "12g 34s 56c". */
export const money = (c: number) => {
  const g = Math.floor(c / 10000);
  const s = Math.floor((c % 10000) / 100);
  const k = c % 100;
  return [g && `${g.toLocaleString("fr-FR")}g`, (g || s) && `${s}s`, `${k}c`].filter(Boolean).join(" ");
};

const SHOWN = 40;
/** How many of the best-sorted items get their category read when a category is picked (40 reads at a time, stopping as soon as 40 items match; each read cached for days). */
const CANDIDATES = 1200;
const WARMED = new Set<string>();
/** Reads the item class of the top candidates of a house in the background, once per process and house. */
function warmClasses(region: string, house: number, ids: number[]) {
  const key = `${region}/${house}`;
  if (WARMED.has(key)) return;
  WARMED.add(key);
  after(async () => {
    for (let i = 0; i < ids.length; i += 24) await Promise.all(ids.slice(i, i + 24).map((id) => getForeverItemClass(id, region)));
  });
}
/** Categories as the game's auction house offers them, with the item class ids (Classic era) each one gathers. */
export const AH_CATEGORIES: { key: string; classes: number[] }[] = [
  { key: "weapon", classes: [2] },
  { key: "armor", classes: [4] },
  { key: "consumable", classes: [0] },
  { key: "tradegoods", classes: [7, 5] },
  { key: "recipe", classes: [9] },
  { key: "container", classes: [1, 11] },
  { key: "projectile", classes: [6] },
  { key: "misc", classes: [15, 12, 13, 10] },
];

/** "Alliance Auction House" -> "Alliance", numbered when a name comes five times ("Alliance 2"): Blizzard gives no city for the houses. Pure. */
export function houseLabels(houses: ForeverHouse[], t: (k: "houseAlliance" | "houseHorde" | "houseBlackwater" | "house", v?: { n: number }) => string): Map<number, string> {
  const kind = (h: ForeverHouse) => (/alliance/i.test(h.name) ? "houseAlliance" : /horde/i.test(h.name) ? "houseHorde" : /blackwater/i.test(h.name) ? "houseBlackwater" : null);
  const total = new Map<string, number>();
  for (const h of houses) total.set(kind(h) ?? "", (total.get(kind(h) ?? "") ?? 0) + 1);
  const seen = new Map<string, number>();
  return new Map(
    houses.map((h) => {
      const k = kind(h);
      if (!k) {
        const own = h.name.replace(/auction house|hôtel des ventes/gi, "").trim();
        return [h.id, /\p{L}/u.test(own) ? own : t("house", { n: h.id })];
      }
      const n = (seen.get(k) ?? 0) + 1;
      seen.set(k, n);
      return [h.id, (total.get(k) ?? 1) > 1 ? `${t(k)} ${n}` : t(k)];
    }),
  );
}
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Prices of the WoW Forever auction houses: pick the house and a category, see what is traded most and what is worth most, look an item up by name or number. */
export async function ForeverAuctions({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, t, locale] = await Promise.all([searchParams, getTranslations("WowAh"), getLocale()]);
  const loc = locale === "en" ? "en_GB" : "fr_FR";
  const region: WowRegion = isRegion(one(sp.region)) ? (one(sp.region) as WowRegion) : "eu";
  const index = await getForeverAuctionIndex(region, loc);
  if (!index) return <EmptyState>{t("unavailable")}</EmptyState>;
  // Blizzard answers the same houses and auctions whatever the ruleset: the first one is read and no choice is offered.
  const ruleset = index.rulesets[0].id;
  const house = index.houses.some((h) => h.id === Number(one(sp.house))) ? Number(one(sp.house)) : index.houses[0].id;
  const labels = houseLabels(index.houses, t);
  const sort = one(sp.tri) === "valeur" ? "valeur" : "echanges";
  const query = one(sp.objet).trim();
  const lookup = /^\d+$/.test(query) ? Number(query) : 0;
  const cat = AH_CATEGORIES.find((c) => c.key === one(sp.cat)) ?? null;
  const byName = query && !lookup ? new Set(await searchItemIds(query, loc, region)) : null;
  const all = await getForeverPrices(region, ruleset, house);
  const href = (patch: Record<string, string | number>) => {
    const q = new URLSearchParams({ region, house: String(house), tri: sort, ...(cat ? { cat: cat.key } : {}), ...(query ? { objet: query } : {}), ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) });
    return `/wow/forever/hotel-des-ventes?${q}`;
  };
  const pill = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  let rows: ForeverPrice[] = [];
  if (all) {
    const sorted = byName ? all.filter((p) => byName.has(p.id)).sort((a, b) => b.qty - a.qty) : lookup ? all.filter((p) => p.id === lookup) : sort === "valeur" ? all.filter((p) => p.listings >= 2).sort((a, b) => b.median - a.median) : [...all].sort((a, b) => b.qty - a.qty);
    if (cat && !lookup) {
      const pool = sorted.slice(0, CANDIDATES);
      const kept: ForeverPrice[] = [];
      for (let i = 0; i < pool.length && kept.length < SHOWN; i += 40) {
        const chunk = pool.slice(i, i + 40);
        const classes = await Promise.all(chunk.map((p) => getForeverItemClass(p.id, region)));
        chunk.forEach((p, k) => {
          const c = classes[k];
          if (c !== null && cat.classes.includes(c) && kept.length < SHOWN) kept.push(p);
        });
      }
      rows = kept;
    } else {
      rows = sorted.slice(0, lookup ? SHOWN : SHOWN + 30);
      // Opening a category scans item classes: warm them (once per house per process, kept for days) after this page is sent,
      // so the first click on a category finds them already read. Reads stay under the 24 parallel ones.
      if (!lookup && !byName) warmClasses(region, house, sorted.slice(0, CANDIDATES).map((p) => p.id));
    }
  }
  const fetched = await Promise.all(rows.map(async (r) => (await getForeverItem(r.id, loc, region)) ?? (await getRetailItemLite(r.id, loc, region))));
  // An item Blizzard gives no name for is hidden (a bare number helps nobody), unless it was looked up by its number.
  const named = rows.map((r, i) => ({ r, it: fetched[i] })).filter((x) => lookup || x.it?.name).slice(0, SHOWN);
  rows = named.map((x) => x.r);
  const items = named.map((x) => x.it);
  return (
    <div className="space-y-5">
      <nav aria-label={t("houses")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {index.houses.map((h) => (
          <Link key={h.id} href={href({ house: h.id })} className={pill(h.id === house)}>
            {labels.get(h.id)}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("categories")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link href={href({ cat: "" })} className={pill(!cat)}>
          {t("catAll")}
        </Link>
        {AH_CATEGORIES.map((c) => (
          <Link key={c.key} href={href({ cat: c.key })} className={pill(cat?.key === c.key)}>
            {t(`cat_${c.key}` as "cat_weapon")}
          </Link>
        ))}
      </nav>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex gap-2">
          <Link href={href({ tri: "echanges", objet: "" })} className={pill(sort === "echanges" && !query)}>
            {t("sortTraded")}
          </Link>
          <Link href={href({ tri: "valeur", objet: "" })} className={pill(sort === "valeur" && !query)}>
            {t("sortValue")}
          </Link>
        </div>
        <form action="/wow/forever/hotel-des-ventes" className="flex flex-1 gap-2">
          <input type="hidden" name="region" value={region} />
                    <input type="hidden" name="house" value={house} />
          {cat && <input type="hidden" name="cat" value={cat.key} />}
          <input name="objet" defaultValue={query} aria-label={t("lookup")} placeholder={t("lookup")} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm focus:border-info focus:outline-none" />
          <button className="btn-press h-11 rounded-xl bg-brand px-4 text-sm font-bold text-on-brand">{t("search")}</button>
        </form>
      </div>
      {!all && <EmptyState>{t("housesDown")}</EmptyState>}
      {all && rows.length === 0 && <p className="text-muted-foreground">{query ? t("noItem") : cat ? t("catEmpty") : t("empty")}</p>}
      {rows.length > 0 && (
        <ul className="grid gap-2 md:grid-cols-2">
          {rows.map((r, i) => {
            const it = items[i];
            // Grey and white names vanish on the light theme: common items keep the text colour.
            const color = it && it.quality !== "COMMON" && it.quality !== "POOR" ? QUALITY_COLOR[it.quality] : undefined;
            return (
              <li key={r.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                {it?.icon ? <img src={it.icon} alt="" width={40} height={40} className="size-10 shrink-0 rounded-md border-2" style={{ borderColor: color ?? (it ? QUALITY_COLOR[it.quality] : undefined) }} loading="lazy" /> : <span className="size-10 shrink-0 rounded-md bg-muted" />}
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
