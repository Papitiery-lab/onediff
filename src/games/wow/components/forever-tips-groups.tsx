import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { ScrollRow } from "@/components/common/scroll-row";
import { TipSearch } from "@/components/common/tip-search";
import { ENCOUNTER_GROUPS, PROFESSIONS, hasMoney, prefixOf, professionOf, videoDate, type EncounterGroup } from "@/games/wow/forever-encounters";
import { classLabel, specLabel } from "@/games/wow/classes";
import { foreverSpecName } from "@/games/wow/forever-classes";
import { KINDS, loadTopic, type SavoirEntry, type SavoirTopic } from "@/games/wow/savoir";

type Row = SavoirEntry & { cls: string | null };
const FIRST = 4;
const TOPICS: SavoirTopic[] = ["raid", "dungeon", "economy"];

/** Every Forever tip of the three topics, once (a tip can belong to two topics). */
async function allTips(lang: "fr" | "en"): Promise<Row[]> {
  const seen = new Set<string>();
  // The English site shows no French text: a tip without an English title waits for its translation.
  return (await Promise.all(TOPICS.map((t) => loadTopic("forever", t, lang)))).flat().filter((r) => {
    if (lang === "en" && !r.te) return false;
    const k = `${r.v}|${r.t}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The reserves shown under a tip: dated prices, seen before/after the 16 December cuts. */
export function tipNotes(r: SavoirEntry, lang: "fr" | "en", t: (k: "priceDated" | "priceDatedLoose" | "videoDated" | "beforeCuts" | "afterCuts" | "oldPatch", v?: { date: string }) => string, price: boolean): string[] {
  const notes: string[] = [];
  // Forever tips with figures (ranks, percentages, seconds) or a patch fix: dated by their video, so a later change can be told apart.
  if (!price && r.d && /\d+\s?(%|po|pa|pc|points?|secondes?|minutes?|mètres)|correctif|patch|depuis le|1er décembre/i.test(r.f)) {
    const [y, m, d] = r.d.split("-").map(Number);
    notes.push(t("videoDated", { date: lang === "en" ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}` }));
  }
  if (price && hasMoney(r)) {
    const date = videoDate(r.v, lang);
    notes.push(date ? t("priceDated", { date }) : t("priceDatedLoose"));
  }
  if (r.p === 1) notes.push(t("beforeCuts"));
  if (r.p === 2) notes.push(t("afterCuts"));
  if (r.p === 3) notes.push(t("oldPatch"));
  return notes;
}

async function Cards({ rows, lang, price }: { rows: Row[]; lang: "fr" | "en"; price?: boolean }) {
  const t = await getTranslations("WowAdvice");
  const order = (a: Row, b: Row) => KINDS.indexOf(a.k) - KINDS.indexOf(b.k);
  return (
    <ul className="grid items-start gap-2.5 md:grid-cols-2">
      {[...rows].sort(order).map((r, i) => {
        const notes = tipNotes(r, lang, t, Boolean(price));
        const name = lang === "en" ? (r.te ?? r.t) : r.t;
        const title = r.cls ? `${r.sp ? `${specLabel(foreverSpecName(r.sp), lang)} ` : ""}${classLabel(r.cls, lang)} · ${name}` : name;
        return <CreatorEntry key={`${r.v}-${i}`} e={{ kind: r.k, title, steps: lang === "en" ? (r.se ?? r.s) : r.s, text: lang === "en" ? r.e : r.f, video: r.v, uncertain: Boolean(r.u), test: Boolean(r.ptr), notes }} />;
      })}
    </ul>
  );
}

/** Raid or dungeon tips from the videos, one block per instance (and boss), each block folding after a few tips. */
export async function EncounterTips({ kind, groups }: { kind: "raid" | "dungeon"; groups?: string[] }) {
  const [t, locale] = await Promise.all([getTranslations("WowAdvice"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const all = await allTips(lang);
  const list = ENCOUNTER_GROUPS.filter((g) => g.kind === kind && (!groups || groups.includes(g.id)));
  const blocks = list.map((g) => ({ g, rows: all.filter((r) => g.names.includes(prefixOf(r.t))) })).filter((b) => b.rows.length > 0);
  if (blocks.length === 0) return null;
  return (
    <section className="space-y-6" aria-labelledby={`enc-${kind}`}>
      <div className="space-y-1">
        <h2 id={`enc-${kind}`} className="text-2xl font-semibold tracking-tight">
          {t(kind === "raid" ? "raidTipsTitle" : "dungeonTipsTitle")}
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t(kind === "raid" ? "raidTipsIntro" : "dungeonTipsIntro")}</p>
      </div>
      <div className="sticky top-[var(--page-bar-top)] z-[var(--z-sticky)] -mx-4 space-y-2 border-b border-border/60 bg-background/95 px-4 py-2 backdrop-blur">
        {blocks.length > 1 && (
          <ScrollRow aria-label={t("sectionsNav")} className="flex gap-1.5 overflow-x-auto pb-0.5">
            {blocks.map(({ g, rows }) => (
              <a key={g.id} href={`#${g.id}`} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-sm font-medium whitespace-nowrap hover:border-info">
                {g.name[lang]} <span className="text-xs text-muted-foreground">{rows.length}</span>
              </a>
            ))}
          </ScrollRow>
        )}
        <TipSearch targetId={`enc-list-${kind}`} label={t("searchTips")} placeholder={t("searchTips")} />
      </div>
      <div id={`enc-list-${kind}`} className="space-y-6">
        {blocks.map(({ g, rows }) => (
          <GroupBlock key={g.id} g={g} rows={rows} lang={lang} />
        ))}
      </div>
    </section>
  );
}

async function GroupBlock({ g, rows, lang }: { g: EncounterGroup; rows: Row[]; lang: "fr" | "en" }) {
  const t = await getTranslations("WowAdvice");
  // Tips with the same start (a boss) stay together, in the order the group lists its names.
  const sorted = [...rows].sort((a, b) => g.names.indexOf(prefixOf(a.t)) - g.names.indexOf(prefixOf(b.t)));
  return (
    <div id={g.id} className="scroll-mt-24 space-y-2.5">
      <h3 className="text-lg font-semibold">
        {g.name[lang]} <span className="text-sm font-normal text-muted-foreground">{rows.length}</span>
      </h3>
      <Cards rows={sorted.slice(0, FIRST)} lang={lang} />
      {sorted.length > FIRST && (
        <details data-more>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: sorted.length - FIRST })}</summary>
          <div className="mt-2.5">
            <Cards rows={sorted.slice(FIRST)} lang={lang} />
          </div>
        </details>
      )}
    </div>
  );
}

/** Every Forever tip of one topic (PvP), by kind: a first handful, the rest folded. Figures carry the date of their video. */
export async function TopicTips({ topic }: { topic: SavoirTopic }) {
  const [t, locale] = await Promise.all([getTranslations("WowAdvice"), getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const seen = new Set<string>();
  const rows = (await loadTopic("forever", topic, lang)).filter((r) => (seen.has(`${r.v}|${r.t}`) ? false : (seen.add(`${r.v}|${r.t}`), true)));
  if (rows.length === 0) return null;
  const sorted = [...rows].sort((a, b) => KINDS.indexOf(a.k) - KINDS.indexOf(b.k));
  const SHOWN = 8;
  return (
    <section className="space-y-3" aria-labelledby={`ft-${topic}`}>
      <div className="space-y-1">
        <h2 id={`ft-${topic}`} className="text-2xl font-semibold tracking-tight">
          {t("foreverPvpTipsTitle")} <span className="text-sm font-normal text-muted-foreground">{rows.length}</span>
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t("foreverPvpTipsIntro")}</p>
      </div>
      <Cards rows={sorted.slice(0, SHOWN)} lang={lang} />
      {sorted.length > SHOWN && (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-brand-text hover:underline">{t("showMore", { n: sorted.length - SHOWN })}</summary>
          <div className="mt-2.5">
            <Cards rows={sorted.slice(SHOWN)} lang={lang} />
          </div>
        </details>
      )}
    </section>
  );
}

/** Gold and professions: a chip per profession (gold first), the tips of the chosen one. Prices carry the date of their video. */
export async function ProfessionTips({ searchParams }: { searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const [t, locale, sp] = await Promise.all([getTranslations("WowAdvice"), getLocale(), searchParams ?? Promise.resolve({} as Record<string, string | string[] | undefined>)]);
  const lang = locale === "en" ? "en" : "fr";
  const all = await allTips(lang);
  const counts = new Map<string, number>();
  const byProf = new Map<string, Row[]>();
  for (const r of all) {
    const p = professionOf(r);
    if (!p) continue;
    counts.set(p, (counts.get(p) ?? 0) + 1);
    byProf.set(p, [...(byProf.get(p) ?? []), r]);
  }
  const shown = PROFESSIONS.filter((p) => counts.has(p.id));
  const want = typeof sp.metier === "string" ? sp.metier : "or";
  const cur = shown.find((p) => p.id === want) ?? shown[0];
  if (!cur) return null;
  const chip = (active: boolean) => `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium ${active ? "border-brand bg-brand/15 text-brand-text" : "border-border bg-card text-muted-foreground hover:border-brand"}`;
  return (
    <section className="space-y-4" aria-labelledby="prof-tips">
      <div className="space-y-1">
        <h2 id="prof-tips" className="text-2xl font-semibold tracking-tight">
          {t("professionTipsTitle")}
        </h2>
        <p className="max-w-prose text-sm text-muted-foreground">{t("professionTipsIntro")}</p>
      </div>
      <nav aria-label={t("filterProfession")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {shown.map((p) => (
          <Link key={p.id} href={`?metier=${p.id}#prof-tips`} scroll={false} className={chip(p.id === cur.id)} aria-current={p.id === cur.id ? "page" : undefined}>
            {p[lang]} <span className="text-xs opacity-70">{counts.get(p.id)}</span>
          </Link>
        ))}
      </nav>
      <Cards rows={byProf.get(cur.id) ?? []} lang={lang} price />
    </section>
  );
}
