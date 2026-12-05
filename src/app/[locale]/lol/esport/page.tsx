import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { PageSources } from "@/components/common/page-sources";
import { lolTournaments } from "@/games/lol/esport/client";
import type { Tournament } from "@/esport/liquipedia/tournaments";

export const metadata = { title: "E-sport League of Legends" };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const parts = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return { y, m: MONTHS[m - 1], d: day };
};

/** "15 oct. – 14 nov. 2026". */
function frDates(t: Tournament): string {
  if (!t.start || !t.end) return t.dates;
  const a = parts(t.start);
  const b = parts(t.end);
  if (t.start === t.end) return `${a.d} ${a.m} ${a.y}`;
  if (a.y !== b.y) return `${a.d} ${a.m} ${a.y} – ${b.d} ${b.m} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${a.m} – ${b.d} ${b.m} ${b.y}`;
  return `${a.d}–${b.d} ${b.m} ${b.y}`;
}

function Row({ t, result }: { t: Tournament; result?: boolean }) {
  return (
    <li>
      <a href={t.url} className="group flex items-center gap-3 py-2.5 text-sm hover:text-brand-text">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{t.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {result && t.winner ? (
              <>
                <span className="text-foreground">{t.winner}</span> bat {t.runnerUp ?? "?"}
              </>
            ) : (
              [t.location, t.participants && `${t.participants} équipes`].filter(Boolean).join(" · ")
            )}
          </span>
        </span>
        <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
          <span className="block">{frDates(t)}</span>
          {t.prize && <span className="block text-foreground">{t.prize}</span>}
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </a>
    </li>
  );
}

function Block({ title, list, result, empty }: { title: string; list: Tournament[]; result?: boolean; empty: string }) {
  return (
    <section className="min-w-0 space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="rounded-xl border border-border bg-card px-4">
        {list.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="divide-y divide-border">
            {list.map((t) => (
              <Row key={t.url} t={t} result={result} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

async function Tournaments() {
  const data = await lolTournaments();
  if (!data) {
    return (
      <p className="text-sm text-muted-foreground">
        Liquipedia ne répond pas.{" "}
        <a className="underline underline-offset-2" href="https://liquipedia.net/leagueoflegends/S-Tier_Tournaments">
          Voir sur Liquipedia
        </a>
      </p>
    );
  }
  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        <Block title="En cours" list={data.ongoing.slice(0, 8)} empty="Aucun tournoi en cours." />
        <Block title="À venir" list={data.upcoming.slice(0, 8)} empty="Aucun tournoi annoncé." />
      </div>
      <Block title="Derniers vainqueurs" list={data.finished.slice(0, 12)} result empty="Aucun résultat récent." />
    </>
  );
}

export default function LolEsportPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-4xl font-semibold tracking-tight">E-sport</h1>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement des tournois…</p>}>
        <Tournaments />
      </Suspense>
      <PageSources
        summary={
          <>
            <a className="underline underline-offset-2" href="https://liquipedia.net/leagueoflegends">
              Liquipedia
            </a>
            ,{" "}
            <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/">
              CC BY-SA
            </a>
          </>
        }
      >
        Tournois : Liquipedia, page « S-Tier Tournaments », mise à jour toutes les quelques heures.
      </PageSources>
    </div>
  );
}
