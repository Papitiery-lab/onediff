import { EmptyState } from "@/components/common/empty-state";
import { Link } from "@/i18n/navigation";
import { Suspense } from "react";
import { getChampions } from "@/games/lol/data/ddragon";
import { getTierList } from "@/games/lol/tierlist/data";
import { isRole, type Role, type Tier } from "@/games/lol/tierlist/stats";
import { FilterLinks, withParams } from "@/components/common/filter-links";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tier list League of Legends" };

const PATH = "/lol/tier-list";
const ROLE_LABELS: Record<Role, string> = { TOP: "Haut", JUNGLE: "Jungle", MIDDLE: "Milieu", BOTTOM: "Bas", UTILITY: "Support" };
const TIER_CLS: Record<Tier, string> = {
  "S+": "bg-brand text-background",
  S: "bg-mustard text-background",
  A: "bg-teal text-background",
  B: "border border-border text-foreground",
  C: "border border-border text-muted-foreground",
  D: "border border-danger/60 text-danger",
};
const pct = (x: number) => `${(x * 100).toFixed(1).replace(".", ",")} %`;
const num = (x: number) => x.toLocaleString("fr-FR");

type Search = { role?: string; patch?: string };

async function Table({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const role: Role = isRole(sp.role) ? sp.role : "TOP";
  const [data, champions] = await Promise.all([getTierList(sp.patch), getChampions()]);
  if (!data) return <EmptyState>La tier list s’affiche dès les premières parties analysées.</EmptyState>;
  const byKey = new Map(champions.map((c) => [Number(c.key), c]));
  const rows = data.rows.filter((r) => r.role === role);
  const patch = data.patch === data.patches[0] ? undefined : data.patch;

  return (
    <>
      <FilterLinks
        label="Rôle"
        current={role}
        items={(Object.keys(ROLE_LABELS) as Role[]).map((r) => ({
          value: r,
          label: ROLE_LABELS[r],
          href: withParams(PATH, { patch }, { role: r === "TOP" ? undefined : r }),
        }))}
      />
      <p className="text-sm text-muted-foreground">
        Patch {data.patch} · {num(data.matches)} parties classées Émeraude+
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="py-2 pr-2 font-normal">#</th>
              <th className="py-2 pr-2 font-normal">Champion</th>
              <th className="py-2 pr-2 font-normal">Tier</th>
              <th className="py-2 pr-2 text-right font-normal">Victoires</th>
              <th className="py-2 pr-2 text-right font-normal">Choix</th>
              <th className="py-2 pr-2 text-right font-normal">Bans</th>
              <th className="py-2 text-right font-normal">Parties</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular-nums">
            {rows.map((r, i) => {
              const c = byKey.get(r.championId);
              return (
                <tr key={r.championId} className="border-b border-border/60">
                  <td className="py-2 pr-2 text-muted-foreground">{i + 1}</td>
                  <td className="py-2 pr-2 font-sans">
                    {c ? (
                      <Link href={`/lol/champions/${c.id}`} className="flex items-center gap-2 font-medium hover:underline">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.icon} alt="" width={32} height={32} loading="lazy" className="size-8 rounded-md" />
                        {c.name}
                      </Link>
                    ) : (
                      r.championId
                    )}
                  </td>
                  <td className="py-2 pr-2">
                    <span className={cn("inline-block min-w-8 rounded-md px-1.5 py-0.5 text-center text-xs font-semibold", TIER_CLS[r.tier])}>
                      {r.tier}
                    </span>
                  </td>
                  <td className={cn("py-2 pr-2 text-right", r.winRate >= 0.5 ? "text-success" : "text-danger")}>{pct(r.winRate)}</td>
                  <td className="py-2 pr-2 text-right">{pct(r.pickRate)}</td>
                  <td className="py-2 pr-2 text-right">{pct(r.banRate)}</td>
                  <td className="py-2 text-right text-muted-foreground">{num(r.games)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function TierListPage({ searchParams }: PageProps<"/[locale]/lol/tier-list">) {
  return (
    <section className="space-y-5">
      <h1 className="text-4xl font-semibold tracking-tight">Tier list</h1>
      <Suspense fallback={<p className="animate-pulse text-muted-foreground">Chargement…</p>}>
        <Table searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
