import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getCivStats, getLeaderboard } from "@/games/aoe4/aoe4world/client";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { tierList } from "@/games/aoe4/aoe4world/stats";
import { listBuilds } from "@/games/aoe4/aoe4guides/client";
import { civCodeLabel } from "@/games/aoe4/aoe4guides/civs";
import { Card, CardContent } from "@/components/ui/card";
import { SearchForm } from "../search-form";

export const metadata = { title: "Age of Empires IV" };

function Section({ title, href, more, children }: { title: string; href: string; more: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 space-y-2">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link href={href} className="inline-flex items-center gap-1 text-sm text-brand-text hover:underline">
          {more} <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <Card>
        <CardContent className="divide-y divide-border">{children}</CardContent>
      </Card>
    </section>
  );
}

const Loading = () => <p className="py-3 text-sm text-muted-foreground">Chargement…</p>;

async function TopCivs() {
  const { tiers } = tierList((await getCivStats("rm_solo")).data);
  return tiers
    .flatMap((t) => t.civs.map((c) => ({ ...c, tier: t.tier })))
    .slice(0, 5)
    .map((c) => (
      <div key={c.civilization} className="flex justify-between py-2.5 text-sm">
        <span>
          <span className="mr-3 font-semibold text-brand-text">{c.tier}</span>
          {civLabel(c.civilization)}
        </span>
        <span className="tabular-nums text-muted-foreground">{c.win_rate.toFixed(1).replace(".", ",")} %</span>
      </div>
    ));
}

async function TopPlayers() {
  const lb = await getLeaderboard("rm_solo");
  return lb.players.slice(0, 5).map((p) => (
    <Link key={p.profile_id} href={`/aoe4/joueurs/${p.profile_id}`} className="flex justify-between gap-4 py-2.5 text-sm hover:text-brand-text">
      <span className="min-w-0 truncate">
        <span className="mr-3 tabular-nums text-muted-foreground">{p.rank}</span>
        {p.name}
      </span>
      <span className="tabular-nums">{p.rating}</span>
    </Link>
  ));
}

async function TopBuilds() {
  const builds = await listBuilds(undefined, "score");
  return builds.slice(0, 5).map((b) => (
    <Link key={b.id} href={`/aoe4/builds/${b.id}`} className="flex justify-between gap-4 py-2.5 text-sm hover:text-brand-text">
      <span className="min-w-0 truncate">{b.title}</span>
      <span className="shrink-0 text-muted-foreground">{civCodeLabel(b.civ)}</span>
    </Link>
  ));
}

export default function Aoe4Home() {
  return (
    <div className="space-y-10">
      <header className="space-y-4">
        <h1 className="text-4xl font-semibold tracking-tight">Age of Empires IV</h1>
        <div className="max-w-xl">
          <SearchForm />
        </div>
      </header>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <Section title="Meilleures civilisations en 1v1 classé" href="/aoe4/civilisations" more="Tier list complète">
          <Suspense fallback={<Loading />}>
            <TopCivs />
          </Suspense>
        </Section>
        <Section title="Top 5 du classement 1v1" href="/aoe4/classements" more="Classements">
          <Suspense fallback={<Loading />}>
            <TopPlayers />
          </Suspense>
        </Section>
        <Section title="Builds populaires" href="/aoe4/builds" more="Tous les builds">
          <Suspense fallback={<Loading />}>
            <TopBuilds />
          </Suspense>
        </Section>
        <Section title="Encyclopédie" href="/aoe4/encyclopedie" more="Ouvrir">
          {[
            ["unites", "Unités"],
            ["batiments", "Bâtiments"],
            ["technologies", "Technologies"],
          ].map(([k, l]) => (
            <Link key={k} href={`/aoe4/encyclopedie${k === "unites" ? "" : `?type=${k}`}`} className="block py-2.5 text-sm hover:text-brand-text">
              {l}
            </Link>
          ))}
        </Section>
      </div>
    </div>
  );
}
