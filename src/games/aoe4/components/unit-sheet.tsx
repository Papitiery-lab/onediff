import { Link } from "@/i18n/navigation";
import { ageName, getFrench, type Costs } from "@/games/aoe4/data/catalog";
import {
  classGroupLabel,
  getCatalog,
  getElement,
  getTechnologies,
  techApplies,
  type FullWeapon,
  type TechInfo,
  type Variation,
} from "@/games/aoe4/data/encyclopedia";
import { edge, getUnits, type DataVariation } from "@/games/aoe4/data/counters";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { CivMarks } from "@/games/aoe4/components/civ-marks";
import { cn } from "@/lib/utils";
import { villagerSecondsByAge, type VillagerTimeNote } from "@/games/aoe4/analysis/villagers";
import { getTranslations, getLocale } from "next-intl/server";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";
import type { Lang } from "@/i18n/format";
import { UnitCompare, UnitPatches, UnitTips } from "./unit-sheet-extras";

const ROOT = "/aoe4/encyclopedie";
const ROMAN = ["", "I", "II", "III", "IV"];

const RES: [keyof Costs, string, string][] = [
  ["food", "nourriture", "bg-res-food"],
  ["wood", "bois", "bg-res-wood"],
  ["gold", "or", "bg-res-gold"],
  ["stone", "pierre", "bg-res-stone"],
  ["oliveoil", "huile", "bg-mustard"],
];

const num = (n: number, d = 2, lang = "fr") => n.toLocaleString(lang === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: d });

export function CostLine({ costs, time = true }: { costs?: Costs; time?: boolean }) {
  const t = useTranslations("Aoe4UnitSheet");
  const lang = useLocale();
  if (!costs) return <span className="text-muted-foreground">—</span>;
  const parts = RES.filter(([k]) => (costs[k] ?? 0) > 0);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
      {parts.length === 0 && <span>{t("free")}</span>}
      {parts.map(([k, label, color]) => (
        <span key={k} className="inline-flex items-center gap-1" title={label}>
          <span aria-hidden className={cn("inline-block size-2.5", color)} />
          {costs[k]} <span className="sr-only">{label}</span>
        </span>
      ))}
      {time && costs.time > 0 && <span className="text-muted-foreground">{num(costs.time, 2, lang)} s</span>}
    </span>
  );
}

const WEAPON = (lang: string): Record<string, string> => ({ melee: pick(lang, "Mêlée", "Melee"), ranged: pick(lang, "Distance", "Ranged"), siege: pick(lang, "Siège", "Siege"), fire: pick(lang, "Torche", "Fire") });
const PROPERTY: Record<string, string> = { meleeAttack: "", rangedAttack: "", siegeAttack: "", fireAttack: "" };

function WeaponBlock({ w }: { w: FullWeapon }) {
  const t = useTranslations("Aoe4UnitSheet");
  const lang = useLocale() as Lang;
  const bonuses = (w.modifiers ?? []).filter((m) => m.effect === "change" && m.value > 0 && m.property in PROPERTY);
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{WEAPON(lang)[w.type] ?? w.type}</span>
        <span className="text-xs text-muted-foreground" lang="en">
          {w.name}
        </span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <Stat label={t("damage")} value={num(w.damage, 2, lang)} big />
        <Stat label={t("interval")} value={w.speed ? `${num(w.speed, 2, lang)} s` : "—"} />
        <Stat label="DPS" value={w.speed ? num(w.damage / w.speed, 2, lang) : "—"} />
        <Stat label={t("range")} value={w.range?.max && w.range.max > 1 ? num(w.range.max, 2, lang) : pick(lang, "contact", "contact")} />
      </dl>
      {bonuses.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {bonuses.map((m, i) => (
            <li key={i} className="rounded-xl border border-success/40 bg-success/10 px-1.5 py-0.5">
              +{num(m.value, 2, lang)} {t("vs")}{" "}{(m.target?.class ?? []).map((c) => classGroupLabel(c, lang)).join(lang === "en" ? " or " : " ou ") || (m.target?.id ?? []).join(", ")}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ label, value, big }: { label: string; value: React.ReactNode; big?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("tabular-nums", big && "score text-lg")}>{value}</dd>
    </div>
  );
}

/** Version of the unit shown: chosen age, chosen civ's own variant when there is one. */
function pickVersion(versions: Variation[], age: number, civ?: string): Variation | undefined {
  const atAge = versions.filter((v) => v.age === age);
  return (civ ? atAge.find((v) => v.civs.includes(civ)) : undefined) ?? atAge[0];
}

type Matchup = { id: string; name: string; edge: number };

const FIGHTERS = new Set(["infanterie-melee", "infanterie-distance", "cavalerie-melee", "cavalerie-distance"]);

async function matchups(unitId: string, age: number, civ: string | undefined, names: Map<string, string>, groups: Map<string, string>) {
  const units = await getUnits().catch(() => []);
  const pickFor = (vs: DataVariation[], c?: string) => {
    let best: DataVariation | undefined;
    for (const v of vs) if (v.age <= age && (!c || v.civs.includes(c)) && (!best || v.age > best.age)) best = v;
    return best;
  };
  const me = units.find((u) => u.id === unitId);
  const mine = me && pickFor(me.variations, civ);
  if (!mine) return null;
  const all: Matchup[] = [];
  for (const u of units) {
    if (u.id === unitId || !FIGHTERS.has(groups.get(u.id) ?? "")) continue;
    const v = pickFor(u.variations);
    if (!v) continue;
    all.push({ id: u.id, name: names.get(u.id) ?? u.name, edge: edge(mine, v).edge });
  }
  all.sort((a, b) => b.edge - a.edge);
  return { beats: all.filter((m) => m.edge >= 1.25).slice(0, 5), loses: all.filter((m) => m.edge <= 0.8).reverse().slice(0, 5) };
}

/** What a fighting unit beats and loses to at its first age, for search snippets (null when it does not fight). */
export async function unitFights(id: string, lang: Lang) {
  const units = await getCatalog("unites");
  const me = units.find((u) => u.id === id);
  if (!me || !FIGHTERS.has(me.group ?? "")) return null;
  const el = await getElement("unites", id);
  const age = el ? Math.min(...el.versions.map((v) => v.age)) : 4;
  // Common units only (in 5 civs or more): a snippet naming two units of one civ answers nobody's search.
  const common = new Map(units.filter((u) => !u.unique && u.civs.length >= 5).map((u) => [u.id, u.group]));
  const m = await matchups(id, age, undefined, new Map(units.map((u) => [u.id, lang === "en" ? u.en : u.fr])), common);
  return m && { beats: m.beats.filter((x) => common.has(x.id)), loses: m.loses.filter((x) => common.has(x.id)) };
}

function MatchupList({ title, items, good }: { title: string; items: Matchup[]; good: boolean }) {
  const t = useTranslations("Aoe4UnitSheet");
  const lang = useLocale();
  return (
    <div className="space-y-2">
      <p className={cn("text-sm font-medium", good ? "text-success" : "text-danger")}>{title}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noClearWinAgainstAny")}</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {items.map((m) => (
            <li key={m.id} className="flex items-baseline justify-between gap-3">
              <Link href={`${ROOT}/unites/${m.id}`} className="hover:text-brand-text">
                {m.name}
              </Link>
              <span className="score text-xs text-muted-foreground tabular-nums">{(() => {
                  const x = good ? m.edge : 1 / m.edge;
                  return x >= 10 ? "×10+" : `×${num(x, 1, lang)}`;
                })()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Upgrades({ techs, civ, unitCivs, buildingNames }: { techs: TechInfo[]; civ?: string; unitCivs: string[]; buildingNames: Map<string, string> }) {
  const t = useTranslations("Aoe4UnitSheet");
  const lang = useLocale();
  // One block per building where the upgrades are researched.
  const byBuilding = new Map<string, { t: TechInfo; age: number; costs?: Costs; civs: string[] }[]>();
  for (const t of techs) {
    // Only the versions of civilizations that have this unit.
    const versions = t.versions
      .map((v) => ({ ...v, civs: v.civs.filter((c) => (civ ? c === civ : unitCivs.includes(c))) }))
      .filter((v) => v.civs.length > 0);
    if (!versions.length) continue;
    const b = versions.flatMap((v) => v.producedBy)[0] ?? "";
    const list = byBuilding.get(b) ?? [];
    list.push({ t, age: Math.min(...versions.map((v) => v.age)), costs: versions[0].costs, civs: [...new Set(versions.flatMap((v) => v.civs))] });
    byBuilding.set(b, list);
  }
  const blocks = [...byBuilding.entries()].sort((a, b) => b[1].length - a[1].length);
  if (!blocks.length) return <p className="text-sm text-muted-foreground">{t("noUpgradeFoundForThis")}</p>;
  return (
    <div className="space-y-4">
      {blocks.map(([b, list]) => (
        <section key={b || "none"} className="space-y-2">
          <h3 className="flex items-baseline gap-2 text-sm font-semibold">
            {b ? (
              <Link href={`${ROOT}/batiments/${b}`} className="hover:text-brand-text">
                {buildingNames.get(b) ?? b}
              </Link>
            ) : (
              pick(lang, "Sans bâtiment", "No building")
            )}
            <span className="text-xs font-normal text-muted-foreground tabular-nums">{list.length}</span>
          </h3>
          <ul className="divide-y divide-border border border-border">
            {list
              .sort((x, y) => x.age - y.age || x.t.fr.localeCompare(y.t.fr, "fr"))
              .map(({ t: tech, age, costs, civs }) => (
                <li key={tech.id}>
                  <Link href={`${ROOT}/technologies/${tech.id}${civ ? `?civ=${civ}` : ""}`} className="flex items-start gap-2.5 p-2 hover:bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tech.icon} alt="" width={32} height={32} loading="lazy" className="size-8 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-medium">{tech.fr}</span>
                        <span className="font-pixel text-xs text-muted-foreground">{t("age")}{" "}{ROMAN[age]}</span>
                      </span>
                      {(lang === "en" ? tech.description : tech.descriptionFr) && <span className="line-clamp-2 block text-xs text-muted-foreground">{lang === "en" ? tech.description : tech.descriptionFr}</span>}
                      <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <CostLine costs={costs} />
                        {!civ && civs.length < unitCivs.length && <CivMarks civs={civs} max={3} />}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Real seconds per villager from one town center, by age (the data gives one raw time per civ). */
async function VillagerTimes({ civs, lang }: { civs: string[]; lang: Lang }) {
  const t = await getTranslations("Aoe4UnitSheet");
  const rows = new Map<string, { slugs: string[]; ages: number[]; note: VillagerTimeNote }>();
  for (const c of civs) {
    const slug = DATA_CIVS[c] ?? c;
    const { ages, note } = villagerSecondsByAge(slug);
    const key = `${ages.join("/")}|${note}`;
    const row = rows.get(key) ?? { slugs: [], ages, note };
    row.slugs.push(slug);
    rows.set(key, row);
  }
  const list = [...rows.values()].sort((a, b) => Number(b.slugs.length > 1) - Number(a.slugs.length > 1));
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg">{t("villagerTimes")}</h2>
      <p className="text-sm text-muted-foreground">{t("villagerTimesLead")}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="py-1 pr-3 font-normal">{t("civilization")}</th>
              {[1, 2, 3, 4].map((a) => (
                <th key={a} className="w-10 py-1 pl-2 text-right font-normal sm:w-16">{ROMAN[a]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.slugs.join()} className="border-t border-border align-top">
                <td className="py-2 pr-3">
                  {r.slugs.length > 3 ? t("villagerOthers", { n: r.slugs.length }) : r.slugs.map((s) => civLabel(s, lang)).join(", ")}
                  {r.note && <span className="block text-xs text-muted-foreground">{t(`villagerNote.${r.note}`)}</span>}
                </td>
                {r.ages.map((x, i) => (
                  <td key={i} className="py-2 pl-2 text-right whitespace-nowrap">{num(x, 1, lang)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export async function UnitSheet({ id, civ: civParam, age: ageParam, vs }: { id: string; civ?: string; age?: string; vs?: string }) {
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Aoe4UnitSheet");
  const [el, fr, techs, buildings, units] = await Promise.all([
    getElement("unites", id),
    getFrench().catch(() => null),
    getTechnologies(),
    getCatalog("batiments"),
    getCatalog("unites"),
  ]);
  if (!el) return null;
  const civ = civParam && el.civs.includes(civParam) ? civParam : undefined;
  const versions = el.versions.filter((v) => !civ || v.civs.includes(civ));
  const ages = [...new Set(versions.map((v) => v.age))].sort();
  const age = ages.includes(Number(ageParam)) ? Number(ageParam) : ages[0];
  const v = pickVersion(versions, age, civ) ?? el.versions[0];
  const unitNames = new Map(units.map((u) => [u.id, lang === "en" ? u.en : u.fr]));
  const buildingNames = new Map(buildings.map((b) => [b.id, lang === "en" ? b.en : b.fr]));
  const title = unitNames.get(id) ?? el.name;
  const versionName = lang === "en" ? v.name : (fr?.units[v.id]?.name ?? v.name);
  const description = lang === "en" ? el.description : (fr?.units[id]?.description ?? el.description);
  const cat = units.find((u) => u.id === id);
  const category = lang === "en" ? cat?.categoryEn : cat?.category;
  const producedBy = [...new Set(versions.flatMap((x) => x.producedBy ?? []))];
  const upgrades = techs.items.filter((t) => techApplies(t, id, v.classes));
  const fights = FIGHTERS.has(units.find((u) => u.id === id)?.group ?? "")
    ? await matchups(id, age, civ, unitNames, new Map(units.map((u) => [u.id, u.group])))
    : null;
  const href = (p: { civ?: string; age?: number }) => {
    const q = new URLSearchParams();
    const c = "civ" in p ? p.civ : civ;
    const a = "age" in p ? p.age : age;
    if (c) q.set("civ", c);
    if (a && a !== ages[0]) q.set("age", String(a));
    const s = q.toString();
    return `${ROOT}/unites/${id}${s ? `?${s}` : ""}`;
  };
  const melee = v.armor?.find((a) => a.type === "melee")?.value ?? 0;
  const ranged = v.armor?.find((a) => a.type === "ranged")?.value ?? 0;
  const siblings = units.filter((u) => u.group === units.find((x) => x.id === id)?.group && u.id !== id && !u.unique).slice(0, 12);

  return (
    <article className="space-y-6">
      <header className="space-y-4">
        <Link href={`${ROOT}/unites${civ ? `?civ=${civ}` : ""}`} className="text-sm text-muted-foreground hover:text-foreground">
          {t("units")}</Link>
        <div className="flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={v.icon ?? el.icon} alt="" width={72} height={72} className="size-18 border border-border" />
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="h1-sm">{title}</h1>
            <p className="text-sm text-muted-foreground">
              {[category, el.unique ? "unique" : null, title !== el.name && lang !== "en" ? `en anglais ${el.name}` : null].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">{t("cost")}</p>
            <CostLine costs={v.costs} />
          </div>
          {producedBy.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground">{t("producedBy")}</p>
              <p className="flex flex-wrap gap-x-2">
                {producedBy.map((b, i) => (
                  <Link key={b} href={`${ROOT}/batiments/${b}`} className="hover:text-brand-text">
                    {buildingNames.get(b) ?? b}
                    {i < producedBy.length - 1 ? "," : ""}
                  </Link>
                ))}
              </p>
            </div>
          )}
        </div>
        <CivPicker
          label={t("civilization")}
          all={{ label: `${el.civs.length} civs`, href: href({ civ: undefined }), active: !civ }}
          choices={el.civs.map((c) => ({ key: c, slug: DATA_CIVS[c] ?? c, label: civLabel(DATA_CIVS[c] ?? c, lang), href: href({ civ: c }), active: civ === c }))}
        />
      </header>

      {description && <p className="max-w-3xl leading-relaxed whitespace-pre-line">{description}</p>}

      {id === "villager" && <VillagerTimes civs={civ ? [civ] : el.civs} lang={lang as Lang} />}

      {fights && (
        <section className="grid gap-6 rounded-xl border border-border bg-card p-4 sm:grid-cols-2">
          <MatchupList title={t("winsTheTradeAgainst")} items={fights.beats} good />
          <MatchupList title={t("losesTheTradeAgainst")} items={fights.loses} good={false} />
          <p className="text-xs text-muted-foreground sm:col-span-2">
            {t("withEqualResourcesInThe")}{ageName(age, lang).toLowerCase()}{t("basedOnDamageBonusesArmor")}</p>
        </section>
      )}
      {fights && (
        <UnitCompare
          id={id}
          name={title}
          age={age}
          civ={civ}
          vs={vs}
          lang={lang}
          options={units
            .filter((u) => FIGHTERS.has(u.group ?? ""))
            .map((u) => ({ id: u.id, name: (lang === "en" ? u.en : u.fr) ?? u.id }))
            .sort((a, b) => a.name.localeCompare(b.name, lang))}
        />
      )}

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <section className="space-y-4">
          <h2 className="text-lg">{t("stats")}</h2>
          <nav aria-label={t("age")} className="flex border-b border-border">
            {ages.map((a) => (
              <Link
                key={a}
                href={href({ age: a })}
                scroll={false}
                aria-current={a === age ? "page" : undefined}
                className={cn(
                  "-mb-px border-b-2 px-3 py-2 font-pixel text-xs",
                  a === age ? "border-info text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t("age")}{" "}{ROMAN[a]}
              </Link>
            ))}
          </nav>
          <p className="text-sm">
            <span className="font-medium">{versionName}</span>{" "}
            <span className="text-muted-foreground">
              · {ageName(age, lang)}
              {civ ? ` · ${civLabel(DATA_CIVS[civ] ?? civ, lang)}` : ""}
            </span>
          </p>
          <dl className="rounded-xl grid grid-cols-3 gap-x-4 gap-y-3 border border-border p-3 text-sm sm:grid-cols-6">
            <Stat label={t("hp")} value={v.hitpoints ?? "—"} big />
            <Stat label={t("meleeArmor")} value={melee} big />
            <Stat label={t("rangedArmor")} value={ranged} big />
            <Stat label={t("speed")} value={v.movement?.speed ? num(v.movement.speed, 2, lang) : "—"} />
            <Stat label={t("sight")} value={v.sight?.line ? num(v.sight.line, 2, lang) : "—"} />
            <Stat label={t("population")} value={v.costs?.popcap ?? "—"} />
          </dl>
          <div className="space-y-2">
            {(v.weapons ?? []).map((w, i) => (
              <WeaponBlock key={i} w={w} />
            ))}
          </div>
          {!civ && el.civs.length > 1 && (
            <p className="text-xs text-muted-foreground">{t("baseValuesPickACivilization")}</p>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-lg">{t("upgrades")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("sortedByResearchBuilding")}{civ ? `, ${pick(lang, "pour", "for")} ${civLabel(DATA_CIVS[civ] ?? civ, lang)}` : pick(lang, ", toutes civilisations", ", all civilizations")}.
          </p>
          <Upgrades techs={upgrades} civ={civ} unitCivs={el.civs} buildingNames={buildingNames} />
        </section>
      </div>

      <UnitTips names={[unitNames.get(id) ?? "", units.find((u) => u.id === id)?.fr ?? "", el.name].filter(Boolean)} lang={lang} />
      <UnitPatches
        names={[el.name]}
        others={units.map((u) => u.en ?? "").filter((n) => n !== el.name && new RegExp(`(^|\\s)${el.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`, "i").test(n))}
        lang={lang}
      />

      {siblings.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg">{t("sameRole")}</h2>
          <ul className="flex gap-2 overflow-x-auto pb-1">
            {siblings.map((u) => (
              <li key={u.id} className="shrink-0">
                <Link href={`${ROOT}/unites/${u.id}`} className="flex w-24 flex-col items-center gap-1 rounded-xl border border-border bg-card p-2 text-center text-xs hover:border-info/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u.icon} alt="" width={40} height={40} loading="lazy" className="size-10" />
                  <span className="line-clamp-2">{lang === "en" ? u.en : u.fr}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
