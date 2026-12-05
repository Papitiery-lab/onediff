import { Suspense } from "react";
import { getRunes, type Rune } from "@/games/lol/data/ddragon";
import { PatchNote } from "@/games/lol/components/patch-note";

export const metadata = { title: "Runes de League of Legends" };

function RuneLine({ r, big = false }: { r: Rune; big?: boolean }) {
  return (
    <li className="flex gap-3 py-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.icon} alt="" width={big ? 48 : 32} height={big ? 48 : 32} loading="lazy" className={big ? "size-12 shrink-0" : "size-8 shrink-0"} />
      <div className="min-w-0">
        <p className="font-medium">{r.name}</p>
        {r.text.map((l, i) => (
          <p key={i} className="text-sm leading-relaxed text-muted-foreground">
            {l}
          </p>
        ))}
      </div>
    </li>
  );
}

async function Paths() {
  const paths = await getRunes();
  return (
    <>
      <nav aria-label="Voies" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1">
        {paths.map((p) => (
          <a key={p.id} href={`#${p.key}`} className="flex shrink-0 items-center gap-2 border border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.icon} alt="" width={20} height={20} className="size-5" />
            {p.name}
          </a>
        ))}
      </nav>
      {paths.map((p) => (
        <section key={p.id} id={p.key} className="scroll-mt-20 space-y-3">
          <h2 className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.icon} alt="" width={28} height={28} className="size-7" />
            {p.name}
          </h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Runes clés</h3>
              <ul className="divide-y divide-border">
                {p.keystones.map((r) => (
                  <RuneLine key={r.id} r={r} big />
                ))}
              </ul>
            </div>
            <div className="space-y-4">
              {p.rows.map((row, i) => (
                <div key={i}>
                  <h3 className="text-sm font-medium text-muted-foreground">Ligne {i + 1}</h3>
                  <ul className="divide-y divide-border">
                    {row.map((r) => (
                      <RuneLine key={r.id} r={r} />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}

export default function RunesPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-4xl font-semibold tracking-tight">Runes</h1>
        <Suspense fallback={null}>
          <PatchNote />
        </Suspense>
      </header>
      <Suspense fallback={<p className="text-muted-foreground">Chargement…</p>}>
        <Paths />
      </Suspense>
    </div>
  );
}
