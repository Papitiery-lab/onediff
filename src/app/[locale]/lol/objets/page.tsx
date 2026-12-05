import { Link } from "@/i18n/navigation";
import { Autocomplete } from "@/components/common/autocomplete";
import { Suspense } from "react";
import { getItems, isItemKind, ITEM_KINDS, type ItemKind } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";
import { FilterLinks, withParams } from "@/components/common/filter-links";

export const metadata = { title: "Objets de League of Legends" };

type Search = { type?: string; q?: string };
const PATH = "/lol/objets";
const DEFAULT: ItemKind = "legendaires";

async function List({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const kind: ItemKind = isItemKind(sp.type) ? sp.type : DEFAULT;
  const q = sp.q?.trim() || undefined;
  const needle = q?.toLowerCase();
  const all = await getItems();
  // A search looks in every category.
  const list = all.filter((i) => (needle ? i.name.toLowerCase().includes(needle) : i.kind === kind));
  const type = kind === DEFAULT ? undefined : kind;

  return (
    <>
      <FilterLinks
        label="Catégorie"
        current={needle ? "" : kind}
        items={(Object.keys(ITEM_KINDS) as ItemKind[]).map((k) => ({
          value: k,
          label: ITEM_KINDS[k],
          href: withParams(PATH, {}, { type: k === DEFAULT ? undefined : k }),
        }))}
      />
      <form action={PATH} className="flex flex-wrap items-center gap-2" role="search">
        {type && <input type="hidden" name="type" value={type} />}
        <Autocomplete
          source="objets"
          defaultValue={q}
          label="Chercher un objet"
          placeholder="Chercher un objet"
          className="min-w-0 flex-1 sm:max-w-xs"
          inputClassName="h-10 rounded-md border border-border bg-card px-3 text-base sm:text-sm"
        />
        <button className="h-10 rounded-md border border-border px-4 text-sm hover:bg-muted">Chercher</button>
      </form>
      <p className="text-sm text-muted-foreground">
        {list.length} objet{list.length > 1 ? "s" : ""}
        {needle ? ` pour « ${q} »` : ""}.
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((i) => (
          <li key={i.id}>
            <Link
              href={`${PATH}/${i.id}`}
              className="flex h-full items-start gap-3 rounded-xl border border-border bg-card p-2.5 transition-colors hover:border-brand/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.icon} alt="" width={40} height={40} loading="lazy" className="size-10 shrink-0" />
              <span className="min-w-0">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{i.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-res-gold">{i.price} po</span>
                </span>
                {i.plaintext && <span className="line-clamp-2 block text-xs text-muted-foreground">{i.plaintext}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ItemsPage({ searchParams }: PageProps<"/[locale]/lol/objets">) {
  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">Objets</h1>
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
