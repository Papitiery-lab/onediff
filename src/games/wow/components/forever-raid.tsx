import { DataStamp } from "@/games/wow/components/data-stamp";
import { getLocale, getTranslations } from "next-intl/server";
import { classLabel, specLabel } from "@/games/wow/classes";
import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { FOREVER_CLASSES, foreverIconSpec, foreverSpecs } from "@/games/wow/forever-classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { getClassicBossImage, getForeverCharacter } from "@/games/wow/blizzard";
import { foreverPath, parseCharacter, isRegion } from "@/games/wow/model";
import type { ForeverRank } from "@/games/wow/forever-logs";
import { FOREVER_LOGS, getForeverTop, getForeverZones } from "@/games/wow/forever-logs";
import { Suspense } from "react";

const HEALERS = new Set(["Restoration|Druid", "Holy|Paladin", "Holy|Priest", "Discipline|Priest", "Restoration|Shaman"]);
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (n: number) => n.toLocaleString("fr-FR");

/** Best parses of a Forever spec on a boss, from Warcraft Logs (public logs). Without data from Warcraft Logs, a link to its Forever rankings. */
export async function ForeverRaid({ searchParams }: { searchParams: Promise<Search> }) {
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
  const cls = FOREVER_CLASSES.includes(one(sp.classe)) ? one(sp.classe) : "Warrior";
  const metricOf = (c: string, s: string) => (HEALERS.has(`${s}|${c}`) ? "hps" : "dps");
  let spec = foreverSpecs(cls).includes(one(sp.spec)) ? one(sp.spec) : foreverSpecs(cls)[0];
  let rows = await getForeverTop(boss.id, cls, spec, metricOf(cls, spec));
  // First visit (no spec chosen): open on a spec that has parses on this boss, never on an empty page (audit 30/12).
  if (!one(sp.spec) && (!rows || rows.length === 0)) {
    for (const s of foreverSpecs(cls).slice(1, 4)) {
      const r = await getForeverTop(boss.id, cls, s, metricOf(cls, s));
      if (r && r.length > 0) {
        spec = s;
        rows = r;
        break;
      }
    }
  }
  const metric = metricOf(cls, spec);
  const href = (patch: Record<string, string | number>) => `/wow/forever/meta/raid?${new URLSearchParams({ zone: String(zone.id), boss: String(boss.id), classe: cls, spec, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, String(v)])) })}`;
  const pill = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  const art = await getClassicBossImage(zone.name, boss.name);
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
          <Link key={c} href={href({ classe: c, spec: foreverSpecs(c)[0] })} className={pill(c === cls)} aria-label={classLabel(c, locale)}>
            <Suspense fallback={<span className="size-6" />}>
              <ClassIcon cls={c} size={24} />
            </Suspense>
            <span className="hidden sm:inline">{classLabel(c, locale)}</span>
          </Link>
        ))}
      </nav>
      <nav aria-label={t("specs")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {foreverSpecs(cls).map((s) => (
          <Link key={s} href={href({ spec: s })} className={pill(s === spec)}>
            <Suspense fallback={<span className="size-6" />}>
              <ClassIcon cls={cls} spec={foreverIconSpec(s)} size={24} />
            </Suspense>
            {specLabel(s, locale)}
          </Link>
        ))}
      </nav>
      {art && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard CDN picture */}
          <img src={art} alt="" width={64} height={64} loading="lazy" className="size-14 shrink-0 rounded-xl border border-border bg-muted object-cover sm:size-16" />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{boss.name}</h2>
            <p className="text-xs text-muted-foreground">{t("artCredit")}</p>
          </div>
        </div>
      )}
      {rows && rows.length > 0 && <DataStamp season={zone.name} at={Math.max(0, ...rows.map((r) => r.at ?? 0)) || null} />}
      {!rows ? (
        <EmptyState>{t("refused")}</EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>{t("noRows")}</EmptyState>
      ) : (
        <ol className="space-y-1.5">
          {rows.map((r, i) => (
            <RankRow key={`${r.name}-${i}`} r={r} i={i} cls={cls} spec={spec} metric={metric} />
          ))}
        </ol>
      )}
      <p className="text-xs text-muted-foreground">
        {t("credit")} {link}
      </p>
    </div>
  );
}

const ROW = "flex min-h-14 items-center gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm";

function RowBody({ r, i, cls, spec, metric, nameLink, guildLink }: { r: ForeverRank; i: number; cls: string; spec: string; metric: string; nameLink?: string; guildLink?: string }) {
  const guild = r.guild ? `<${r.guild}>` : null;
  return (
    <div className={ROW}>
      <span className="score w-6 shrink-0 text-right text-muted-foreground">{i + 1}</span>
      <Suspense fallback={<span className="size-7 shrink-0" />}>
        <ClassIcon cls={cls} spec={foreverIconSpec(spec)} size={28} />
      </Suspense>
      <span className="min-w-0 flex-1">
        {nameLink ? (
          <Link href={nameLink} className="block truncate font-medium hover:text-brand-text hover:underline">
            {r.name}
          </Link>
        ) : (
          <span className="block truncate font-medium">{r.name}</span>
        )}
        <span className="block truncate text-xs text-muted-foreground">
          {guild &&
            (guildLink ? (
              <Link href={guildLink} className="hover:text-brand-text hover:underline">
                {guild}
              </Link>
            ) : (
              guild
            ))}
          {guild && r.server && " · "}
          {r.server}
        </span>
      </span>
      <span className="score shrink-0 font-semibold">
        {num(r.amount)} <span className="text-xs font-normal text-muted-foreground">{metric === "hps" ? "HPS" : "DPS"}</span>
      </span>
    </div>
  );
}

/** One ranking row. The player links to the sheet only when Blizzard has that character (no dead link); the guild links to its roster. */
async function CheckedRow(props: { r: ForeverRank; i: number; cls: string; spec: string; metric: string }) {
  const { r } = props;
  const region = r.region && isRegion(r.region) ? r.region : "eu";
  const ref = parseCharacter(r.name, region);
  const found = ref ? await getForeverCharacter(ref.region, ref.name, ref.realm) : null;
  const nameLink = found && ref ? foreverPath(ref) : undefined;
  const guildLink = r.guild ? `/wow/forever/guilde/${region}/${encodeURIComponent(r.guild)}` : undefined;
  return <RowBody {...props} nameLink={nameLink} guildLink={guildLink} />;
}

function RankRow(props: { r: ForeverRank; i: number; cls: string; spec: string; metric: string }) {
  return (
    <li>
      <Suspense fallback={<RowBody {...props} />}>
        <CheckedRow {...props} />
      </Suspense>
    </li>
  );
}
