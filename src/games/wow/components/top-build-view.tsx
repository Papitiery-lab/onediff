import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getItemNames } from "@/games/wow/blizzard";
import type { BuildStats } from "@/games/wow/topbuilds";
import { IconImg } from "@/games/wow/components/icon-img";
import { TalentTree } from "@/games/wow/components/talent-tree";
import { CopyField } from "@/games/wow/components/copy-field";

const pct = (x: number) => `${Math.round(x * 100)} %`;
const icon = (f?: string | null) => (f ? `https://render.worldofwarcraft.com/us/icons/56/${f}.jpg` : null);
const wowhead = (kind: "item" | "spell", id: number) => `https://www.wowhead.com/${kind === "item" ? "item" : "spell"}=${id}`;

/** What the best players of a spec play: import strings, talents, gear per slot, enchants and gems, each with its share. */
export async function TopBuildView({ stats, localized = false }: { stats: BuildStats; localized?: boolean }) {
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale()]);
  // Item names in the visitor's language (Blizzard game data, cached for days); the English name from Raider.io stays when it cannot be read.
  const ids = [...new Set([...stats.items.flatMap((g) => g.items.map((i) => i.id)), ...stats.gems.map((g) => g.id)])].sort((x, y) => x - y);
  const names = new Map<number, string>(lang === "fr" && !localized ? Object.entries(await getItemNames(ids, "fr_FR")).map(([k, v]) => [Number(k), v]) : []);
  const nm = (id: number, fallback: string) => names.get(id) ?? fallback;
  const card = "rounded-xl border border-border bg-card";
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        {t("topBasis", { n: stats.players })}
        {stats.avgIlvl ? ` ${t("topAvgIlvl", { n: stats.avgIlvl })}` : ""}
      </p>
      {stats.codes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("topCodes")}</h2>
          <ul className="space-y-2">
            {stats.codes.map((c) => (
              <li key={c.code} className={`${card} space-y-2 p-3`}>
                <p className="text-sm font-semibold">{t("topCodeShare", { pct: Math.round(c.share * 100), n: c.count })}</p>
                <CopyField value={c.code} copy={t("topCopy")} copied={t("topCopied")} label={t("topCodes")} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {stats.tree.length > 0 && (() => {
        const main = stats.tree.filter((n) => n.sub === 0);
        const heroes = [...new Set(stats.tree.filter((n) => n.sub > 0).map((n) => n.sub))];
        return (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("buildsTalents")}</h2>
            <p className="text-xs text-muted-foreground">{t("topTreeHelp")}</p>
            <TalentTree nodes={main} title={t("topTreeMain")} pct={pct} />
            {heroes.map((h, i) => (
              <TalentTree key={h} nodes={stats.tree.filter((n) => n.sub === h)} title={t("topTreeHero", { n: i + 1 })} pct={pct} />
            ))}
          </section>
        );
      })()}
      {stats.items.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("buildsGear")}</h2>
          <ul className={`${card} divide-y divide-border px-3 sm:px-4`}>
            {stats.items.map((g) => {
              const ench = stats.enchants.find((e) => e.slot === g.slot)?.best[0];
              return (
                <li key={g.slot} className="grid gap-x-4 gap-y-0.5 py-2.5 text-sm sm:grid-cols-[9rem_1fr]">
                  <span className="flex items-center gap-2 text-muted-foreground"><IconImg src={icon(g.items[0]?.icon)} label={t(`bslot_${g.slot}` as "bslot_head")} short="" size={20} />{t(`bslot_${g.slot}` as "bslot_head")}</span>
                  <span className="space-y-0.5">
                    <span className="flex flex-wrap gap-x-4 gap-y-0.5">
                      {g.items.map((i, k) => (
                        <Link key={i.id} href={`/wow/guides/butin/objet/${i.id}`} className={`inline-flex items-center gap-1.5 hover:underline ${k === 0 ? "font-semibold" : "text-muted-foreground"}`}>
                          <IconImg src={icon(i.icon)} label={nm(i.id, i.name)} short={i.name.slice(0, 2)} size={28} />
                          {nm(i.id, i.name)} <span className="score text-xs">{pct(i.share)}{i.ilvl ? ` · ${i.ilvl}` : ""}</span>
                          {i.set && <span className="rounded bg-purple-500/20 px-1.5 text-[10px] font-semibold uppercase" title={i.set}>{t("badgeSet")}</span>}
                          {i.craft && <span className="rounded bg-brand/20 px-1.5 text-[10px] font-semibold uppercase">{t("badgeCraft")}</span>}
                          {i.embellished && <span className="rounded bg-info/20 px-1.5 text-[10px] font-semibold uppercase">{t("badgeEmbellished")}</span>}
                        </Link>
                      ))}
                    </span>
                    {ench && (
                      <a href={wowhead("spell", ench.id)} target="_blank" rel="noopener" className="block text-xs text-muted-foreground hover:underline">
                        <IconImg src={icon(ench.icon)} label={ench.name ?? `#${ench.id}`} short="E" size={16} className="mr-1 inline-block align-middle" />{ench.name ?? `${t("topEnchant")} #${ench.id}`} <span className="score">{pct(ench.share)}</span>
                      </a>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {stats.pvp && stats.pvp.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("pvpTalentsTitle")}</h2>
          <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {stats.pvp.map((x) => (
              <li key={x.id} className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-medium"><IconImg src={icon(x.icon)} label={x.name} short="PvP" size={24} /><span className="truncate">{x.name}</span></span>
                  <span className="score text-muted-foreground">{pct(x.share)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, x.share * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {stats.races.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("topRaces")}</h2>
          <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {stats.races.map((r) => (
              <li key={r.name} className="space-y-0.5">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span className="score text-muted-foreground">{t("topItemsUsed", { n: r.count })}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, r.share * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {stats.gems.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("topGems")}</h2>
          <ul className="flex flex-wrap gap-2">
            {stats.gems.map((g) => (
              <li key={g.id}>
                <Link href={`/wow/guides/butin/objet/${g.id}`} className={`${card} block px-2.5 py-1.5 text-sm hover:border-brand/60`}>
                  <span className="inline-flex items-center gap-1.5"><IconImg src={icon(g.icon)} label={g.name ?? `#${g.id}`} short="G" size={20} />{nm(g.id, g.name ?? `#${g.id}`)}</span> <span className="score text-muted-foreground">{pct(g.share)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
