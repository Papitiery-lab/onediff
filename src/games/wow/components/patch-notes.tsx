import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { PageBand } from "@/components/common/page-band";
import { FilterLinks } from "@/components/common/filter-links";
import { classLabel, specLabel } from "@/games/wow/classes";
import { ClassIcon } from "@/games/wow/components/class-icon";
import { getPost, getPostList, type Post } from "@/games/wow/patches/client";
import { groupDay, type Change, type ClassChanges, type DayChanges } from "@/games/wow/patches/group";
import type { Effect } from "@/games/wow/patches/parse";
import type { Lang } from "@/i18n/format";
import { cn } from "@/lib/utils";

const MARK: Record<Effect, string> = { buff: "text-success", nerf: "text-danger", fix: "text-muted-foreground", change: "text-info" };
const SYMBOL: Record<Effect, string> = { buff: "▲", nerf: "▼", fix: "✓", change: "●" };
const VERDICT: Record<ClassChanges["verdict"], string> = {
  buff: "bg-success text-background",
  nerf: "bg-danger text-background",
  mixed: "border border-border",
  change: "border border-border text-muted-foreground",
  fix: "border border-border text-muted-foreground",
};

const SECTION_FR: Record<string, string> = {
  "dungeons and raids": "Donjons et raids",
  dungeons: "Donjons",
  items: "Objets",
  "items and spells": "Objets et sorts",
  quests: "Quêtes",
  professions: "Métiers",
  mounts: "Montures",
  holidays: "Fêtes",
  housing: "Habitations",
  camping: "Camping",
  world: "Monde",
  races: "Races",
  "races and reputations": "Races et réputations",
  riding: "Monte",
  spells: "Sorts",
  npcs: "PNJ",
  enemies: "Ennemis",
  "enemies and npcs": "Ennemis et PNJ",
  "player versus player": "Joueur contre joueur",
  "user interface": "Interface",
  "user interface and accessibility": "Interface et accessibilité",
  reputation: "Réputation",
  rewards: "Récompenses",
  lorewalking: "Marche dans l'histoire",
  talebound: "Talebound",
  "omnium folio": "Omnium Folio",
  "customer support": "Assistance",
  legacy: "Héritage",
  "legacy system": "Système d'héritage",
  "feast of winter veil": "Voile d'hiver",
  "stranglethorn fishing extravaganza": "Concours de pêche de Strangleronce",
};

const sectionName = (name: string, lang: Lang) => (lang === "fr" ? SECTION_FR[name.toLowerCase()] ?? name : name) || (lang === "fr" ? "Autres" : "Other");

/** "Hotfixes: December 21, 2026" in French; the other titles stay as Blizzard wrote them. */
const postLabel = (title: string, lang: Lang) => {
  const t = title.replace(/^WoW: Forever\s*/i, "").replace(/\s+-\s+/, " · ").replace(/^Hotfixes?:?\s*/i, lang === "fr" ? "Correctifs à chaud : " : "Hotfixes: ");
  return lang === "fr" ? t.replace(/(\w+) (\d{1,2}), (\d{4})/, (m, mo: string, d: string, y: string) => { const i = ["january","february","march","april","may","june","july","august","september","october","november","december"].indexOf(mo.toLowerCase()); return i < 0 ? m : `${d} ${["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"][i]} ${y}`; }) : t;
};

const dateLabel = (iso: string, lang: Lang) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" });

async function Lines({ changes, lang }: { changes: Change[]; lang: Lang }) {
  const t = await getTranslations("WowPatches");
  const main = changes.filter((c) => c.effect !== "fix");
  const fixes = changes.filter((c) => c.effect === "fix");
  const row = (c: Change, i: number) => {
    // On the French page Blizzard's French wording when its French post has the line; English otherwise (the span says which).
    const fr = lang === "fr" ? c.fr : undefined;
    const text = fr?.text ?? c.text;
    const notes = fr?.notes ?? c.notes;
    const context = fr?.context ?? c.context;
    if (c.dev) {
      return (
        <li key={i} lang={fr || lang === "en" ? lang : "en"} className="py-1 pl-5 text-xs text-muted-foreground">
          {t("devNote")} {text}
        </li>
      );
    }
    return (
      <li key={i} className="flex gap-2 py-1 text-sm">
        <span aria-hidden className={cn("w-3 shrink-0 text-center text-xs leading-5", MARK[c.effect])}>
          {SYMBOL[c.effect]}
        </span>
        <span className="sr-only">{t(`effect.${c.effect}`)} :</span>
        <span lang={fr || lang === "en" ? lang : "en"} className="min-w-0 break-words">
          {context.length > 0 && <span className="font-medium">{context.join(" · ")} : </span>}
          {text}
          {notes.map((n, k) => (
            <span key={k} className="mt-0.5 block text-xs text-muted-foreground">
              {n}
            </span>
          ))}
        </span>
      </li>
    );
  };
  return (
    <>
      <ul>{main.map(row)}</ul>
      {fixes.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-muted-foreground">{t("fixes", { count: fixes.length })}</summary>
          <ul>{fixes.map(row)}</ul>
        </details>
      )}
    </>
  );
}

async function ClassCard({ c, lang }: { c: ClassChanges; lang: Lang }) {
  const t = await getTranslations("WowPatches");
  return (
    <li className="min-w-0 break-words rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <Suspense fallback={<span className="size-8" />}>
          <ClassIcon cls={c.cls} size={32} />
        </Suspense>
        <span className="font-medium">{classLabel(c.cls, lang)}</span>
        <span className={cn("ml-auto rounded px-2 py-0.5 text-xs", VERDICT[c.verdict])}>{t(`verdict.${c.verdict}`)}</span>
      </div>
      <div className="mt-2 space-y-2 border-t border-border pt-2">
        {c.specs.map((s) => (
          <div key={s.spec ?? "all"}>
            <p className="flex items-center gap-2 text-sm font-semibold">
              {s.spec ? (
                <>
                  <Suspense fallback={<span className="size-5" />}>
                    <ClassIcon cls={c.cls} spec={s.spec} size={20} />
                  </Suspense>
                  {specLabel(s.spec, lang)}
                </>
              ) : (
                t("allSpecs")
              )}
            </p>
            <Lines changes={s.changes} lang={lang} />
          </div>
        ))}
      </div>
    </li>
  );
}

async function Day({ day, lang }: { day: DayChanges; lang: Lang }) {
  const t = await getTranslations("WowPatches");
  const lines = [...day.general, ...day.classes.flatMap((c) => c.specs.flatMap((x) => x.changes))].filter((c) => !c.dev);
  const untranslated = lines.filter((c) => !c.fr).length;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t("summary", { buff: day.counts.buff, nerf: day.counts.nerf, fix: day.counts.fix })}
      </p>
      {lang === "fr" && untranslated > 0 && <p className="text-xs text-muted-foreground">{t("notTranslated")}</p>}
      {day.general.length > 0 && (
        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="text-lg font-semibold">{t("allClasses")}</h2>
          <Lines changes={day.general} lang={lang} />
        </section>
      )}
      {day.classes.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {day.classes.map((c) => (
            <ClassCard key={c.cls} c={c} lang={lang} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("noClass")}</p>
      )}
      {day.others.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t("others")}</h2>
          {day.others.map((o, i) => (
            <details key={i} className="rounded-xl border border-border bg-card px-4 py-2">
              <summary className="cursor-pointer text-sm font-medium">
                {lang === "fr" && o.frName ? o.frName : sectionName(o.name, lang)} <span className="text-muted-foreground">({o.changes.length})</span>
              </summary>
              <Lines changes={o.changes} lang={lang} />
            </details>
          ))}
        </section>
      )}
    </div>
  );
}

async function Notes({ game, path, searchParams }: { game: "retail" | "forever"; path: string; searchParams: Promise<{ patch?: string; jour?: string }> }) {
  const [{ patch, jour }, list, t, locale] = await Promise.all([searchParams, getPostList(game), getTranslations("WowPatches"), getLocale()]);
  const lang = (locale === "en" ? "en" : "fr") as Lang;
  const posts = (await Promise.all(list.slice(0, 10).map(getPost))).filter((p): p is Post => !!p && p.days.length > 0);
  if (posts.length === 0) return <p className="text-muted-foreground">{t("down")}</p>;
  const grouped = new Map(posts.map((p) => [p, p.days.map(groupDay)]));
  const balance = (d: DayChanges) => d.counts.buff + d.counts.nerf > 0;
  // The page opens on the newest day with buffs or nerfs, not on a day of plain fixes; a chosen post or day wins.
  const asked = posts.find((p) => String(p.id) === patch);
  const firstBalance = posts.map((p) => ({ p, d: (grouped.get(p) ?? []).find(balance) })).find((x) => x.d);
  const post = asked ?? firstBalance?.p ?? posts[0];
  const days = grouped.get(post) ?? [];
  const day = days.find((d) => (d.date ?? "all") === jour) ?? days.find(balance) ?? days[0];
  const href = (p: Post, d?: DayChanges) => {
    const q = new URLSearchParams();
    q.set("patch", String(p.id));
    if (d) q.set("jour", d.date ?? "all");
    return q.size ? `${path}?${q}` : path;
  };
  return (
    <>
      {posts.length > 1 && (
        <FilterLinks
          label={t("post")}
          current={String(post.id)}
          items={posts.map((p) => ({ value: String(p.id), label: postLabel(p.title, lang), href: href(p) }))}
        />
      )}
      {days.length > 1 && (
        <FilterLinks
          label={t("day")}
          current={day.date ?? "all"}
          items={days.slice(0, 12).map((d) => ({ value: d.date ?? "all", label: (d.date ? dateLabel(d.date, lang) : t("allDays")) + (balance(d) ? " ▲▼" : ""), href: href(post, d) }))}
        />
      )}
      <p className="text-xs text-muted-foreground">
        {t("legend")}{" "}
        <a href={post.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
          {t("official")} ↗
        </a>
      </p>
      <Day day={day} lang={lang} />
    </>
  );
}

/** The patch page of a game: Blizzard's official update notes (patch notes, class tuning, hotfixes) sorted by class and specialization. */
export async function WowPatchPage({ game, path, searchParams }: { game: "retail" | "forever"; path: string; searchParams: Promise<{ patch?: string; jour?: string }> }) {
  const t = await getTranslations("WowPatches");
  return (
    <section className="space-y-5">
      <PageBand tone={game === "forever" ? "forever" : "wow"} title={t(game === "forever" ? "titleForever" : "title")} />
      <p className="max-w-2xl text-muted-foreground">{t("intro")}</p>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
        <Notes game={game} path={path} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
