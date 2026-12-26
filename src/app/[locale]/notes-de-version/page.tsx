import type { Metadata } from "next";
import { Suspense } from "react";
import { ChevronDown } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { seoMetadata } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { NOTES, NOTE_GAMES, gamesOfGroup, noteForGame, type NoteGame, type ReleaseNote } from "@/core/release-notes/notes";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ReleaseNotes");
  return seoMetadata({ path: "/notes-de-version", locale: await getLocale(), title: t("title"), description: t("intro").slice(0, 155) });
}

type Lang = "fr" | "en";
/** Older updates shown before "Show more": a month of daily batches stays one screen long once folded. */
const STEP = 30;

const href = (game: NoteGame | null, n?: number) => {
  const q = [game ? `jeu=${game}` : "", n ? `n=${n}` : ""].filter(Boolean).join("&");
  return `/notes-de-version${q ? `?${q}` : ""}`;
};

/** A short update lists its groups; a long one (more than 3 groups) folds each group under its title and count, so opening it stays one screen. */
function Groups({ note, lang }: { note: ReleaseNote; lang: Lang }) {
  const items = (g: ReleaseNote["groups"][number]) => (
    <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-muted-foreground">
      {g.items.map((i) => (
        <li key={i.fr}>{i[lang]}</li>
      ))}
    </ul>
  );
  if (note.groups.length > 3)
    return (
      <div className="divide-y divide-border border-y border-border">
        {note.groups.map((g) => (
          <details key={g.title.fr} className="group/g">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
              <h3 className="min-w-0 flex-1 text-base font-semibold">{g.title[lang]}</h3>
              <span className="text-sm text-muted-foreground tabular-nums">{g.items.length}</span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open/g:rotate-180" />
            </summary>
            <div className="pb-3">{items(g)}</div>
          </details>
        ))}
      </div>
    );
  return (
    <div className="space-y-4">
      {note.groups.map((g) => (
        <div key={g.title.fr} className="space-y-1.5">
          <h3 className="text-base font-semibold">{g.title[lang]}</h3>
          {items(g)}
        </div>
      ))}
    </div>
  );
}

/**
 * The latest update is open; every older one is a folded line (date, title, number of changes) that opens in place, under its month
 * (Martin, 26/12: readable without scrolling forever). A row of games narrows the list to the groups about one game.
 */
function List({ shown, game, locale }: { shown: number; game: NoteGame | null; locale: string }) {
  const lang: Lang = locale === "en" ? "en" : "fr";
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const used = new Set(NOTES.flatMap((n) => n.groups.flatMap(gamesOfGroup)));
  const chips: { key: NoteGame | null; label: string }[] = [
    { key: null, label: lang === "en" ? "All" : "Tout" },
    ...NOTE_GAMES.filter((g) => used.has(g.key)).map((g) => ({ key: g.key as NoteGame, label: g[lang] })),
    ...(used.has("site") ? [{ key: "site" as NoteGame, label: lang === "en" ? "Whole site" : "Tout le site" }] : []),
  ];
  const notes = NOTES.map((n) => noteForGame(n, game)).filter((n): n is ReleaseNote => n !== null);
  const [latest, ...older] = notes;
  const rest = older.slice(0, shown);
  const count = (n: ReleaseNote) => n.groups.reduce((s, g) => s + g.items.length, 0);
  const changes = (k: number) => (lang === "en" ? `${k} change${k > 1 ? "s" : ""}` : `${k} changement${k > 1 ? "s" : ""}`);
  const monthOf = (n: ReleaseNote) => n.date.slice(0, 7);
  return (
    <>
      <nav aria-label={lang === "en" ? "Filter by game" : "Filtrer par jeu"} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {chips.map((c) => (
          <Link
            key={c.key ?? "all"}
            href={href(c.key)}
            scroll={false}
            aria-current={c.key === game ? "true" : undefined}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium",
              c.key === game ? "border-info bg-info/15 text-info-text" : "border-border bg-card text-muted-foreground hover:border-info",
            )}
          >
            {c.label}
          </Link>
        ))}
      </nav>

      {latest ? (
        <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby={`n-${latest.date}`}>
          <div className="space-y-1">
            <time dateTime={latest.date} className="text-sm font-medium text-muted-foreground">
              {day.format(new Date(latest.date))}
            </time>
            <h2 id={`n-${latest.date}`} className="text-xl font-semibold sm:text-2xl">
              {latest.title[lang]}
            </h2>
            {game ? null : <p className="leading-relaxed text-muted-foreground">{latest.summary[lang]}</p>}
          </div>
          <Groups note={latest} lang={lang} />
        </section>
      ) : (
        <p className="py-6 text-muted-foreground">{lang === "en" ? "No update for this game yet." : "Pas encore de mise à jour pour ce jeu."}</p>
      )}

      {rest.length ? (
        <div className="space-y-2">
          {rest.map((n, i) => (
            <div key={`${n.date}-${i}`} className="space-y-2">
              {i === 0 || monthOf(rest[i - 1]) !== monthOf(n) ? (
                <h2 className="pt-4 text-sm font-semibold text-muted-foreground first-letter:uppercase">{month.format(new Date(n.date))}</h2>
              ) : null}
              <details className="group rounded-xl border border-border bg-card open:pb-4">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2.5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{n.title[lang]}</span>
                    <span className="block text-sm text-muted-foreground">
                      <time dateTime={n.date}>{day.format(new Date(n.date))}</time> · {changes(count(n))}
                    </span>
                  </span>
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t border-border px-4 pt-3">
                  {game ? null : <p className="leading-relaxed text-muted-foreground">{n.summary[lang]}</p>}
                  <Groups note={n} lang={lang} />
                </div>
              </details>
            </div>
          ))}
        </div>
      ) : null}

      {shown < older.length && (
        <p className="text-center">
          <Link href={href(game, shown + STEP)} scroll={false} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-5 text-sm font-semibold hover:border-info">
            {lang === "en" ? "Show more" : "Voir plus"}
          </Link>
        </p>
      )}
    </>
  );
}

/** The game filter and the number of folded updates are read inside Suspense so the page stays prerendered. */
async function Shown({ searchParams, locale }: { searchParams: Promise<Record<string, string | string[] | undefined>>; locale: string }) {
  const sp = await searchParams;
  const n = Math.floor(Number(typeof sp.n === "string" ? sp.n : STEP)) || STEP;
  const asked = typeof sp.jeu === "string" ? sp.jeu : "";
  const game = asked === "site" || NOTE_GAMES.some((g) => g.key === asked) ? (asked as NoteGame) : null;
  return <List shown={Math.min(Math.max(n, STEP), NOTES.length)} game={game} locale={locale} />;
}

/** Release notes, written for players (data in src/core/release-notes/notes.ts: the entry format is unchanged). */
export default async function Page({ params, searchParams }: PageProps<"/[locale]/notes-de-version">) {
  const [{ locale }, t] = await Promise.all([params, getTranslations("ReleaseNotes")]);
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<List shown={STEP} game={null} locale={locale} />}>
        <Shown searchParams={searchParams} locale={locale} />
      </Suspense>
    </article>
  );
}
