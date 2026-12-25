import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { splitTrees, treeUsage, type BuildStats } from "@/games/wow/topbuilds";
import { getTalentTree, type TalentNode } from "@/games/wow/blizzard";
import { num } from "@/i18n/format";
import { specIdOf } from "@/games/wow/classes";
import { Tree } from "@/games/wow/components/armory";
import { IconImg } from "@/games/wow/components/icon-img";
import { TalentTree } from "@/games/wow/components/talent-tree";
import { CopyField } from "@/games/wow/components/copy-field";

const pct = (x: number) => `${Math.round(x * 100)} %`;
const icon = (f?: string | null) => (f ? `https://render.worldofwarcraft.com/us/icons/56/${f}.jpg` : null);
const wowhead = (lang: string, kind: "item" | "spell", id: number) => `https://www.wowhead.com/${lang === "fr" ? "fr/" : ""}${kind}=${id}`;

const Bar = ({ share }: { share: number }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
    <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(3, share * 100)}%` }} />
  </div>
);

/**
 * What the best players of a spec play: import strings, talent trees (class, spec, hero) with a readable tooltip, PvP talents, gear per slot
 * as cards (item picture, name, share, enchant by name), gems and races. Names, descriptions and icons come already in the visitor's language.
 */
export async function TopBuildView({ stats, cls, spec }: { stats: BuildStats; cls?: string; spec?: string }) {
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale()]);
  const l = lang === "fr" ? "fr" : "en";
  const card = "rounded-xl border border-border bg-card";
  const { classNodes, specNodes, heroes } = splitTrees(stats.tree);
  // The game's own tree (positions and links) when the spec is known and Blizzard answers: same drawing as the character sheet. Otherwise the plain layout.
  const specId = cls && spec ? specIdOf(cls, spec) : null;
  const game = specId ? await getTalentTree(specId, lang === "fr" ? "fr_FR" : "en_GB", "eu") : null;
  // The talent texts stay out of the page (they are read on the first tap, from /api/wow/talents): the trees weigh a third of it otherwise.
  const descUrl = specId && game ? `/api/wow/talents/${specId}?lang=${l}` : undefined;
  const light = (ns: TalentNode[]) => ns.map((n) => ({ ...n, talents: n.talents.map((x) => ({ ...x, desc: "" })) }));
  const gameClass = game ? treeUsage(game.classNodes, stats.tree.filter((n) => n.sub === 0)) : null;
  const gameSpec = game ? treeUsage(game.specNodes, stats.tree.filter((n) => n.sub === 0)) : null;
  return (
    <div className="space-y-8">
      <p className="text-sm text-muted-foreground">
        {t("topBasis", { n: stats.players })}
        {stats.avgIlvl ? ` ${t("topAvgIlvl", { n: stats.avgIlvl })}` : ""}
      </p>
      {stats.secondary && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("topStats")}</h2>
          <p className="text-xs text-muted-foreground">{t("topStatsHelp")}</p>
          <ol className={`${card} grid gap-x-6 gap-y-3 p-3 sm:grid-cols-2`}>
            {stats.secondary.map((s, i) => (
              <li key={s.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold"><span className="score mr-2 text-muted-foreground">{i + 1}</span>{t(`stat_${s.key}`)}</span>
                  <span className="score font-bold text-brand-text">{num(s.pct, l, 1)} %</span>
                </div>
                <Bar share={s.rating / Math.max(1, stats.secondary![0].rating)} />
                <p className="text-xs text-muted-foreground">
                  {t("topStatPoints", { n: num(s.rating, l) })}
                  {s.first >= 0.05 ? ` · ${t("topStatFirst", { pct: Math.round(s.first * 100) })}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
      {stats.codes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("topCodes")}</h2>
          {/* Only the most played build, as a button: the long string and the second line (one player each) told nothing. */}
          <div className={`${card} flex flex-wrap items-center justify-between gap-3 p-3`}>
            <p className="text-sm font-semibold">{t("topCodeShare", { pct: Math.round(stats.codes[0].share * 100) })}</p>
            <CopyField compact value={stats.codes[0].code} copy={t("topCopyBuild")} copied={t("topCopied")} label={t("topCodes")} />
          </div>
        </section>
      )}
      {stats.tree.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">{t("buildsTalents")}</h2>
          <p className="text-xs text-muted-foreground">{t("topTreeHelp")}</p>
          {game && gameClass && gameSpec ? (
            <div className="grid gap-6 rounded-xl border border-border bg-card p-4 lg:grid-cols-2">
              <Tree title={t("topTreeClass")} nodes={light(game.classNodes)} descUrl={descUrl} selected={new Set()} tone={(n) => gameClass.tones[n.id] ?? "off"} usage={gameClass.usage} hint={t("topTreePick")} />
              <Tree title={t("topTreeSpec")} nodes={light(game.specNodes)} descUrl={descUrl} selected={new Set()} tone={(n) => gameSpec.tones[n.id] ?? "off"} usage={gameSpec.usage} hint={t("topTreePick")} />
            </div>
          ) : (
            <>
              <TalentTree nodes={classNodes} title={t("topTreeClass")} lang={l} hint={t("topTreePick")} />
              <TalentTree nodes={specNodes} title={t("topTreeSpec")} lang={l} hint={t("topTreePick")} />
            </>
          )}
          {heroes.map((h, i) => (
            <TalentTree key={h} nodes={stats.tree.filter((n) => n.sub === h)} title={t("topTreeHero", { n: i + 1 })} lang={l} hint={t("topTreePick")} />
          ))}
        </section>
      )}
      {stats.pvp && stats.pvp.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("pvpTalentsTitle")}</h2>
          <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {stats.pvp.map((x) => (
              <li key={x.id} className="space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-medium"><IconImg src={icon(x.icon)} label={x.name} short="PvP" size={28} /><span className="truncate">{x.name}</span></span>
                  <span className="score text-muted-foreground">{pct(x.share)}</span>
                </div>
                <Bar share={x.share} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {stats.items.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("buildsGear")}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {stats.items.map((g) => {
              const enchs = stats.enchants.find((e) => e.slot === g.slot)?.best ?? [];
              const [main, ...alts] = g.items;
              if (!main) return null;
              const slot = t(`bslot_${g.slot}` as "bslot_head");
              return (
                <li key={g.slot} className={`${card} space-y-2.5 p-3`}>
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{slot}</p>
                  <Link href={`/wow/guides/butin/objet/${main.id}`} className="flex items-center gap-3 hover:underline">
                    <IconImg src={icon(main.icon)} label={main.name} short={slot.slice(0, 2)} size={52} className="!rounded-lg border-2 border-purple-500/70" />
                    <span className="min-w-0 space-y-0.5">
                      <span className="block font-semibold leading-tight">{main.name}</span>
                      <span className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="score font-bold text-brand-text">{pct(main.share)}</span>
                        {main.ilvl ? <span className="score text-muted-foreground">ilvl {main.ilvl}</span> : null}
                        {main.set && <span className="rounded bg-purple-500/20 px-1.5 text-xs font-semibold uppercase" title={main.set}>{t("badgeSet")}</span>}
                        {main.craft && <span className="rounded bg-brand/20 px-1.5 text-xs font-semibold uppercase">{t("badgeCraft")}</span>}
                        {main.embellished && <span className="rounded bg-info/20 px-1.5 text-xs font-semibold uppercase">{t("badgeEmbellished")}</span>}
                      </span>
                    </span>
                  </Link>
                  {enchs.length > 0 && (
                    <ul className="space-y-1.5">
                      {enchs.map((e) => (
                        <li key={e.id} className="space-y-0.5 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm">
                          <a href={e.name ? undefined : wowhead(lang, "spell", e.id)} className="flex items-center justify-between gap-2">
                            <span className="min-w-0 truncate">
                              <span className="mr-1.5 text-info-text" aria-hidden>✦</span>
                              {e.name ?? `${t("topEnchant")} ${e.id}`}
                            </span>
                            <span className="score shrink-0 text-xs text-muted-foreground">{pct(e.share)}</span>
                          </a>
                          <Bar share={e.share} />
                        </li>
                      ))}
                    </ul>
                  )}
                  {alts.length > 0 && (
                    <ul className="space-y-1 border-t border-border pt-2">
                      {alts.map((i) => (
                        <li key={i.id}>
                          <Link href={`/wow/guides/butin/objet/${i.id}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground hover:underline">
                            <IconImg src={icon(i.icon)} label={i.name} short={slot.slice(0, 2)} size={28} />
                            <span className="min-w-0 flex-1 truncate">{i.name}</span>
                            <span className="score text-xs">{pct(i.share)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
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
                  <span className="score text-muted-foreground">{pct(r.share)}</span>
                </div>
                <Bar share={r.share} />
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
                <Link href={`/wow/guides/butin/objet/${g.id}`} className={`${card} flex min-h-11 items-center gap-2 px-2.5 py-1.5 text-sm hover:border-brand/60`}>
                  <IconImg src={icon(g.icon)} label={g.name ?? `#${g.id}`} short="G" size={28} />
                  <span>{g.name ?? `#${g.id}`}</span> <span className="score text-muted-foreground">{pct(g.share)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
