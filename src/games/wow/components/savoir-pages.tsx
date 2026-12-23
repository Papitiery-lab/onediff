import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { CLASSES, CLASS_SPECS, classFromSlug, classSlug, specFromSlug, specSlug } from "@/games/wow/classes";
import { FOREVER_CLASSES, foreverIconSpec, foreverSpecName, foreverSpecs } from "@/games/wow/forever-classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { KINDS, loadSavoir, loadTopic, savoirCount, type SavoirEntry, type SavoirKind, type SavoirTopic, type SavoirVersion } from "@/games/wow/savoir";

const base = (v: SavoirVersion) => (v === "forever" ? "/wow/forever/conseils" : "/wow/conseils");
const KIND_KEY: Record<SavoirKind, "kindBuild" | "kindPlan" | "kindCounter" | "kindReflex" | "kindTip"> = { build: "kindBuild", plan: "kindPlan", counter: "kindCounter", reflex: "kindReflex", tip: "kindTip" };
const FIRST = 6;

/** Home of the creators' advice: the 13 classes (icons, number of tips), then what holds for every class. */
export async function SavoirIndex({ version }: { version: SavoirVersion }) {
  const t = await getTranslations("WowAdvice");
  const general = savoirCount(version, null).n;
  const classes = version === "forever" ? FOREVER_CLASSES : CLASSES;
  const total = classes.reduce((n, c) => n + savoirCount(version, c).n, 0) + general;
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
          const c = savoirCount(version, cls);
          return (
            <li key={cls}>
              <Link href={`${base(version)}/${classSlug(cls)}`} className={`flex min-h-20 items-center gap-3 rounded-xl border border-border bg-gradient-to-br from-muted/70 via-card to-card p-3 transition hover:border-brand ${c.n === 0 ? "opacity-60" : ""}`}>
                <Suspense fallback={<span className="size-11" />}>
                  <ClassIcon cls={cls} size={44} />
                </Suspense>
                <span className="min-w-0">
                  <span className="block text-sm leading-tight font-extrabold tracking-wide break-words uppercase sm:text-base">{cls}</span>
                  <span className="block text-xs text-muted-foreground">{c.n > 0 ? t("count", { n: c.n }) : t("none")}</span>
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
  return (
    <ul className="grid gap-2.5 md:grid-cols-2">
      {rows.map((r, i) => (
        <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title: r.t, steps: r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr) }} />
      ))}
    </ul>
  );
}

/** Advice of one class (or of everybody) grouped by kind, with the specializations as tappable icons. */
export async function SavoirClass({ version, slug, spec }: { version: SavoirVersion; slug: string; spec?: string }) {
  const [t, locale] = await Promise.all([getTranslations("WowAdvice"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const everybody = slug === "pour-tous";
  const cls = everybody ? null : classFromSlug(slug);
  if (!everybody && !cls) notFound();
  if (cls && version === "forever" && !FOREVER_CLASSES.includes(cls)) notFound();
  const specs = cls ? (version === "forever" ? foreverSpecs(cls) : CLASS_SPECS[cls]) : [];
  const specName = cls && spec ? (specs.find((s) => specSlug(s) === spec) ?? (version === "forever" ? null : specFromSlug(cls, spec))) : null;
  const all = await loadSavoir(version, cls);
  // Forever: the tips keep the spec names of their source, mapped to the Forever trees (Outlaw is Combat, Guardian is Feral).
  const specOf = (r: SavoirEntry) => (r.sp ? (version === "forever" ? foreverSpecName(r.sp) : r.sp) : undefined);
  const counts: Record<string, number> = version === "forever" ? all.reduce<Record<string, number>>((m, r) => { const s = specOf(r); if (s) m[s] = (m[s] ?? 0) + 1; return m; }, {}) : savoirCount(version, cls).specs;
  const shown = specName ? all.filter((r) => specOf(r) === specName || !r.sp) : all;
  const iconSpec = (s: string) => (version === "forever" ? foreverIconSpec(s) : s);
  const kinds = KINDS.map((k) => ({ k, rows: shown.filter((r) => r.k === k) })).filter((g) => g.rows.length > 0);
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Link href={base(version)} className="text-sm font-medium text-brand-text hover:underline">
          ← {t("allClasses")}
        </Link>
        <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
          {cls && (
            <Suspense fallback={<span className="size-12" />}>
              <ClassIcon cls={cls} spec={specName ? iconSpec(specName) : specName} size={48} />
            </Suspense>
          )}
          <span>{cls ? (specName ? `${specName} ${cls}` : cls) : t("generalTitle")}</span>
          <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{version === "forever" ? "Forever" : "Retail"}</span>
        </h1>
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
                {s}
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
export async function SavoirTopicList({ version, topic, title, intro, searchParams }: { version: SavoirVersion; topic: SavoirTopic; title: string; intro: string; searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, locale, sp] = await Promise.all([getTranslations("WowAdvice"), getLocale(), searchParams ?? Promise.resolve({} as Record<string, string | string[] | undefined>)]);
  const lang = locale === "en" ? "en" : "fr";
  const all = await loadTopic(version, topic);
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
      <nav aria-label={t("filterClass")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        <Link href={here(null)} className={chip(!cls)} aria-current={!cls ? "page" : undefined}>
          {t("everyClass")} <span className="text-xs opacity-70">{all.length}</span>
        </Link>
        {classes.map((c) => (
          <Link key={c} href={here(c)} className={chip(cls === c)} aria-label={c} aria-current={cls === c ? "page" : undefined}>
            <Suspense fallback={<span className="size-6" />}>
              <ClassIcon cls={c} size={24} />
            </Suspense>
            <span className="hidden sm:inline">{c}</span>
            <span className="text-xs opacity-70">{all.filter((r) => r.cls === c).length}</span>
          </Link>
        ))}
      </nav>
      {kinds.length === 0 && <p className="text-muted-foreground">{t("nothingYet")}</p>}
      {kinds.map(({ k, rows: list }) => (
        <section key={k} className="space-y-2.5" aria-labelledby={`tk-${k}`}>
          <h2 id={`tk-${k}`} className="text-lg font-semibold">
            {t(KIND_KEY[k])} <span className="text-sm font-normal text-muted-foreground">{list.length}</span>
          </h2>
          <ul className="grid gap-2.5 md:grid-cols-2">
            {list.slice(0, FIRST * 2).map((r, i) => (
              <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title: r.cls ? `${r.sp ? `${version === "forever" ? foreverSpecName(r.sp) : r.sp} ` : ""}${r.cls} · ${r.t}` : r.t, steps: r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr) }} />
            ))}
          </ul>
          {list.length > FIRST * 2 && (
            <details>
              <summary className="cursor-pointer text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: list.length - FIRST * 2 })}</summary>
              <ul className="mt-2.5 grid gap-2.5 md:grid-cols-2">
                {list.slice(FIRST * 2).map((r, i) => (
                  <CreatorEntry key={`${r.v}-m${i}`} e={{ kind: r.k, title: r.cls ? `${r.sp ? `${version === "forever" ? foreverSpecName(r.sp) : r.sp} ` : ""}${r.cls} · ${r.t}` : r.t, steps: r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr) }} />
                ))}
              </ul>
            </details>
          )}
        </section>
      ))}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}
