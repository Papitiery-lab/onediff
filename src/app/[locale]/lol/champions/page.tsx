import { Link } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { Suspense } from "react";
import { getChampions, isRole, ROLES, type Role } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";
import { FilterLinks, withParams } from "@/components/common/filter-links";

export const metadata = { title: "Champions de League of Legends" };

type Search = { role?: string; q?: string };
const PATH = "/lol/champions";

async function List({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const role: Role | undefined = isRole(sp.role) ? sp.role : undefined;
  const q = sp.q?.trim() || undefined;
  const needle = q?.toLowerCase();
  const all = await getChampions();
  const list = all.filter(
    (c) => (!role || c.roles.includes(role)) && (!needle || `${c.name} ${c.id} ${c.title}`.toLowerCase().includes(needle)),
  );

  return (
    <>
      <FilterLinks
        label="Rôle"
        current={role ?? "tous"}
        items={[
          { value: "tous", label: "Tous", href: withParams(PATH, { q }, {}) },
          ...(Object.keys(ROLES) as Role[]).map((r) => ({ value: r, label: ROLES[r], href: withParams(PATH, { q }, { role: r }) })),
        ]}
      />
      <form action={PATH} className="flex flex-wrap items-center gap-2" role="search">
        {role && <input type="hidden" name="role" value={role} />}
        <Autocomplete
          source="champions"
          defaultValue={q}
          label="Chercher un champion"
          placeholder="Chercher un champion"
          className="min-w-0 flex-1 sm:max-w-xs"
          inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">Chercher</button>
      </form>
      <p className="text-sm text-muted-foreground">
        {list.length} champion{list.length > 1 ? "s" : ""}
        {role ? ` ${ROLES[role].toLowerCase()}` : ""}.
      </p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
        {list.map((c) => (
          <li key={c.id}>
            <Link
              href={`${PATH}/${c.id}`}
              className="group flex flex-col items-center gap-1.5 border border-transparent p-2 text-center transition-colors hover:border-brand/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.icon} alt="" width={64} height={64} loading="lazy" className="size-16" />
              <span className="w-full truncate text-sm font-medium">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ChampionsPage({ searchParams }: PageProps<"/[locale]/lol/champions">) {
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">Champions</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <List searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
