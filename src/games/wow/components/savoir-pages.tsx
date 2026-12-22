import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { CLASSES, CLASS_SPECS, classFromSlug, classSlug, specFromSlug, specSlug } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { KINDS, loadSavoir, loadTopic, savoirCount, type SavoirEntry, type SavoirKind, type SavoirTopic, type SavoirVersion } from "@/games/wow/savoir";

const base = (v: SavoirVersion) => (v === "forever" ? "/wow/forever/conseils" : "/wow/conseils");
const KIND_KEY: Record<SavoirKind, "kindBuild" | "kindPlan" | "kindCounter" | "kindReflex" | "kindTip"> = { build: "kindBuild", plan: "kindPlan", counter: "kindCounter", reflex: "kindReflex", tip: "kindTip" };
const FIRST = 6;

/** Home of the creators' advice: the 13 classes (icons, number of tips), then what holds for every class. */
export async function SavoirIndex({ version }: { version: SavoirVersion }) {
  const t = await getTranslations("WowAdvice");
  const general = savoirCount(version, null).n;
  const total = CLASSES.reduce((n, c) => n + savoirCount(version, c).n, 0) + general;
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
        {CLASSES.map((cls) => {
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
  const specName = cls && spec ? specFromSlug(cls, spec) : null;
  const all = await loadSavoir(version, cls);
  const counts = savoirCount(version, cls).specs;
  const shown = specName ? all.filter((r) => r.sp === specName || !r.sp) : all;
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
              <ClassIcon cls={cls} spec={specName} size={48} />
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
            {CLASS_SPECS[cls].map((s) => (
              <Link key={s} href={`${base(version)}/${slug}?spec=${specSlug(s)}`} aria-current={specName === s ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-medium ${specName === s ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`}>
                <Suspense fallback={<span className="size-6" />}>
                  <ClassIcon cls={cls} spec={s} size={24} />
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

/** The tips of one topic (leveling, PvP, raids…) of a version, all classes together, class and spec named on each tip. */
export async function SavoirTopicList({ version, topic, title, intro }: { version: SavoirVersion; topic: SavoirTopic; title: string; intro: string }) {
  const [t, locale] = await Promise.all([getTranslations("WowAdvice"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const rows = await loadTopic(version, topic);
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="max-w-prose text-muted-foreground">{intro}</p>
        <Link href={base(version)} className="inline-block text-sm font-medium text-brand-text hover:underline">
          {t("allClasses")} →
        </Link>
      </header>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("nothingYet")}</p>
      ) : (
        <ul className="grid gap-2.5 md:grid-cols-2">
          {rows.map((r, i) => (
            <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title: r.cls ? `${r.sp ? `${r.sp} ` : ""}${r.cls} · ${r.t}` : r.t, steps: r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr) }} />
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </div>
  );
}
