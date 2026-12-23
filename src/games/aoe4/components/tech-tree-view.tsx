"use client";

import { Link } from "@/i18n/navigation";
import { useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { TechTree, TreeItem } from "@/games/aoe4/tools/tech-tree";
import { cn } from "@/lib/utils";
import { LocalCombobox, type ComboOption } from "@/components/common/local-combobox";
import { useLocale, useTranslations } from "next-intl";
import { ageName } from "@/games/aoe4/data/ages";
import type { Lang } from "@/i18n/format";

const AGES = ["I", "II", "III", "IV"];
const RES = [
  { key: "food", label: "nourriture", cls: "text-res-food" },
  { key: "wood", label: "bois", cls: "text-res-wood" },
  { key: "gold", label: "or", cls: "text-res-gold" },
  { key: "stone", label: "pierre", cls: "text-res-stone" },
  { key: "oliveoil", label: "huile", cls: "text-foreground" },
] as const;

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function Tile({ item, state, delay, onShow }: { item: TreeItem; state: "normal" | "match" | "dim"; delay: number; onShow: (i: TreeItem) => void }) {
  return (
    <Link
      href={item.href}
      data-id={`${item.kind}:${item.id}`}
      aria-label={item.name}
      className={cn(
        "tree-pop group/tile relative block size-11 shrink-0 border transition-[transform,opacity,filter] duration-150 hover:z-10 hover:scale-110 focus-visible:z-10 focus-visible:scale-110",
        item.kind === "technology" ? "rounded-full border-foreground/15 bg-muted/60" : "border-foreground/20 bg-card",
        item.unique && "border-brand ring-2 ring-brand/60",
        state === "dim" && "opacity-20 grayscale",
        state === "match" && "z-20 scale-110 ring-2 ring-teal",
      )}
      style={{ animationDelay: `${delay}ms` }}
      onMouseEnter={() => onShow(item)}
      onFocus={() => onShow(item)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.icon} alt="" width={44} height={44} loading="lazy" className={cn("size-full object-contain p-0.5", item.kind === "technology" && "rounded-full")} />
    </Link>
  );
}

function Details({ item }: { item: TreeItem | null }) {
  const tx = useTranslations("Aoe4TechTree");
  const lang = useLocale() as Lang;
  if (!item) return <p className="text-sm text-muted-foreground">{tx("hoverAnIconToSee")}</p>;
  const c = item.costs;
  return (
    <div className="flex min-w-0 items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.icon} alt="" width={40} height={40} className={cn("size-10 shrink-0 border border-border object-contain", item.kind === "technology" && "rounded-full")} />
      <div className="min-w-0">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold">{lang === "en" ? item.nameEn : item.name}</span>
          {lang !== "en" && item.nameEn !== item.name && <span className="text-xs text-muted-foreground">{item.nameEn}</span>}
          {item.unique && <span className="text-xs font-medium text-brand-text">{tx("civSpecific")}</span>}
        </p>
        <p className="flex flex-wrap gap-x-3 text-sm tabular-nums">
          {c ? (
            <>
              {RES.filter((r) => (c[r.key] ?? 0) > 0).map((r) => (
                <span key={r.key} className={r.cls}>
                  {c[r.key]} {r.label}
                </span>
              ))}
              {c.time > 0 && <span className="text-muted-foreground">{c.time} s</span>}
            </>
          ) : (
            <span className="text-muted-foreground">{tx("free")}</span>
          )}
          <span className="text-muted-foreground">{ageName(item.age, lang)}</span>
        </p>
      </div>
    </div>
  );
}

export function TechTreeView({ tree }: { tree: TechTree }) {
  const t = useTranslations("Aoe4TechTree");
  const lang = useLocale() as Lang;
  const [query, setQuery] = useState("");
  const [onlyUnique, setOnlyUnique] = useState(false);
  const [shown, setShown] = useState<TreeItem | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const all = useMemo(() => {
    const seen = new Map<string, TreeItem>();
    for (const it of [...tree.buildings.flat(), ...tree.columns.flatMap((c) => [c.building, ...c.byAge.flat()])]) seen.set(`${it.kind}:${it.id}`, it);
    return [...seen.values()];
  }, [tree]);
  const options = useMemo<ComboOption[]>(() => {
    const byName = new Map<string, ComboOption>();
    for (const i of all)
      if (!byName.has(i.name)) byName.set(i.name, { value: `${i.kind}:${i.id}`, label: i.name, aliases: [i.nameEn], icon: i.icon });
    return [...byName.values()].sort((a, b) => a.label.localeCompare(b.label, "fr"));
  }, [all]);

  const q = norm(query.trim());
  const matches = (it: TreeItem) => (!q || norm(it.name).includes(q) || norm(it.nameEn).includes(q)) && (!onlyUnique || it.unique);
  const filtering = q.length > 0 || onlyUnique;
  const stateOf = (it: TreeItem) => (!filtering ? "normal" : matches(it) ? "match" : "dim");
  const count = filtering ? all.filter(matches).length : all.length;

  let n = 0;
  const delay = () => Math.min(400, n++ * 4);

  const columns = [
    { key: "build", head: null as TreeItem | null, title: lang === "en" ? "To build" : "À construire", byAge: tree.buildings, landmark: false },
    ...tree.columns.map((c) => ({ key: c.building.id, head: c.building, title: c.building.name, byAge: c.byAge, landmark: c.landmark })),
  ];

  return (
    <div className="space-y-4">
      <style>{`
        @keyframes tree-pop { from { opacity: 0; transform: translateY(6px) scale(.9) } to { opacity: 1; transform: none } }
        .tree-pop { animation: tree-pop 260ms cubic-bezier(.2,.8,.2,1) both }
        @media (prefers-reduced-motion: reduce) { .tree-pop { animation: none } }
      `}</style>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full min-w-0 sm:w-auto sm:max-w-sm sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <LocalCombobox
            options={options}
            query={query}
            onQuery={setQuery}
            onPick={(o) => {
              setQuery(o.label);
              scroller.current?.querySelector(`[data-id="${o.value}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }}
            placeholder={t("unitTechBuilding")}
            label={t("searchTheTree")}
            inputClassName="h-10 rounded-md border border-border bg-card pr-9 pl-9 text-base sm:text-sm"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label={t("clear")} className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          aria-pressed={onlyUnique}
          onClick={() => setOnlyUnique((v) => !v)}
          className={cn(
            "inline-flex h-10 items-center gap-2 rounded-md border px-3 text-sm transition-colors",
            onlyUnique ? "border-info bg-info/15" : "border-border hover:bg-muted",
          )}
        >
          <span className="size-3 border-2 border-brand ring-2 ring-brand/40" aria-hidden />
          {t("civSpecific")}</button>
        <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {count} {t("item")}{count > 1 ? "s" : ""}
        </span>
      </div>

      <div className="sticky top-[var(--page-bar-top)] z-20 -mx-4 flex min-h-16 items-center border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
        <Details item={shown} />
      </div>

      <div ref={scroller} className="-mx-4 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]">
        <table className="border-separate border-spacing-0">
          <thead>
            <tr>
              <th className="sticky left-0 z-20 w-14 bg-background" />
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("min-w-28 border-b-2 px-2 pb-2 align-bottom font-sans font-normal", c.landmark ? "border-mustard" : "border-border")}>
                  <span className="flex flex-col items-center gap-1">
                    {c.head ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={c.head.icon} alt="" width={40} height={40} className="size-10 object-contain" />
                    ) : (
                      <span className="size-10" />
                    )}
                    <span className="max-w-28 text-center text-xs leading-tight text-muted-foreground">{c.title}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AGES.map((roman, a) => (
              <tr key={roman} className="group/age">
                <th scope="row" className="sticky left-0 z-20 border-b border-border bg-background pr-3 text-left align-top">
                  <span className="block pt-3 text-2xl font-semibold tabular-nums">{roman}</span>
                  <span className="block w-14 text-xs leading-tight font-normal text-muted-foreground">{ageName(a + 1, lang)}</span>
                </th>
                {columns.map((c) => (
                  <td key={c.key} className={cn("border-b border-border px-2 py-3 align-top", a % 2 === 1 && "bg-muted/25")}>
                    <div className={cn("flex flex-wrap justify-center gap-1.5", c.key === "build" ? "w-52 sm:w-64" : "max-w-40")}>
                      {c.byAge[a].map((it) => (
                        <Tile key={`${it.kind}:${it.id}`} item={it} state={stateOf(it)} delay={delay()} onShow={setShown} />
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
