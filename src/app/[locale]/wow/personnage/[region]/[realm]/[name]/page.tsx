/* eslint-disable @next/next/no-img-element -- Raider.io and Blizzard images */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { num, shortDate, type Lang } from "@/i18n/format";
import { getCharacter, getSeason } from "@/games/wow/raiderio";
import { classLabel, raceLabel, specLabel, SPEC_ID_LIST } from "@/games/wow/classes";
import { getArmory, getBlizzardCharacter, getCharacterExtras, getTalentTree } from "@/games/wow/blizzard";
import { getCharacterLogs, WCL } from "@/games/wow/wcl";
import { goalProgress, isRegion, readGoal } from "@/games/wow/model";
import { ArmorySection, TalentTreeSection } from "@/games/wow/components/armory";
import { AchievementsBlock, GuildLink, LogsBlock, ProfessionsBlock, PvpBlock, RatingsStrip, SeasonsBlock } from "@/games/wow/components/sheet-parts";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { TopCompare } from "@/games/wow/components/top-compare";
import { FavoriteButton } from "@/games/wow/components/favorites";
import { GoalBar, NotFoundHelp, WowSources } from "@/games/wow/components/wow-parts";

export async function generateMetadata({ params }: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]">) {
  const { name, realm } = await params;
  return { title: `${decodeURIComponent(name)} (${decodeURIComponent(realm)})` };
}

type CharKey = { region: string; realm: string; name: string; loc: string };

/** The guild line: waits for the armory profile (cached), the page shows the Raider.io guild name meanwhile. */
async function GuildAsync({ region, realm, name, loc, guildName, label }: CharKey & { guildName: string | null; label: string }) {
  const extras = await getCharacterExtras(region, realm, name, loc);
  const guild = extras?.guild ?? null;
  if (!guild && !guildName) return null;
  return <GuildText label={label} guild={guild} name={guildName} region={region} />;
}

function GuildText({ label, guild, name, region }: { label: string; guild: { realmSlug: string; name: string } | null; name: string | null; region: string }) {
  return (
    <p className="min-w-0 text-sm break-words">
      <span className="text-muted-foreground">{label} </span>
      {guild ? <GuildLink region={region} realmSlug={guild.realmSlug} name={guild.name} label={`<${guild.name}>`} /> : <span className="font-medium">{`<${name}>`}</span>}
    </p>
  );
}

/** Raider.io's picture comes with the page; without it the armory has the portrait. */
async function AvatarAsync({ region, realm, name, loc }: CharKey) {
  const armory = await getArmory(region, realm, name, loc);
  return armory?.avatar ? <img src={armory.avatar} alt="" width={72} height={72} className="size-14 shrink-0 rounded-xl border border-border sm:size-[72px]" /> : null;
}

async function RatingsAsync({ region, realm, name, loc, mplus, season }: CharKey & { mplus: number | null; season?: string }) {
  const [extras, seasons] = await Promise.all([getCharacterExtras(region, realm, name, loc), getSeason()]);
  const names = Object.fromEntries((seasons?.all ?? []).map((x) => [x.slug, x.name]));
  return <RatingsStrip mplus={mplus} season={season ? (names[season] ?? season) : undefined} extras={extras} />;
}

/** Equipment and talent tree: the tree needs the active spec from the armory, so it comes after it, inside its own block. */
async function ArmoryAsync({ region, realm, name, loc, title, ilvl, meta }: CharKey & { title: string; ilvl: number | null; meta: string }) {
  const armory = await getArmory(region, realm, name, loc);
  if (!armory) return null;
  const activeSpec = armory.specs.find((x) => x.active) ?? armory.specs.find((x) => x.talents.length > 0);
  const tree = activeSpec?.specId ? await getTalentTree(activeSpec.specId, loc, region) : null;
  return (
    <>
      <ArmorySection armory={armory} name={title} ilvl={ilvl} subtitle={meta} />
      {tree && activeSpec && <TalentTreeSection tree={tree} selected={activeSpec.talents.map((x) => x.id)} spec={activeSpec.spec} descUrl={SPEC_ID_LIST.includes(activeSpec.specId!) ? `/api/wow/talents/${activeSpec.specId}?lang=${loc.startsWith("fr") ? "fr" : "en"}` : undefined} />}
    </>
  );
}

/** Warcraft Logs, PvP, professions, achievements: the slow tail of the sheet, streamed after the rest. */
async function TailAsync({ region, realm, name, loc, lang }: CharKey & { lang: Lang }) {
  const [extras, logs] = await Promise.all([getCharacterExtras(region, realm, name, loc), getCharacterLogs(region, realm, name)]);
  return (
    <>
      {logs && logs.bosses.length > 0 && <LogsBlock logs={logs} url={`${WCL}/character/${region}/${realm}/${encodeURIComponent(name)}`} />}
      {extras && <PvpBlock extras={extras} detailHref={`/wow/personnage/${region}/${realm}/${encodeURIComponent(name)}/pvp`} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {extras && <ProfessionsBlock extras={extras} />}
        {extras && <AchievementsBlock extras={extras} lang={lang} />}
      </div>

    </>
  );
}

/** Mythic+ score, seasons, best runs, recent runs and raids: the Raider.io part, which also waits for the season list. */
async function MplusAsync({ rio, objective, region, realm, name, lang }: { rio: Exclude<Awaited<ReturnType<typeof getCharacter>>, "missing" | null> | null; objective: ReturnType<typeof readGoal>; region: string; realm: string; name: string; lang: Lang }) {
  const [t, season] = await Promise.all([getTranslations("Wow"), getSeason()]);
  const seasonNames = Object.fromEntries((season?.all ?? []).map((s) => [s.slug, s.name]));
  const goal = rio ? goalProgress(rio.score.all, objective) : null;
  const weakest = rio ? [...rio.best].sort((a, b) => a.score - b.score).slice(0, 3).map((r) => r.short) : [];
  const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const dungeons = season?.dungeons ?? [];
  type Row = { d: { name: string; short: string; icon: string | null }; r: NonNullable<typeof rio>["best"][number] | undefined };
  const rows: Row[] = dungeons.length
    ? dungeons.map((d) => ({ d, r: rio?.best.find((b) => key(b.short) === key(d.short) || key(b.dungeon) === key(d.name)) }))
    : (rio?.best ?? []).map((r) => ({ d: { name: r.dungeon, short: r.short, icon: null as string | null }, r }));
  // Runs Raider.io lists but whose dungeon is not in the season list still show.
  const extra = dungeons.length && rio ? rio.best.filter((b) => !rows.some((x) => x.r === b)) : [];
  for (const r of extra) rows.push({ d: { name: r.dungeon, short: r.short, icon: null }, r });

  return (
    <>
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        {rio && goal ? (
          <>
            <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
              <p className="score text-5xl font-extrabold" style={rio.score.color ? { color: rio.score.color } : undefined}>
                {Math.round(rio.score.all)}
              </p>
              <p className="text-sm text-muted-foreground">
                {t("scoreOf", { season: seasonNames[rio.season ?? ""] ?? rio.season ?? "" })}
                {rio.score.tank > 0 && ` · ${t("tank")} ${Math.round(rio.score.tank)}`}
                {rio.score.healer > 0 && ` · ${t("healer")} ${Math.round(rio.score.healer)}`}
                {rio.score.dps > 0 && ` · ${t("dps")} ${Math.round(rio.score.dps)}`}
              </p>
            </div>
            <GoalBar score={rio.score.all} goal={goal.goal} reached={goal.reached} label={t("goalLabel", { goal: goal.goal })} missing={goal.reached ? t("goalReached") : t("goalMissing", { n: goal.missing })} />
            {rio.ranks && (
              <p className="mt-4 text-sm text-muted-foreground">
                {[rio.ranks.world && t("rankWorld", { n: num(rio.ranks.world, lang) }), rio.ranks.region && t("rankRegion", { n: num(rio.ranks.region, lang) }), rio.ranks.realm && t("rankRealm", { n: num(rio.ranks.realm, lang) })].filter(Boolean).join(" · ")}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{t("noRio")}</p>
        )}
      </section>

      {rio && <SeasonsBlock seasons={rio.seasons} names={seasonNames} />}
      {rio && rio.spec && (
        <Suspense fallback={null}>
          <TopCompare region={region} realm={realm} name={name} cls={rio.cls} spec={rio.spec} />
        </Suspense>
      )}

      {rows.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("mplusAll")}</h2>
          <p className="text-sm text-muted-foreground">{t("bestRunsHint")}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {rows.map(({ d, r }) => (
              <li key={d.short + d.name} className={`flex items-center gap-3 rounded-lg border border-border bg-card p-2.5 text-sm ${r ? "" : "opacity-60"}`}>
                {d.icon ? <img src={d.icon} alt="" width={40} height={40} className="size-10 shrink-0 rounded-md" loading="lazy" /> : <span className="size-10 shrink-0 rounded-md bg-muted" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{d.name}</span>
                  <span className="block text-xs text-muted-foreground">{r ? `${Math.round(r.score)} · ${"★".repeat(Math.max(0, r.upgrades))}` : t("noKey")}</span>
                </span>
                {r ? <span className="score shrink-0 text-xl font-bold">+{r.level}</span> : <span className="shrink-0 text-xl text-muted-foreground">–</span>}
                {r && weakest.includes(r.short) && <span className="hidden rounded-md bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand-text sm:inline">{t("toPush")}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {rio && rio.recent.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("recentRuns")}</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card px-4">
            {rio.recent.map((r) => (
              <li key={r.url + r.completedAt} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="score w-10 shrink-0 font-bold">+{r.level}</span>
                <span className="min-w-0 flex-1 truncate">{r.dungeon}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{r.completedAt && shortDate(r.completedAt, lang)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {rio && rio.raids.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("raids")}</h2>
          <ul className="flex flex-wrap gap-2">
            {rio.raids.map((r) => (
              <li key={r.raid} className="rounded-lg border border-border bg-card px-3 py-1.5 text-sm">
                <span className="font-semibold">{r.summary}</span> <span className="text-muted-foreground">{r.raid.replace(/-/g, " ")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );
}

async function Fiche({ params, searchParams }: { params: Promise<{ region: string; realm: string; name: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ region, realm: rawRealm, name: rawName }, sp] = await Promise.all([params, searchParams]);
  if (!isRegion(region)) notFound();
  const realm = decodeURIComponent(rawRealm);
  const name = decodeURIComponent(rawName);
  const [t, lang] = await Promise.all([getTranslations("Wow"), getLocale() as Promise<Lang>]);
  const loc = lang === "fr" ? "fr_FR" : "en_GB";
  const [rioRaw, bliz] = await Promise.all([getCharacter(region, realm, name), getBlizzardCharacter(region, realm, name, loc)]);
  const rio = rioRaw && rioRaw !== "missing" ? rioRaw : null;
  if (!rio && !bliz)
    return (
      <>
        <h1 className="sr-only">{`${name} (${realm}, ${region.toUpperCase()})`}</h1>
        {rioRaw === null ? <EmptyState>{t("rioDown")}</EmptyState> : <NotFoundHelp message={t("notFound", { name, realm, region: region.toUpperCase() })} name={name} />}
      </>
    );

  const title = rio?.name ?? bliz!.name;
  const cls = rio?.cls ?? bliz?.cls ?? "";
  const specName = rio?.spec ?? bliz?.spec ?? null;
  const ilvl = rio?.ilvl ?? bliz?.ilvl ?? null;
  const guildName = rio?.guild ?? bliz?.guild ?? null;
  // "Chaman Élémentaire" in French, "Elemental Shaman" in English.
  const specAndClass = specName && (lang === "fr" ? `${classLabel(cls, lang)} ${specLabel(specName, lang)}` : `${specName} ${cls}`).trim();
  const race = raceLabel(rio?.race ?? bliz?.race ?? "", lang);
  const meta = [bliz?.level ? t("sheetLevel", { n: bliz.level }) : null, specAndClass, race, ilvl && t("ilvl", { n: Math.round(ilvl) })].filter(Boolean).join(" · ");
  const objective = readGoal(sp.objectif);
  const skeleton = <div className="h-40 animate-pulse rounded-xl bg-muted/60" />;

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <div className="flex items-start gap-3 sm:gap-4">
          {rio?.thumbnail ? (
            <img src={rio.thumbnail} alt="" width={72} height={72} className="size-14 shrink-0 rounded-xl border border-border sm:size-[72px]" />
          ) : (
            <Suspense fallback={null}>
              <AvatarAsync region={region} realm={realm} name={name} loc={loc} />
            </Suspense>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-2xl leading-tight font-semibold tracking-tight break-words sm:text-4xl">
              {cls && <Suspense fallback={null}><ClassIcon cls={cls} spec={specName} size={32} /></Suspense>}
              <span className="min-w-0">{title}</span>
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              {(rio?.realm ?? bliz?.realm ?? realm)} · {region.toUpperCase()} · {meta}
            </p>
          </div>
          <div className="hidden shrink-0 sm:block">
            <FavoriteButton fav={{ href: `/wow/personnage/${region}/${realm}/${encodeURIComponent(name)}`, label: title, sub: `${realm} · ${region.toUpperCase()}` }} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Suspense fallback={guildName ? <GuildText label={t("guildOf")} guild={null} name={guildName} region={region} /> : null}>
            <GuildAsync region={region} realm={realm} name={name} loc={loc} guildName={guildName} label={t("guildOf")} />
          </Suspense>
          <div className="sm:hidden">
            <FavoriteButton fav={{ href: `/wow/personnage/${region}/${realm}/${encodeURIComponent(name)}`, label: title, sub: `${realm} · ${region.toUpperCase()}` }} />
          </div>
        </div>
      </header>

      <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted/60" />}>
        <RatingsAsync region={region} realm={realm} name={name} loc={loc} mplus={rio?.score.all ?? null} season={rio?.season ?? undefined} />
      </Suspense>

      <Suspense fallback={skeleton}>
        <ArmoryAsync region={region} realm={realm} name={name} loc={loc} title={title} ilvl={ilvl} meta={meta} />
      </Suspense>

      <Suspense fallback={skeleton}>
        <MplusAsync rio={rio} objective={objective} region={region} realm={realm} name={name} lang={lang} />
      </Suspense>

      <Suspense fallback={skeleton}>
        <TailAsync region={region} realm={realm} name={name} loc={loc} lang={lang} />
      </Suspense>

      {rio && (
        <p className="text-xs text-muted-foreground">
          {t("creditRaiderio")}{" "}
          <a href={rio.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 underline">
            Raider.io <ExternalLink className="size-3" aria-hidden />
          </a>
        </p>
      )}
      <WowSources />
    </div>
  );
}

export default function Page(props: PageProps<"/[locale]/wow/personnage/[region]/[realm]/[name]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted/60" />}>
      <Fiche params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
