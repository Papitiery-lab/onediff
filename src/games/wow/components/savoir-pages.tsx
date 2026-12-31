import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { TipSearch } from "@/components/common/tip-search";
import { ScrollRow } from "@/components/common/scroll-row";
import { PvePvpToggle } from "@/games/wow/components/pve-pvp-toggle";
import type { ReactNode } from "react";
import { CLASSES, CLASS_SPECS, classFromSlug, classLabel, specLabel, classSlug, specFromSlug, specSlug } from "@/games/wow/classes";
import { FOREVER_CLASSES, foreverIconSpec, foreverSpecName, foreverSpecs } from "@/games/wow/forever-classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { CLASS_COLOR } from "@/games/wow/components/pvp-tiers";
import { tipNotes } from "@/games/wow/components/forever-tips-groups";
import { KINDS, loadSavoir, loadTopic, savoirCount, type SavoirEntry, type SavoirKind, type SavoirTopic, type SavoirVersion } from "@/games/wow/savoir";

const base = (v: SavoirVersion) => (v === "forever" ? "/wow/forever/conseils" : "/wow/conseils");
const KIND_KEY: Record<SavoirKind, "kindBuild" | "kindPlan" | "kindCounter" | "kindReflex" | "kindTip"> = { build: "kindBuild", plan: "kindPlan", counter: "kindCounter", reflex: "kindReflex", tip: "kindTip" };
const FIRST = 6;
/** Tips shown per section before the "see more" fold (the rest stays in the page, folded). */
const VISIBLE = 6;
/** Without a class chosen, the folded part of a section keeps this many more tips; the rest is one class chip away (page weight, audit 30/12). */
const UNFILTERED_MORE = 18;

/** Home of the creators' advice: the 13 classes (icons, number of tips), then what holds for every class. */
export async function SavoirIndex({ version }: { version: SavoirVersion }) {
  const [t, locale] = await Promise.all([getTranslations("WowAdvice"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const general = savoirCount(version, null, lang).n;
  const classes = version === "forever" ? FOREVER_CLASSES : CLASSES;
  const total = classes.reduce((n, c) => n + savoirCount(version, c, lang).n, 0) + general;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t(version === "forever" ? "foreverTitle" : "title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("intro", { n: total })}</p>
        <Link href={version === "forever" ? "/wow/conseils" : "/wow/forever/conseils"} className="inline-block text-sm font-medium text-brand-text hover:underline">
          {t(version === "forever" ? "goRetail" : "goForever")}
        </Link>
      </header>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {classes.map((cls) => {
          const c = savoirCount(version, cls, lang);
          return (
            <li key={cls}>
              <Link href={`${base(version)}/${classSlug(cls)}`} className={`flex min-h-20 items-center gap-3 rounded-xl border border-border bg-gradient-to-br from-muted/70 via-card to-card p-3 transition hover:border-brand ${c.n === 0 ? "opacity-60" : ""}`}>
                <Suspense fallback={<span className="size-11" />}>
                  <ClassIcon cls={cls} size={44} />
                </Suspense>
                <span className="min-w-0">
                  <span className="block text-sm leading-tight font-extrabold tracking-wide break-words uppercase sm:text-base">{classLabel(cls, lang)}</span>
                  <span className="block text-xs text-muted-foreground">{c.n > 0 ? t("count", { n: c.n }) : null}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {general > 0 && (
        <Link href={`${base(version)}/pour-tous`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-brand">
          <span>
            <span className="block font-semibold">{t("generalTitle")}</span>
            <span className="block text-sm text-muted-foreground">{t("generalDesc")}</span>
          </span>
          <span className="shrink-0 text-sm text-muted-foreground">{t("count", { n: general })}</span>
        </Link>
      )}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}

async function Entries({ rows, lang }: { rows: SavoirEntry[]; lang: "fr" | "en" }) {
  const t = await getTranslations("WowAdvice");
  return (
    <ul className="grid gap-2.5 md:grid-cols-2">
      {rows.map((r, i) => (
        <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title: lang === "en" ? (r.te ?? r.t) : r.t, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes: tipNotes(r, lang, t, false) }} />
      ))}
    </ul>
  );
}

/** Advice of one class (or of everybody) grouped by kind, with the specializations as tappable icons. */
export async function SavoirClass({ version, slug, spec, sujet }: { version: SavoirVersion; slug: string; spec?: string; sujet?: string }) {
  const [t, locale] = await Promise.all([getTranslations("WowAdvice"), getLocale()]);
  const sp = { sujet };
  const lang = locale === "en" ? "en" : "fr";
  const everybody = slug === "pour-tous";
  const cls = everybody ? null : classFromSlug(slug);
  if (!everybody && !cls) notFound();
  if (cls && version === "forever" && !FOREVER_CLASSES.includes(cls)) notFound();
  const specs = cls ? (version === "forever" ? foreverSpecs(cls) : CLASS_SPECS[cls]) : [];
  const specName = cls && spec ? (specs.find((s) => specSlug(s) === spec) ?? (version === "forever" ? null : specFromSlug(cls, spec))) : null;
  const all = await loadSavoir(version, cls, lang);
  // Forever: the tips keep the spec names of their source, mapped to the Forever trees (Outlaw is Combat, Guardian is Feral).
  const specOf = (r: SavoirEntry) => (r.sp ? (version === "forever" ? foreverSpecName(r.sp) : r.sp) : undefined);
  const counts: Record<string, number> = version === "forever" ? all.reduce<Record<string, number>>((m, r) => { const s = specOf(r); if (s) m[s] = (m[s] ?? 0) + 1; return m; }, {}) : savoirCount(version, cls, lang).specs;
  const TOPICS = (version === "forever" ? ["leveling", "dungeon", "raid", "pvp", "gear", "economy"] : ["leveling", "dungeon", "raid", "pvp", "economy"]) as readonly ("leveling" | "dungeon" | "raid" | "pvp" | "gear" | "economy")[];
  const topic = TOPICS.find((x) => x === (typeof sp.sujet === "string" ? sp.sujet : "")) ?? null;
  const bySpec = specName ? all.filter((r) => specOf(r) === specName || !r.sp) : all;
  const shown = topic ? bySpec.filter((r) => r.g?.includes(topic)) : bySpec;
  const iconSpec = (s: string) => (version === "forever" ? foreverIconSpec(s) : s);
  const kinds = KINDS.map((k) => ({ k, rows: shown.filter((r) => r.k === k) })).filter((g) => g.rows.length > 0);
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Link href={base(version)} className="text-sm font-medium text-brand-text hover:underline">
          ← {t("allClasses")}
        </Link>
        <h1 className="flex items-center gap-3 border-l-4 pl-3 text-3xl font-semibold tracking-tight" style={{ borderColor: cls ? (CLASS_COLOR[cls] ?? "#888") : "transparent" }}>
          {cls && (
            <Suspense fallback={<span className="size-12" />}>
              <ClassIcon cls={cls} spec={specName ? iconSpec(specName) : specName} size={48} />
            </Suspense>
          )}
          <span>{cls ? (specName ? `${specLabel(specName, lang)} ${classLabel(cls, lang)}` : classLabel(cls, lang)) : t("generalTitle")}</span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{version === "forever" ? "Forever" : "Retail"}</span>
        </h1>
        {cls && (
          <p className="max-w-prose text-sm text-muted-foreground">{t("classLead", { n: all.length, videos: new Set(all.map((r) => r.v)).size })}</p>
        )}
        {cls && (
          <nav aria-label={t("filterTopic")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {[null, ...TOPICS].map((x) => {
              const n = x ? bySpec.filter((r) => r.g?.includes(x)).length : bySpec.length;
              if (x && n === 0) return null;
              const q = new URLSearchParams({ ...(specName ? { spec: specSlug(specName) } : {}), ...(x ? { sujet: x } : {}) }).toString();
              return (
                <Link key={x ?? "all"} href={`${base(version)}/${slug}${q ? `?${q}` : ""}`} aria-current={topic === x ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium ${topic === x ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
                  {x ? t(`topic_${x}` as "topic_leveling") : t("everyTopic")} <span className="text-xs opacity-70">{n}</span>
                </Link>
              );
            })}
          </nav>
        )}
        {cls && (
          <nav aria-label={t("specs")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            <Link href={`${base(version)}/${slug}`} aria-current={!specName ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium ${!specName ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
              {t("everySpec")}
            </Link>
            {specs.map((s) => (
              <Link key={s} href={`${base(version)}/${slug}?spec=${specSlug(s)}`} aria-current={specName === s ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium ${specName === s ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
                <Suspense fallback={<span className="size-6" />}>
                  <ClassIcon cls={cls} spec={iconSpec(s)} size={24} />
                </Suspense>
                {specLabel(s, lang)}
                <span className="text-xs opacity-70">{counts[s] ?? 0}</span>
              </Link>
            ))}
          </nav>
        )}
        {lang === "en" && <p className="text-xs text-muted-foreground">{t("frOnlyHint")}</p>}
      </header>
      {kinds.length === 0 && <p className="text-muted-foreground">{t("nothingYet")}</p>}
      {kinds.map(({ k, rows }) => (
        <section key={k} className="space-y-2.5" aria-labelledby={`k-${k}`}>
          <h2 id={`k-${k}`} className="text-lg font-semibold">
            {t(KIND_KEY[k])} <span className="text-sm font-normal text-muted-foreground">{rows.length}</span>
          </h2>
          <Entries rows={rows.slice(0, FIRST)} lang={lang} />
          {rows.length > FIRST && (
            <details className="group">
              <summary className="cursor-pointer text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: rows.length - FIRST })}</summary>
              <div className="mt-2.5">
                <Entries rows={rows.slice(FIRST)} lang={lang} />
              </div>
            </details>
          )}
        </section>
      ))}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}

/** The tips of one topic (leveling, PvP, raids…) of a version: a class filter (icons, with counts), then the tips grouped by kind, class and spec named on each. */
export async function SavoirTopicList({ version, topic, title, intro, searchParams, exclude, translatedOnly, toggle, before }: { toggle?: { pve: string; pvp: string }; before?: ReactNode; version: SavoirVersion; topic: SavoirTopic; title: string; intro: string; searchParams?: Promise<Record<string, string | string[] | undefined>>; exclude?: (e: SavoirEntry) => boolean; translatedOnly?: boolean }) {
  const [t, locale, sp] = await Promise.all([getTranslations("WowAdvice"), getLocale(), searchParams ?? Promise.resolve({} as Record<string, string | string[] | undefined>)]);
  const lang = locale === "en" ? "en" : "fr";
  const all = (await loadTopic(version, topic, lang)).filter((e) => !exclude?.(e) && !(translatedOnly && lang === "en" && !e.te));
  const classes = version === "forever" ? FOREVER_CLASSES : CLASSES;
  const want = typeof sp.classe === "string" ? sp.classe : "";
  const cls = classes.find((c) => classSlug(c) === want) ?? null;
  const rows = cls ? all.filter((r) => r.cls === cls || r.cls === null) : all;
  const kinds = KINDS.map((k) => ({ k, rows: rows.filter((r) => r.k === k) })).filter((g) => g.rows.length > 0);
  const here = (c: string | null) => `?${c ? `classe=${classSlug(c)}` : ""}`;
  const chip = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-prose text-muted-foreground">{intro}</p>
        <Link href={base(version)} className="inline-block text-sm font-medium text-brand-text hover:underline">
          {t("allClasses")} →
        </Link>
      </header>
      {toggle && (
        <Suspense>
          <PvePvpToggle pve={toggle.pve} pvp={toggle.pvp} />
        </Suspense>
      )}
      {before}
      <nav aria-label={t("filterClass")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link href={here(null)} className={chip(!cls)} aria-current={!cls ? "page" : undefined}>
          {t("everyClass")} <span className="text-xs opacity-70">{all.length}</span>
        </Link>
        {classes.map((c) => (
          <Link key={c} href={here(c)} className={chip(cls === c)} aria-label={classLabel(c, lang)} aria-current={cls === c ? "page" : undefined}>
            <Suspense fallback={<span className="size-6" />}>
              <ClassIcon cls={c} size={24} />
            </Suspense>
            <span className="hidden sm:inline">{classLabel(c, lang)}</span>
            <span className="text-xs opacity-70">{all.filter((r) => r.cls === c).length}</span>
          </Link>
        ))}
      </nav>
      {kinds.length === 0 && <p className="text-muted-foreground">{t("nothingYet")}</p>}
      {kinds.length > 0 && (
        <div className="sticky top-[var(--page-bar-top)] z-[var(--z-sticky)] -mx-4 space-y-2 border-b border-border/60 bg-background/95 px-4 py-2 backdrop-blur">
          {kinds.length > 1 && (
            <ScrollRow aria-label={t("sectionsNav")} className="flex gap-1.5 overflow-x-auto pb-0.5">
              {kinds.map(({ k, rows: list }) => (
                <a key={k} href={`#tk-${k}`} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium hover:border-info">
                  {t(KIND_KEY[k])} <span className="text-xs text-muted-foreground">{list.length}</span>
                </a>
              ))}
            </ScrollRow>
          )}
          <TipSearch targetId="tips-list" label={t("searchTips")} placeholder={t("searchTips")} />
        </div>
      )}
      <div id="tips-list" className="space-y-5">
      {kinds.map(({ k, rows: list }) => (
        <section key={k} className="space-y-2.5" aria-labelledby={`tk-${k}`}>
          <h2 id={`tk-${k}`} className="text-lg font-semibold">
            {t(KIND_KEY[k])} <span className="text-sm font-normal text-muted-foreground">{list.length}</span>
          </h2>
          <ul className="grid items-start gap-2.5 md:grid-cols-2">
            {list.slice(0, VISIBLE).map((r, i) => (
              <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title: r.cls ? `${r.sp ? `${specLabel(version === "forever" ? foreverSpecName(r.sp) : r.sp, lang)} ` : ""}${classLabel(r.cls, lang)} · ${lang === "en" ? (r.te ?? r.t) : r.t}` : lang === "en" ? (r.te ?? r.t) : r.t, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes: version === "forever" ? tipNotes(r, lang, t, topic === "economy") : undefined }} />
            ))}
          </ul>
          {list.length > VISIBLE && (
            <details data-more>
              <summary className="inline-flex min-h-10 cursor-pointer items-center text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: list.length - VISIBLE })}</summary>
              <ul className="mt-2.5 grid items-start gap-2.5 md:grid-cols-2">
                {list.slice(VISIBLE, cls ? undefined : VISIBLE + UNFILTERED_MORE).map((r, i) => (
                  <CreatorEntry key={`${r.v}-m${i}`} e={{ kind: r.k, title: r.cls ? `${r.sp ? `${specLabel(version === "forever" ? foreverSpecName(r.sp) : r.sp, lang)} ` : ""}${classLabel(r.cls, lang)} · ${lang === "en" ? (r.te ?? r.t) : r.t}` : lang === "en" ? (r.te ?? r.t) : r.t, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes: version === "forever" ? tipNotes(r, lang, t, topic === "economy") : undefined }} />
                ))}
              </ul>
              {!cls && list.length > VISIBLE + UNFILTERED_MORE && <p className="mt-2 text-sm text-muted-foreground">{t("moreByClass", { n: list.length - VISIBLE - UNFILTERED_MORE })}</p>}
            </details>
          )}
        </section>
      ))}
      </div>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}

const LEVEL_SECTIONS: { key: "start" | "questsDungeons" | "gold"; re: RegExp }[] = [
  { key: "gold", re: /\bor\b|monture|vend|économ|budget/i },
  { key: "questsDungeons", re: /donjon|quête|zone|tranche|layer|groupe|plusieurs/i },
  { key: "start", re: /./ },
];

/**
 * Leveling guide of WoW Forever: the tips that hold for every class in three steps (start, quests and dungeons, gold and mounts), then the
 * nine classes as cards (icon, tips, builds) that open their own leveling tips. With ?classe= it shows that class's tips instead.
 */
export async function LevelingGuide({ version, title, intro, searchParams }: { version: SavoirVersion; title: string; intro: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, locale, sp] = await Promise.all([getTranslations("WowAdvice"), getLocale(), searchParams]);
  if (typeof sp.classe === "string" && sp.classe) return <SavoirTopicList version={version} topic="leveling" title={title} intro={intro} searchParams={searchParams} />;
  const lang = locale === "en" ? "en" : "fr";
  const all = await loadTopic(version, "leveling", lang);
  const general = all.filter((r) => r.cls === null);
  const classes = version === "forever" ? FOREVER_CLASSES : CLASSES;
  const sections = LEVEL_SECTIONS.map((x) => ({ ...x, rows: [] as typeof general }));
  for (const r of general) (sections.find((x) => x.re.test(r.t)) ?? sections[2]).rows.push(r);
  const ordered = [sections[2], sections[1], sections[0]];
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-prose text-muted-foreground">{intro}</p>
        <p className="text-sm text-muted-foreground">{t("levelStats", { n: all.length, videos: new Set(all.map((r) => r.v)).size })}</p>
      </header>
      <div className="sticky top-[var(--page-bar-top)] z-[var(--z-sticky)] -mx-4 space-y-2 border-b border-border/60 bg-background/95 px-4 py-2 backdrop-blur">
        <ScrollRow aria-label={t("sectionsNav")} className="flex gap-1.5 overflow-x-auto pb-0.5">
          {ordered.filter((sec) => sec.rows.length > 0).map((sec) => (
            <a key={sec.key} href={`#lv-${sec.key}`} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium whitespace-nowrap hover:border-info">
              {t(`level_${sec.key}` as "level_start")} <span className="text-xs text-muted-foreground">{sec.rows.length}</span>
            </a>
          ))}
          <a href="#lv-classes" className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-border bg-card px-3 text-sm font-medium whitespace-nowrap hover:border-info">{t("levelByClass")}</a>
        </ScrollRow>
        <TipSearch targetId="level-list" label={t("searchTips")} placeholder={t("searchTips")} />
      </div>
      <div id="level-list" className="space-y-8">
      {ordered.map((sec, i) =>
        sec.rows.length === 0 ? null : (
          <section key={sec.key} className="space-y-3" aria-labelledby={`lv-${sec.key}`}>
            <h2 id={`lv-${sec.key}`} className="flex items-center gap-3 text-xl font-semibold">
              <span className="score flex size-8 items-center justify-center rounded-full bg-brand/15 text-sm font-bold text-brand-text">{i + 1}</span>
              {t(`level_${sec.key}` as "level_start")}
            </h2>
            <ul className="grid items-start gap-2.5 md:grid-cols-2">
              {sec.rows.slice(0, VISIBLE).map((r, j) => (
                <CreatorEntry key={`${r.v}-${j}`} e={{ kind: r.k, title: lang === "en" ? (r.te ?? r.t) : r.t, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes: version === "forever" ? tipNotes(r, lang, t, false) : undefined }} />
              ))}
            </ul>
            {sec.rows.length > VISIBLE && (
              <details data-more>
                <summary className="inline-flex min-h-10 cursor-pointer items-center text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: sec.rows.length - VISIBLE })}</summary>
                <ul className="mt-2.5 grid items-start gap-2.5 md:grid-cols-2">
              {sec.rows.slice(VISIBLE).map((r, j) => (
                <CreatorEntry key={`${r.v}-m${j}`} e={{ kind: r.k, title: lang === "en" ? (r.te ?? r.t) : r.t, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes: version === "forever" ? tipNotes(r, lang, t, false) : undefined }} />
              ))}
                </ul>
              </details>
            )}
          </section>
        ),
      )}
      </div>
      <section className="space-y-3" aria-labelledby="lv-classes">
        <h2 id="lv-classes" className="text-xl font-semibold">
          {t("levelByClass")}
        </h2>
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {classes.map((c) => {
            const rows = all.filter((r) => r.cls === c);
            return (
              <li key={c}>
                <Link href={`?classe=${classSlug(c)}`} className={`flex h-full items-center gap-3 rounded-xl border border-border bg-card p-3 transition hover:border-brand ${rows.length === 0 ? "opacity-60" : ""}`} style={{ borderLeft: `4px solid ${CLASS_COLOR[c] ?? "#888"}` }}>
                  <Suspense fallback={<span className="size-10" />}>
                    <ClassIcon cls={c} size={40} />
                  </Suspense>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{classLabel(c, lang)}</span>
                    <span className="block text-xs text-muted-foreground">{t("levelClassCount", { n: rows.length })}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}
