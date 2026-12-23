import { SectionTitle } from "@/components/common/section-title";
import { Link } from "@/i18n/navigation";
import { seoMetadata } from "@/core/site/seo";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Messages } from "next-intl";
import { useTranslations } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { ChampionStats } from "@/games/lol/components/champion-stats";
import { CreatorAdvice } from "@/games/lol/components/creator-advice";
import { getChampion, type Lang, type Spell } from "@/games/lol/data/ddragon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const num = (n: number, lang: Lang) => n.toLocaleString(lang === "en" ? "en-US" : "fr-FR", { maximumFractionDigits: 3 });

type StatKey = keyof Messages["Lol"]["statNames"];
/** [stat at level 1, gain per level]. Labels are in the "Lol.statNames" messages. */
const STATS: [StatKey, string?][] = [
  ["hp", "hpperlevel"],
  ["hpregen", "hpregenperlevel"],
  ["mp", "mpperlevel"],
  ["attackdamage", "attackdamageperlevel"],
  ["attackspeed", "attackspeedperlevel"],
  ["armor", "armorperlevel"],
  ["spellblock", "spellblockperlevel"],
  ["attackrange"],
  ["movespeed"],
];

function SpellBlock({ s }: { s: Spell }) {
  const t = useTranslations("Lol");
  const range = s.range === "global" ? t("rangeGlobal") : s.range;
  const meta = [s.cooldown && t("cooldown", { v: s.cooldown }), s.cost && t("cost", { v: s.cost }), range && t("range", { v: range })].filter(Boolean);
  return (
    <li className="flex gap-3 border-t border-border py-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={s.icon} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0" />
      <div className="min-w-0 space-y-1">
        <p className="font-medium">
          <span className="font-pixel mr-2 text-xs text-muted-foreground">{s.key}</span>
          {s.name}
        </p>
        {s.text.map((l, i) => (
          <p key={i} className="text-sm leading-relaxed">
            {l}
          </p>
        ))}
        {meta.length > 0 && <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>}
      </div>
    </li>
  );
}

export async function generateMetadata({ params }: PageProps<"/[locale]/lol/champions/[id]">) {
  const { id } = await params;
  const locale = await getLocale();
  const [t, c] = await Promise.all([getTranslations("Seo"), getChampion(id, locale as Lang).catch(() => null)]);
  const path = `/lol/champions/${id}`;
  if (!c) return seoMetadata({ path, locale, title: t("lolChampions.title"), description: t("lolChampions.description"), noindex: true });
  const values = { name: c.name, title: c.title };
  return seoMetadata({ path, locale, title: t("champion.title", values), description: t("champion.description", values) });
}

async function Fiche({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ role?: string }> }) {
  const [{ id }, { role }] = await Promise.all([params, searchParams]);
  const lang = (await getLocale()) as Lang;
  const t = await getTranslations("Lol");
  const c = await getChampion(id, lang);
  if (!c) notFound();
  const resKey = `resources.${c.resource}` as const;
  const resource = t.has(resKey as "resources.Mana") ? t(resKey as "resources.Mana") : c.resource.toLowerCase();

  return (
    <article className="space-y-8">
      <header className="relative -mx-4 overflow-hidden sm:mx-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.splash} alt="" width={1215} height={717} className="h-56 w-full object-cover object-top sm:h-72" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute right-4 bottom-4 left-4 space-y-1">
          <Link href="/lol/champions" className="text-sm text-muted-foreground hover:text-foreground">
            ← {t("champions")}
          </Link>
          <h1 className="text-4xl font-semibold tracking-tight">{c.name}</h1>
          <p className="text-muted-foreground first-letter:uppercase">{c.title}</p>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">{t("rolesLabel")}</p>
          <p className="font-medium">{c.roles.map((r) => t(`roles.${r}`)).join(", ") || "—"}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">{t("resource")}</p>
          <p className="font-medium first-letter:uppercase">{resource}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">{t("difficulty")}</p>
          <p className="score">{c.info.difficulty}/10</p>
        </div>
      </section>

      <Suspense fallback={null}>
        <ChampionStats championId={Number(c.key)} role={role} />
      </Suspense>

      <Suspense fallback={null}>
        <CreatorAdvice names={[c.name, c.id]} />
      </Suspense>

      <section className="space-y-2">
        <SectionTitle>{t("abilities")}</SectionTitle>
        <ul>
          <SpellBlock s={c.passive} />
          {c.spells.map((s) => (
            <SpellBlock key={s.key} s={s} />
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <SectionTitle>{t("stats")}</SectionTitle>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("stat")}</TableHead>
              <TableHead className="text-right">{t("level1")}</TableHead>
              <TableHead className="text-right">{t("perLevel")}</TableHead>
              <TableHead className="text-right">{t("level18")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {STATS.filter(([k]) => c.stats[k] !== undefined && !(k === "mp" && !c.stats.mp)).map(([k, per]) => {
              const base = c.stats[k];
              const gain = per ? c.stats[per] ?? 0 : 0;
              // Attack speed grows by a percentage of the base value.
              const at18 = k === "attackspeed" ? base * (1 + (gain * 17) / 100) : base + gain * 17;
              return (
                <TableRow key={k}>
                  <TableCell>{k === "mp" ? `${resource.charAt(0).toUpperCase()}${resource.slice(1)}` : t(`statNames.${k}`)}</TableCell>
                  <TableCell className="text-right tabular-nums">{num(base, lang)}</TableCell>
                  <TableCell className="text-right tabular-nums">{gain ? `+${num(gain, lang)}${k === "attackspeed" ? " %" : ""}` : "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{gain ? num(at18, lang) : num(base, lang)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </section>

      {(c.allyTips.length > 0 || c.enemyTips.length > 0) && (
        <section className="grid gap-6 sm:grid-cols-2">
          {c.allyTips.length > 0 && (
            <div className="space-y-2">
              <SectionTitle>{t("playTips")}</SectionTitle>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {c.allyTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
          {c.enemyTips.length > 0 && (
            <div className="space-y-2">
              <SectionTitle>{t("counterTips")}</SectionTitle>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {c.enemyTips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="max-w-3xl space-y-2">
        <SectionTitle>{t("lore")}</SectionTitle>
        <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{c.lore}</p>
      </section>
    </article>
  );
}

export default async function ChampionPage({ params, searchParams }: PageProps<"/[locale]/lol/champions/[id]">) {
  const t = await getTranslations("Lol");
  return (
    <Suspense fallback={<p className="animate-pulse text-muted-foreground">{t("loading")}</p>}>
      <Fiche params={params} searchParams={searchParams} />
    </Suspense>
  );
}
