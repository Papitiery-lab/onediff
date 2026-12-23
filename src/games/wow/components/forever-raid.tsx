import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { FOREVER_CLASSES, foreverIconSpec, foreverSpecs } from "@/games/wow/forever-classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { FOREVER_LOGS, getForeverTop, getForeverZones } from "@/games/wow/forever-logs";
import { Suspense } from "react";

const HEALERS = new Set(["Restoration|Druid", "Holy|Paladin", "Holy|Priest", "Discipline|Priest", "Restoration|Shaman"]);
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (n: number) => n.toLocaleString("fr-FR");

/** Best parses of a Forever spec on a boss, from Warcraft Logs (public logs). Without data from Warcraft Logs, a link to its Forever rankings. */
export async function ForeverRaid({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, t] = await Promise.all([searchParams, getTranslations("WowRaid")]);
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
  const cls = FOREVER_CLASSES.includes(one(sp.classe)) ? one(sp.classe) : "Warrior";
  const spec = foreverSpecs(cls).includes(one(sp.spec)) ? one(sp.spec) : foreverSpecs(cls)[0];
  const metric = HEALERS.has(`${spec}|${cls}`) ? "hps" : "dps";
  const href = (patch: Record<string, string | number>) => `/wow/forever/meta/raid?${new URLSearchParams({ zone: String(zone.id), boss: String(boss.id), classe: cls, spec, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) })}`;
  const pill = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  const rows = await getForeverTop(boss.id, cls, spec, metric);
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
      <nav aria-label={t("classes")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FOREVER_CLASSES.map((c) => (
          <Link key={c} href={href({ classe: c, spec: foreverSpecs(c)[0] })} className={pill(c === cls)} aria-label={c}>
            <Suspense fallback={<span className="size-6" />}>
              <ClassIcon cls={c} size={24} />
            </Suspense>
            <span className="hidden sm:inline">{c}</span>
          </Link>
        ))}
      </nav>
      <nav aria-label={t("specs")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {foreverSpecs(cls).map((s) => (
          <Link key={s} href={href({ spec: s })} className={pill(s === spec)}>
            <Suspense fallback={<span className="size-6" />}>
              <ClassIcon cls={cls} spec={foreverIconSpec(s)} size={24} />
            </Suspense>
            {s}
          </Link>
        ))}
      </nav>
      {!rows || rows.length === 0 ? (
        <EmptyState>{t("noRows")}</EmptyState>
      ) : (
        <ol className="space-y-1.5">
          {rows.map((r, i) => (
            <li key={`${r.name}-${i}`}>
              <Link href={`/wow/forever/personnage?${new URLSearchParams({ q: r.name, region: "eu" })}`} className="flex min-h-14 items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm transition hover:border-brand">
              <span className="score w-6 shrink-0 text-right text-muted-foreground">{i + 1}</span>
              <Suspense fallback={<span className="size-7 shrink-0" />}>
                <ClassIcon cls={cls} spec={foreverIconSpec(spec)} size={28} />
              </Suspense>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{[r.guild && `<${r.guild}>`, r.server].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="score shrink-0 font-semibold">
                {num(r.amount)} <span className="text-xs font-normal text-muted-foreground">{metric === "hps" ? "HPS" : "DPS"}</span>
              </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="text-xs text-muted-foreground">
        {t("credit")} {link}
      </p>
    </div>
  );
}
