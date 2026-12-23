/* eslint-disable @next/next/no-img-element -- Blizzard CDN icons */
import { getLocale, getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { getForeverAuctionIndex, getForeverPrices, getForeverPricesAt, QUALITY_COLOR, searchItemIds, type ForeverPrice } from "@/games/wow/blizzard";
import {
  CAMP_CITIES,
  CAMP_LABEL,
  CAMPS,
  CATEGORIES,
  countCategories,
  houseId,
  matches,
  MODE_LABEL,
  MODES,
  parseCamp,
  parseMode,
  SLOTS,
  sortRows,
  splitMoney,
  type Camp,
  type Lang,
  type Mode,
  type SortKey,
} from "@/games/wow/forever-ah-model";
import { getItemLabels, getItemMetas, type ItemLabel } from "@/games/wow/forever-item-meta";
import { AhRemember } from "@/games/wow/components/ah-remember";
import { isRegion, type WowRegion } from "@/games/wow/model";

const TEXT = {
  camp: { fr: "Hôtel des ventes", en: "Auction house" },
  server: { fr: "Type de serveur", en: "Server type" },
  filters: { fr: "Catégories", en: "Categories" },
  all: { fr: "Toutes les catégories", en: "All categories" },
  slot: { fr: "Emplacement", en: "Slot" },
  item: { fr: "Objet", en: "Item" },
  price: { fr: "Prix", en: "Price" },
  offers: { fr: "Offres", en: "Offers" },
  shown: { fr: "{n} objets affichés sur {total}", en: "{n} items shown out of {total}" },
  more: { fr: "Afficher plus", en: "Show more" },
  preparing: { fr: "Classement des objets en préparation ({pct} %) : les nombres grandissent à chaque visite.", en: "Sorting the items ({pct}%): the numbers grow with each visit." },
  empty: { fr: "Aucun objet ne correspond à ces filtres.", en: "No item matches these filters." },
  pricesAt: { fr: "Prix relevés à {time}.", en: "Prices read at {time}." },
  note: {
    fr: "Prix à l'unité, mis à jour environ toutes les heures. Chaque camp a son propre marché ; l'hôtel neutre sert les deux camps, avec une taxe plus élevée. Le type de serveur (normal, JcJ, jeu de rôle) a lui aussi son marché : si tu ne sais pas, garde « Normal ».",
    en: "Per-unit prices, updated about every hour. Each faction has its own market; the neutral house serves both factions, with a higher cut. The server type (normal, PvP, roleplay) also has its own market: if unsure, keep \"Normal\".",
  },
} satisfies Record<string, Record<Lang, string>>;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

const PAGE = 60;
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type Params = { region: WowRegion; camp: Camp; mode: Mode; cat: string; sub: string; slot: string; objet: string; tri: SortKey; dir: "asc" | "desc"; n: number };
function href(p: Params, patch: Partial<Params>): string {
  const q: Params = { ...p, ...patch };
  const u = new URLSearchParams();
  u.set("camp", q.camp);
  u.set("mode", q.mode);
  if (q.cat) u.set("cat", q.cat);
  if (q.sub) u.set("sub", q.sub);
  if (q.slot) u.set("slot", q.slot);
  if (q.objet) u.set("objet", q.objet);
  if (q.tri !== "offres") u.set("tri", q.tri);
  if (q.dir !== "desc") u.set("dir", q.dir);
  if (q.n !== PAGE) u.set("n", String(q.n));
  const s = u.toString();
  return `/wow/forever/hotel-des-ventes${s ? `?${s}` : ""}`;
}

/** Gold, silver and copper as coin icons. */
export function Coins({ copper }: { copper: number }) {
  const { g, s, k } = splitMoney(copper);
  const parts: { v: number; c: string; l: string }[] = [
    { v: g, c: "bg-[#f2c230]", l: "or" },
    { v: s, c: "bg-[#b9c0c8]", l: "argent" },
    { v: k, c: "bg-[#c9783c]", l: "cuivre" },
  ];
  const shown = parts.filter((p, i) => p.v > 0 || (i === 2 && g === 0 && s === 0));
  return (
    <span className="score inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
      {shown.map((p) => (
        <span key={p.l} className="inline-flex items-center gap-0.5">
          {p.v.toLocaleString("fr-FR")}
          <span role="img" aria-label={p.l} className={`inline-block size-3 rounded-full border border-black/25 ${p.c}`} />
        </span>
      ))}
    </span>
  );
}

function Tree({ p, counts, total, lang }: { p: Params; counts: Map<string, number>; total: number; lang: Lang }) {
  const row = (active: boolean, depth: 0 | 1) => `flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 text-sm ${depth ? "pl-6" : ""} ${active ? "bg-brand/15 font-semibold text-brand-text" : "text-foreground hover:bg-muted/60"}`;
  return (
    <nav aria-label={TEXT.filters[lang]} className="space-y-0.5">
      <Link href={href(p, { cat: "", sub: "", slot: "", n: PAGE })} className={row(!p.cat, 0)}>
        <span>{TEXT.all[lang]}</span>
        <span className="score text-xs text-muted-foreground">{total.toLocaleString("fr-FR")}</span>
      </Link>
      {CATEGORIES.map((c) => {
        const n = counts.get(c.key) ?? 0;
        const open = p.cat === c.key;
        if (n === 0 && !open) return null;
        return (
          <div key={c.key}>
            <Link href={href(p, { cat: c.key, sub: "", slot: "", n: PAGE })} className={row(open && !p.sub, 0)} aria-expanded={open}>
              <span>{c.label[lang]}</span>
              <span className="score text-xs text-muted-foreground">{n.toLocaleString("fr-FR")}</span>
            </Link>
            {open &&
              c.subs?.map((s) => {
                const m = counts.get(`${c.key}/${s.key}`) ?? 0;
                if (m === 0 && p.sub !== s.key) return null;
                return (
                  <Link key={s.key} href={href(p, { sub: s.key, slot: "", n: PAGE })} className={row(p.sub === s.key, 1)}>
                    <span>{s.label[lang]}</span>
                    <span className="score text-xs text-muted-foreground">{m.toLocaleString("fr-FR")}</span>
                  </Link>
                );
              })}
          </div>
        );
      })}
    </nav>
  );
}

/** Prices of the WoW Forever auction houses: a camp, a category tree with counts, and a sortable table. */
export async function ForeverAuctions({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, t, locale] = await Promise.all([searchParams, getTranslations("WowAh"), getLocale()]);
  const lang: Lang = locale === "en" ? "en" : "fr";
  const loc = lang === "en" ? "en_GB" : "fr_FR";
  const region: WowRegion = isRegion(one(sp.region)) ? (one(sp.region) as WowRegion) : "eu";
  const p: Params = {
    region,
    camp: parseCamp(one(sp.camp)),
    mode: parseMode(one(sp.mode)),
    cat: CATEGORIES.some((c) => c.key === one(sp.cat)) ? one(sp.cat) : "",
    sub: one(sp.sub),
    slot: one(sp.slot),
    objet: one(sp.objet).trim().slice(0, 60),
    tri: one(sp.tri) === "prix" ? "prix" : "offres",
    dir: one(sp.dir) === "asc" ? "asc" : "desc",
    n: Math.min(500, Math.max(PAGE, Number(one(sp.n)) || PAGE)),
  };
  const index = await getForeverAuctionIndex(region, loc);
  if (!index) return <EmptyState>{t("unavailable")}</EmptyState>;
  const house = houseId(p.camp, p.mode);
  const all = await getForeverPrices(region, index.rulesets[0].id, house);
  const at = getForeverPricesAt(region, house);
  const lookup = /^\d+$/.test(p.objet) ? Number(p.objet) : 0;
  const byName = p.objet && !lookup ? new Set(await searchItemIds(p.objet, loc, region)) : null;

  const searched = lookup ? (all ?? []).filter((r) => r.id === lookup) : byName ? (all ?? []).filter((r) => byName.has(r.id)) : (all ?? []);
  const byDemand = [...searched].sort((a, b) => b.qty - a.qty);
  const { metas, coverage } = all ? await getItemMetas(region, byDemand.map((r) => r.id)) : { metas: new Map(), coverage: 1 };
  const counts = countCategories(metas.values());
  const pool = byDemand.filter((r) => matches(metas.get(r.id), p));
  const sorted = sortRows(pool, p.tri, p.dir);

  const wanted = sorted.slice(0, p.n + 20);
  const labels = await getItemLabels(region, wanted.map((r) => r.id), lang);
  // An item Blizzard gives no name for is hidden (a bare number helps nobody), unless it was looked up by its number.
  const named = wanted.map((r) => ({ r, it: labels.get(r.id) ?? null })).filter((x) => lookup || x.it?.name).slice(0, p.n);
  const armor = CATEGORIES.find((c) => c.key === "armor");
  const sortLink = (key: SortKey) => href(p, { tri: key, dir: p.tri === key && p.dir === "desc" ? "asc" : "desc", n: PAGE });
  const arrow = (key: SortKey) => (p.tri === key ? (p.dir === "desc" ? " ↓" : " ↑") : "");

  return (
    <div className="space-y-5">
      <nav aria-label={TEXT.camp[lang]} className="flex flex-wrap gap-2">
        {CAMPS.map((c) => (
          <Link key={c} href={href(p, { camp: c, n: PAGE })} className={`flex min-h-12 flex-col justify-center rounded-2xl border px-4 py-1.5 ${c === p.camp ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
            <span className="text-sm font-medium">{CAMP_LABEL[c][lang]}</span>
            <span className="text-[11px] leading-tight opacity-80">{CAMP_CITIES[c][lang]}</span>
          </Link>
        ))}
      </nav>
      <AhRemember camp={p.camp} mode={p.mode} explicit={one(sp.camp) !== "" || one(sp.mode) !== ""} />
      <form action="/wow/forever/hotel-des-ventes" className="flex gap-2">
        <input type="hidden" name="camp" value={p.camp} />
        <input type="hidden" name="mode" value={p.mode} />
        {p.cat && <input type="hidden" name="cat" value={p.cat} />}
        <input name="objet" defaultValue={p.objet} aria-label={t("lookup")} placeholder={t("lookup")} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm focus:border-info focus:outline-none" />
        <button className="btn-press h-11 rounded-xl bg-brand px-4 text-sm font-bold text-on-brand">{t("search")}</button>
      </form>
      {!all && <EmptyState>{t("housesDown")}</EmptyState>}
      {all && (
        <div className="grid gap-5 lg:grid-cols-[17rem_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <details className="rounded-xl border border-border bg-card lg:hidden">
              <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold">
                {TEXT.filters[lang]}
                {p.cat && <span className="ml-2 font-normal text-muted-foreground">· {CATEGORIES.find((c) => c.key === p.cat)?.label[lang]}</span>}
              </summary>
              <div className="border-t border-border p-2">
                <Tree p={p} counts={counts} total={searched.length} lang={lang} />
              </div>
            </details>
            <div className="hidden rounded-xl border border-border bg-card p-2 lg:block">
              <Tree p={p} counts={counts} total={searched.length} lang={lang} />
            </div>
            <div className="mt-3 hidden space-y-1.5 lg:block">
              <p className="px-1 text-xs font-semibold text-muted-foreground">{TEXT.server[lang]}</p>
              <ServerType p={p} lang={lang} />
            </div>
          </aside>
          <section className="min-w-0 space-y-3">
            {p.cat === "armor" && armor && (
              <nav aria-label={TEXT.slot[lang]} className="flex flex-wrap gap-1.5">
                {SLOTS.map((s) => (
                  <Link key={s.key} href={href(p, { slot: p.slot === s.key ? "" : s.key, n: PAGE })} className={`inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-medium ${p.slot === s.key ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
                    {s.label[lang]}
                  </Link>
                ))}
              </nav>
            )}
            {coverage < 0.98 && <p className="rounded-lg border border-border bg-card/60 p-2.5 text-xs text-muted-foreground">{fill(TEXT.preparing[lang], { pct: Math.round(coverage * 100) })}</p>}
            {named.length === 0 ? (
              <p className="text-muted-foreground">{p.objet && lookup === 0 && byName?.size === 0 ? t("noItem") : TEXT.empty[lang]}</p>
            ) : (
              <>
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                      <tr>
                        <th scope="col" className="w-full px-3 py-2 font-semibold">
                          {TEXT.item[lang]}
                        </th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold" aria-sort={p.tri === "prix" ? (p.dir === "asc" ? "ascending" : "descending") : "none"}>
                          <Link href={sortLink("prix")} className="inline-flex min-h-9 items-center whitespace-nowrap hover:text-foreground">
                            {TEXT.price[lang]}
                            {arrow("prix")}
                          </Link>
                        </th>
                        <th scope="col" className="px-3 py-2 text-right font-semibold" aria-sort={p.tri === "offres" ? (p.dir === "asc" ? "ascending" : "descending") : "none"}>
                          <Link href={sortLink("offres")} className="inline-flex min-h-9 items-center whitespace-nowrap hover:text-foreground">
                            {TEXT.offers[lang]}
                            {arrow("offres")}
                          </Link>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {named.map(({ r, it }) => (
                        <ItemRow key={r.id} r={r} it={it} />
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                  <span>{fill(TEXT.shown[lang], { n: named.length, total: pool.length.toLocaleString("fr-FR") })}</span>
                  {pool.length > named.length && p.n < 500 && (
                    <Link href={href(p, { n: p.n + 200 })} className="inline-flex min-h-11 items-center font-medium text-brand-text hover:underline">
                      {TEXT.more[lang]}
                    </Link>
                  )}
                </div>
              </>
            )}
            <div className="space-y-1.5 lg:hidden">
              <p className="text-xs font-semibold text-muted-foreground">{TEXT.server[lang]}</p>
              <ServerType p={p} lang={lang} />
            </div>
          </section>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {at && `${fill(TEXT.pricesAt[lang], { time: new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(at).replace(":", lang === "en" ? ":" : " h ")})} `}
        {TEXT.note[lang]}
      </p>
    </div>
  );
}

function ServerType({ p, lang }: { p: Params; lang: Lang }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {MODES.map((m) => (
        <Link key={m} href={href(p, { mode: m, n: PAGE })} className={`inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-medium ${m === p.mode ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
          {MODE_LABEL[m][lang]}
        </Link>
      ))}
    </div>
  );
}

function ItemRow({ r, it }: { r: ForeverPrice; it: ItemLabel | null }) {
  // Grey and white names vanish on the light theme: common items keep the text colour.
  const color = it && it.quality !== "COMMON" && it.quality !== "POOR" ? QUALITY_COLOR[it.quality] : undefined;
  return (
    <tr>
      <td className="w-full max-w-0 px-3 py-2">
        <span className="flex items-center gap-2.5">
          {it?.icon ? <img src={it.icon} alt="" width={32} height={32} className="size-8 shrink-0 rounded-md border-2" style={{ borderColor: color ?? (it ? QUALITY_COLOR[it.quality] : undefined) }} loading="lazy" /> : <span className="size-8 shrink-0 rounded-md bg-muted" />}
          <span className="truncate font-medium" style={{ color }}>
            {it?.name ?? `#${r.id}`}
          </span>
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        <Coins copper={r.min} />
      </td>
      <td className="score px-3 py-2 text-right text-muted-foreground">{r.qty.toLocaleString("fr-FR")}</td>
    </tr>
  );
}
