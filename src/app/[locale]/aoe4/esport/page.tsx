import { Suspense } from "react";
import { seoPage } from "@/core/site/seo";
import { Link } from "@/i18n/navigation";
import { ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageSources } from "@/components/common/page-sources";
import { tournamentHref } from "@/esport/components/format";
import { aoe4Tournaments } from "@/esport/liquipedia/client";
import { wikiPage } from "@/esport/liquipedia/player";
import { tierRank, type Tournament } from "@/esport/liquipedia/tournaments";

export const generateMetadata = () => seoPage("esport", "/aoe4/esport");

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const parts = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return { y, m: MONTHS[m - 1], d: day };
};

/** "10–20 déc. 2026", "16 nov. – 14 déc. 2026", "25 sept. 2025 – 31 déc. 2026". */
function frDates(t: Tournament): string {
  if (!t.start || !t.end) return t.dates;
  const a = parts(t.start);
  const b = parts(t.end);
  if (t.start === t.end) return `${a.d} ${a.m} ${a.y}`;
  if (a.y !== b.y) return `${a.d} ${a.m} ${a.y} – ${b.d} ${b.m} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${a.m} – ${b.d} ${b.m} ${b.y}`;
  return `${a.d}–${b.d} ${b.m} ${b.y}`;
}

const TIER_STYLE: Record<string, string> = {
  "S-Tier": "border-mustard bg-mustard/15",
  "A-Tier": "border-brand bg-brand/10",
  "B-Tier": "border-teal bg-teal/15",
};

/** "S-Tier" → S, "Monthly ( C )" → C, "Qualifier" → Q. */
function tierLetter(tier: string): string {
  const m = tier.match(/^([SABCD])-Tier$/) ?? tier.match(/\(\s*([SABCD])\s*\)/);
  return m ? m[1] : tier.slice(0, 1).toUpperCase();
}

function Tier({ tier }: { tier: string }) {
  const letter = tierLetter(tier);
  return (
    <span
      title={tier}
      aria-label={`Niveau ${tier}`}
      className={`inline-flex size-7 shrink-0 rounded-md items-center justify-center border font-pixel text-xs leading-none text-foreground ${TIER_STYLE[`${letter}-Tier`] ?? "border-border"}`}
    >
      {letter}
    </span>
  );
}

function Row({ t, result }: { t: Tournament; result?: boolean }) {
  return (
    <Link href={tournamentHref(wikiPage(t.url) ?? "")} className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
      <Tier tier={t.tier} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{t.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {result && t.winner ? (
            <>
              <span className="text-foreground">{t.winner}</span> bat {t.runnerUp ?? "?"}
            </>
          ) : (
            [t.location, t.participants && `${t.participants} joueurs`].filter(Boolean).join(" · ")
          )}
        </span>
        <span className="block text-xs tabular-nums text-muted-foreground sm:hidden">
          {[frDates(t), t.prize].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className="hidden shrink-0 text-right text-xs tabular-nums text-muted-foreground sm:block">
        <span className="block">{frDates(t)}</span>
        {t.prize && <span className="block text-foreground">{t.prize}</span>}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

function Block({ id, title, list, result, empty, featured }: { id?: string; title: string; list: Tournament[]; result?: boolean; empty: string; featured?: boolean }) {
  return (
    <section id={id} className="min-w-0 scroll-mt-24 space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Card className={featured ? "shadow-stack mr-2.5 mb-2.5" : undefined}>
        <CardContent className="divide-y divide-border">
          {list.length === 0 ? <p className="py-3 text-sm text-muted-foreground">{empty}</p> : list.map((t) => <Row key={t.url} t={t} result={result} />)}
        </CardContent>
      </Card>
    </section>
  );
}

async function Tournaments() {
  const data = await aoe4Tournaments();
  if (!data)
    return (
      <p className="text-sm text-muted-foreground">
        Liquipedia ne répond pas pour l&apos;instant. Réessayez dans quelques minutes, ou consultez{" "}
        <a className="underline underline-offset-2" href="https://liquipedia.net/ageofempires/Age_of_Empires_IV/Tournaments">
          leur page des tournois
        </a>
        .
      </p>
    );
  const major = (t: Tournament) => tierRank(t.tier) < 3;
  const ongoing = [...data.ongoing.filter(major), ...data.ongoing.filter((t) => !major(t))].slice(0, 8);
  const upcoming = data.upcoming.slice(0, 8);
  const results = data.finished.filter(major).slice(0, 10);
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block featured title="En cours" list={ongoing} empty="Aucun tournoi en cours." />
        <Block title="À venir" list={upcoming} empty="Aucun tournoi annoncé." />
      </div>
      <Block id="vainqueurs" title="Derniers vainqueurs" list={results} result empty="Aucun résultat récent." />
      <p className="text-xs text-muted-foreground">
        Mis à jour le{" "}
        {new Date(data.fetchedAt).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Paris" })}.
      </p>
    </>
  );
}

export default function EsportPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-pixel text-3xl">E-sport</h1>
        <Link href="/aoe4/esport/pronostics" className="inline-flex h-9 items-center rounded-lg border border-brand/60 px-3 text-sm font-medium text-brand-text hover:bg-brand/10">
          Pronostics : vote pour le vainqueur et grimpe au classement
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des tournois…</p>}>
        <Tournaments />
      </Suspense>
      <PageSources
        summary={
          <>
            <a className="underline underline-offset-2" href="https://liquipedia.net/ageofempires">
              Liquipedia
            </a>
            ,{" "}
            <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
              CC BY-SA
            </a>
          </>
        }
      >
        Tournois : Liquipedia, page « Age of Empires IV/Tournaments », mise à jour toutes les quelques heures.
      </PageSources>
    </div>
  );
}
