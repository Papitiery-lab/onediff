/* eslint-disable @next/next/no-img-element */
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getChampions, getItems, getRunes, patchLabel, type Lang } from "../data/ddragon";
import { getChampionStats } from "../tierlist/data";
import type { BuildChoice } from "../tierlist/store";

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

function Rate({ c, total, lang }: { c: BuildChoice; total: number; lang: Lang }) {
  const f = (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 });
  return (
    <span className="text-xs text-muted-foreground">
      {f(pct(c.games, total))} % · <span className={cn("font-medium", pct(c.wins, c.games) >= 50 ? "text-success" : "text-danger")}>{f(pct(c.wins, c.games))} %</span>
    </span>
  );
}

/**
 * Builds, runes and matchups counted by 1DIFF from ranked games (Emerald and above, current patch).
 * Hidden until the nightly collection has seen enough games of this champion.
 */
export async function ChampionStats({ championId, role }: { championId: number; role?: string }) {
  const [t, lang, stats] = await Promise.all([getTranslations("LolChampStats"), getLocale() as Promise<Lang>, getChampionStats(championId, role)]);
  if (!stats || stats.builds.games < 10) return null;
  const [items, runes, champions] = await Promise.all([getItems(lang), getRunes(lang), getChampions(lang)]);
  const { builds, roles } = stats;
  const total = builds.games;
  const itemById = new Map(items.map((i) => [i.id, i]));
  const keystones = new Map(runes.flatMap((r) => r.keystones.map((k) => [String(k.id), k] as const)));
  const champByKey = new Map(champions.map((c) => [c.key, c]));
  // Finished items only (legendary and boots): components and consumables say little about a build.
  const finished = builds.item.filter((c) => ["legendaires", "bottes"].includes(itemById.get(c.key)?.kind ?? "")).slice(0, 8);
  const lane = builds.vs.filter((c) => c.games >= 3 && champByKey.has(c.key)).sort((a, b) => b.games - a.games).slice(0, 8);
  return (
    <section className="space-y-4" aria-labelledby="champ-stats">
      <div className="space-y-1">
        <h2 id="champ-stats">{t("title")}</h2>
        <p className="text-xs text-muted-foreground">{t("scope", { n: total, patch: patchLabel(stats.patch) })}</p>
      </div>
      {roles.length > 1 && (
        <nav aria-label={t("roles")} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {roles.map((r) => (
            <Link
              key={r.role}
              href={`/lol/champions/${champByKey.get(String(championId))?.id ?? ""}?role=${r.role}`}
              aria-current={r.role === stats.role ? "page" : undefined}
              className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm", r.role === stats.role ? "border-brand bg-brand/15 font-semibold text-brand-text" : "border-border hover:border-info")}
            >
              {t(`role${r.role}` as "roleTOP")}
            </Link>
          ))}
        </nav>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">{t("runes")}</h3>
          <ul className="space-y-1.5">
            {builds.keystone.slice(0, 4).map((c) => {
              const k = keystones.get(c.key);
              return (
                <li key={c.key} className="flex items-center gap-2">
                  {k && <img src={k.icon} alt="" width={32} height={32} loading="lazy" className="size-8 shrink-0" />}
                  <span className="min-w-0 flex-1 truncate text-sm">{k?.name ?? c.key}</span>
                  <Rate c={c} total={total} lang={lang} />
                </li>
              );
            })}
          </ul>
        </div>
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">{t("items")}</h3>
          <ul className="space-y-1.5">
            {finished.map((c) => {
              const i = itemById.get(c.key);
              return (
                <li key={c.key} className="flex items-center gap-2">
                  {i && <img src={i.icon} alt="" width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded" />}
                  <span className="min-w-0 flex-1 truncate text-sm">{i?.name ?? c.key}</span>
                  <Rate c={c} total={total} lang={lang} />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {lane.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">{t("matchups")}</h3>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {lane.map((c) => {
              const ch = champByKey.get(c.key)!;
              return (
                <li key={c.key} className="flex items-center gap-2">
                  <img src={ch.icon} alt="" width={28} height={28} loading="lazy" className="size-7 shrink-0 rounded" />
                  <Link href={`/lol/champions/${ch.id}`} className="min-w-0 flex-1 truncate text-sm hover:underline">
                    {ch.name}
                  </Link>
                  <span className={cn("font-mono text-xs", pct(c.wins, c.games) >= 50 ? "text-success" : "text-danger")}>
                    {pct(c.wins, c.games).toLocaleString(lang === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 1 })} %
                  </span>
                  <span className="text-xs text-muted-foreground">{t("games", { n: c.games })}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </section>
  );
}
