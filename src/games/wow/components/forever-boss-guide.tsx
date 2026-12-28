import { Suspense } from "react";
import { connection } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FOREVER_RAIDS, type BossSheet } from "@/games/wow/wiki-content/forever-bosses";
import { OPEN } from "@/core/site/features";
import { getClassicBossImage } from "@/games/wow/blizzard";
import { getForeverZones, type ForeverZone } from "@/games/wow/forever-logs";
import { intlLocale } from "@/i18n/format";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The Warcraft Logs encounter of a boss (by name), to link its best parses. Null when Warcraft Logs does not list it. Pure. */
export function matchEncounter(zones: ForeverZone[] | null, boss: string): { zone: number; boss: number } | null {
  if (!zones) return null;
  const n = norm(boss);
  for (const z of zones) {
    const e = z.encounters.find((x) => norm(x.name) === n || norm(x.name).includes(n) || n.includes(norm(x.name)));
    if (e) return { zone: z.id, boss: e.id };
  }
  return null;
}

/**
 * Boss guide of WoW Forever raids: for each raid its bosses, and for the bosses that have a sheet their abilities (rewritten from the
 * Warcraft Wiki, CC BY-SA 4.0, with the link and the check date), the last hotfix, and the link to the best parses.
 */
export async function ForeverBossGuide() {
  // Read at request time: the Blizzard and Warcraft Logs keys do not exist at build, a page frozen then shows no boss pictures.
  await connection();
  const [t, locale, zones] = await Promise.all([getTranslations("WowBoss"), getLocale(), getForeverZones()]);
  const lang = locale === "en" ? "en" : "fr";
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-prose text-muted-foreground">{t("intro")}</p>
        <p className="max-w-prose rounded-lg border border-border bg-card/60 p-3 text-sm text-muted-foreground">{t("warn")}</p>
      </header>
      {FOREVER_RAIDS.map((raid) => (
        <section key={raid.slug} className="space-y-4" aria-labelledby={`raid-${raid.slug}`}>
          <div className="space-y-1">
            <h2 id={`raid-${raid.slug}`} className="text-2xl font-semibold">
              {raid.name[lang]}
            </h2>
            <p className="text-sm text-muted-foreground">{t("raidMeta", { players: raid.players, level: raid.level })}</p>
            <p className="max-w-prose text-muted-foreground">{raid.intro[lang]}</p>
          </div>
          {raid.bosses.some((b) => typeof b !== "string") && (
            <ul className="grid gap-3 lg:grid-cols-2">
              {raid.bosses.map((b) => {
                if (typeof b === "string") return null;
                const enc = OPEN.wowForeverRaidParses ? matchEncounter(zones, b.name) : null;
                const parses = enc ? `/wow/forever/meta/raid?${new URLSearchParams({ zone: String(enc.zone), boss: String(enc.boss) })}` : null;
                return <BossCard key={b.name} b={b} lang={lang} parses={parses} t={t} />;
              })}
            </ul>
          )}
          {raid.bosses.some((b) => typeof b === "string") && (
            <div className="space-y-2">
              {raid.bosses.some((b) => typeof b !== "string") && <h3 className="text-sm font-semibold text-muted-foreground">{t("otherBosses")}</h3>}
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {raid.bosses.map((b) => {
                  if (typeof b !== "string") return null;
                  const enc = OPEN.wowForeverRaidParses ? matchEncounter(zones, b) : null;
                  const parses = enc ? `/wow/forever/meta/raid?${new URLSearchParams({ zone: String(enc.zone), boss: String(enc.boss) })}` : null;
                  return (
                    <li key={b} className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2">
                      <span className="text-sm font-medium">{b}</span>
                      {parses && (
                        <Link href={parses} className="shrink-0 text-xs font-medium text-brand-text hover:underline">
                          {t("parses")} →
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      ))}
      <Suspense fallback={null}>
        <ClassicBosses zones={zones} />
      </Suspense>
      <p className="text-xs text-muted-foreground">{t("more")}</p>
    </div>
  );
}

/** Bosses of the classic raids (Onyxia…) that Warcraft Logs lists for Forever and the Retail journal has a picture for: name and picture, nothing else is claimed about them. Nothing at all without a picture. */
async function ClassicBosses({ zones }: { zones: ForeverZone[] | null }) {
  if (!zones) return null;
  const own = new Set(FOREVER_RAIDS.map((r) => norm(r.name.en)));
  const classic = zones.filter((z) => !own.has(norm(z.name)));
  const t = await getTranslations("WowBoss");
  const found = (
    await Promise.all(classic.flatMap((z) => z.encounters.map(async (e) => ({ zone: z.name, boss: e.name, image: await getClassicBossImage(z.name, e.name) }))))
  ).filter((x) => x.image);
  if (found.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby="classic-bosses">
      <h2 id="classic-bosses" className="text-2xl font-semibold">
        {t("classicTitle")}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {found.map((x) => (
          <li key={`${x.zone}-${x.boss}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- Blizzard CDN picture */}
            <img src={x.image!} alt="" width={64} height={64} loading="lazy" className="size-14 shrink-0 rounded-xl border border-border bg-muted object-cover sm:size-16" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{x.boss}</span>
              <span className="block truncate text-xs text-muted-foreground">{x.zone}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">{t("artCredit")}</p>
    </section>
  );
}

type Tr = Awaited<ReturnType<typeof getTranslations<"WowBoss">>>;

function BossCard({ b, lang, parses, t }: { b: BossSheet; lang: "fr" | "en"; parses: string | null; t: Tr }) {
  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-semibold">{b.name}</h3>
        {parses && (
          <Link href={parses} className="inline-flex min-h-11 items-center text-sm font-medium text-brand-text hover:underline">
            {t("parses")} →
          </Link>
        )}
      </div>
      {b.notes?.map((n) => (
        <p key={n.fr} className="rounded-lg bg-muted/50 p-2.5 text-sm">
          {n[lang]}
        </p>
      ))}
      <dl className="grid gap-x-6 gap-y-2 text-sm md:grid-cols-2">
        {b.abilities.map((a) => (
          <div key={a.name}>
            <dt className="font-semibold">{a.name}</dt>
            <dd className="text-muted-foreground">{a[lang]}</dd>
          </div>
        ))}
      </dl>
      {b.hotfix && <p className="text-xs text-muted-foreground">{t("hotfix", { text: b.hotfix[lang] })}</p>}
      <p className="text-xs text-muted-foreground">
        {t("source", { date: new Date(b.checked).toLocaleDateString(intlLocale(lang), { timeZone: "UTC" }) })}{" "}
        <a href={b.wiki} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-text hover:underline">
          {t("openWiki")} ↗
        </a>
      </p>
    </li>
  );
}
