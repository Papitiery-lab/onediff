import { DataStamp } from "@/games/wow/components/data-stamp";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { classLabel, specLabel } from "@/games/wow/classes";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { FOREVER_CLASSES, foreverIconSpec, foreverSpecs } from "@/games/wow/forever-classes";
import { FOREVER_LOGS, getForeverTop, getForeverZones } from "@/games/wow/forever-logs";
import { tierList, type TierRow } from "@/games/wow/forever-tier";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { CLASS_COLOR, TIER_COLOR } from "@/games/wow/components/pvp-tiers";

const HEALERS = new Set(["Restoration|Druid", "Holy|Paladin", "Holy|Priest", "Discipline|Priest", "Restoration|Shaman"]);
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (n: number) => Math.round(n).toLocaleString("fr-FR");

/** The Forever tier list of one boss, built from the best parses of every spec (cached by Warcraft Logs reads of 6 hours: 4 at a time, one role at a time, to spare the hourly quota). */
export async function ForeverTierList({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, t, locale] = await Promise.all([searchParams, getTranslations("WowRaid"), getLocale()]);
  const zones = await getForeverZones();
  const link = (
    <a href={`${FOREVER_LOGS}/zone/rankings`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand-text hover:underline">
      {t("openLogs")} ↗
    </a>
  );
  if (!zones) {
    return (
      <div className="space-y-3">
        <EmptyState>{t("unavailable")}</EmptyState>
        {link}
      </div>
    );
  }
  const zone = zones.find((z) => String(z.id) === one(sp.zone)) ?? zones[0];
  const boss = zone.encounters.find((e) => String(e.id) === one(sp.boss)) ?? zone.encounters[0];
  const heal = one(sp.role) === "heal";
  const href = (patch: Record<string, string | number>) => `/wow/forever/meta/tier-list?${new URLSearchParams({ zone: String(zone.id), boss: String(boss.id), role: heal ? "heal" : "dps", ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) })}`;
  const pill = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  const list = FOREVER_CLASSES.flatMap((cls) => foreverSpecs(cls).filter((s) => HEALERS.has(`${s}|${cls}`) === heal).map((spec) => ({ cls, spec })));
  const specs: { cls: string; spec: string; ranks: Awaited<ReturnType<typeof getForeverTop>> }[] = [];
  for (let i = 0; i < list.length; i += 4) {
    specs.push(...(await Promise.all(list.slice(i, i + 4).map(async (s) => ({ ...s, ranks: await getForeverTop(boss.id, s.cls, s.spec, heal ? "hps" : "dps") })))));
  }
  const rows = tierList(specs);
  return (
    <div className="space-y-4">
      <nav aria-label={t("zones")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {zones.map((z) => (
          <Link key={z.id} href={href({ zone: z.id, boss: z.encounters[0].id })} className={pill(z.id === zone.id)}>
            {z.name}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("bosses")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {zone.encounters.map((e) => (
          <Link key={e.id} href={href({ boss: e.id })} className={pill(e.id === boss.id)}>
            {e.name}
          </Link>
        ))}
      </nav>
      <nav aria-label={t("role")} className="flex gap-2">
        <Link href={href({ role: "dps" })} className={pill(!heal)}>
          {t("roleDps")}
        </Link>
        <Link href={href({ role: "heal" })} className={pill(heal)}>
          {t("roleHeal")}
        </Link>
      </nav>
      {rows.length > 0 && <DataStamp season={zone.name} at={Math.max(0, ...specs.flatMap((s) => (s.ranks ?? []).map((r) => r.at ?? 0))) || null} />}
      {specs.every((x) => x.ranks === null) ? (
        <EmptyState>{t("refused")}</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>{t("noRows")}</EmptyState>
      ) : (
        <div className="space-y-3">
          {(["S", "A", "B", "C"] as const).map((tier) => {
            const row = rows.filter((r: TierRow) => r.tier === tier);
            if (row.length === 0) return null;
            return (
              <div key={tier} className="flex items-stretch gap-3 rounded-xl border border-border bg-card p-2">
                <span className="score flex w-11 shrink-0 items-center justify-center rounded-lg text-2xl font-extrabold text-black sm:w-12" style={{ background: TIER_COLOR[tier] }}>
                  {tier}
                </span>
                <ul className="flex min-w-0 flex-1 flex-wrap gap-2">
                  {row.map((r: TierRow) => (
                    <li key={r.cls + r.spec} className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-sm" style={{ borderLeft: `4px solid ${CLASS_COLOR[r.cls] ?? "#888"}` }}>
                      <Link href={`/wow/forever/meta/raid?${new URLSearchParams({ zone: String(zone.id), boss: String(boss.id), classe: r.cls, spec: r.spec })}`} className="flex min-w-0 items-center gap-2 hover:text-brand-text">
                        <Suspense fallback={<span className="size-7" />}>
                          <ClassIcon cls={r.cls} spec={foreverIconSpec(r.spec)} size={28} />
                        </Suspense>
                        <span className="font-semibold">{specLabel(r.spec, locale)}</span> <span className="text-muted-foreground">{classLabel(r.cls, locale)}</span>
                      </Link>
                      <span className="score text-xs text-muted-foreground">{num(r.median)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-muted-foreground">{t("tierBasis")}</p>
      <p className="text-xs text-muted-foreground">
        {t("credit")} {link}
      </p>
    </div>
  );
}
