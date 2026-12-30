"use client";

/* The spells and the items of a build, changed over the fight. */
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { toast } from "@/components/common/toaster";
import { itemName, className as classLabel, type Catalog } from "../catalog-lite";
import passives from "../data/passives.json";
import { place, remove } from "../forge";
import { buildName } from "../gallery";
import { noFilters } from "../item-search";
import { itemIcon, newBuild, SLOT_IDS, type Build, type SlotId } from "../model";
import { backTo, changed, MAX_BUILDS } from "../poutch/keep";
import type { AnyBuild } from "../poutch/setup";
import { PassiveList } from "./passive-list";
import { ICON_BUTTON } from "./full-screen";
import { ItemPicker } from "./item-picker";
import { newId } from "./my-data";
import { SegmentedButtons } from "./ui";

/** The spells and their damage weigh: they come when the player asks for them. */
export const SpellPicker = dynamic(() => import("./spell-picker").then((m) => m.SpellPicker), { ssr: false, loading: () => <div className="h-96 animate-pulse rounded-xl bg-muted" /> });

/** Changes what a build wears or casts. It is written where the build lives, and said, with a way back. `choose` puts a build on. */
export function useBuildEditor({ cat, saved, updateSaved, onTrial }: {
  cat: Catalog | null; saved: readonly AnyBuild[]; updateSaved: (f: (cur: Build[]) => Build[]) => void; /** The build being tried, not saved. */ onTrial: (b: Build | null) => void;
}) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  return (build: AnyBuild | null, cls: string, patch: Partial<Build>, what: "spells" | "items", choose: (id: string) => void) => {
    const info = cat?.classBySlug.get(cls);
    const before = build as Build | null;
    const { build: next, how } = changed(build, cls, patch, { saved, id: newId(), now: new Date().toISOString(), name: build ? buildName(build, lang) : info ? classLabel(info, lang) : "" });
    if (how === "trial") {
      onTrial(next);
      choose(next.id);
    } else {
      updateSaved((cur) => (how === "copy" ? [next, ...cur].slice(0, MAX_BUILDS) : cur.map((b) => (b.id === next.id ? next : b))));
      choose(next.id);
    }
    toast(t(how === "trial" ? "gearTried" : how === "copy" ? "gearCopied" : what === "spells" ? "gearSpellsSaved" : "gearItemsSaved"), {
      label: t("undo"),
      run: () => {
        if (how === "saved") updateSaved((cur) => cur.map((b) => (b.id === next.id && before ? { ...before, at: new Date().toISOString() } : b)));
        if (how === "copy") updateSaved((cur) => cur.filter((b) => b.id !== next.id));
        if (how === "trial") onTrial(before?.id === next.id ? before : null);
        choose(before?.id ?? "");
      },
    }, "gear");
  };
}

export type BuildEditor = ReturnType<typeof useBuildEditor>;

/** The items worn, a line each: touching one opens the same search as in La Forge. */
export function WornItems({ build, cat, onChange, onPicking }: { build: Build | null; cat: Catalog; onChange: (b: Build) => void; /** The search takes the Escape key for itself. */ onPicking: (on: boolean) => void }) {
  const t = useTranslations("Dofus");
  const lang = useLocale() as "fr" | "en";
  const [picking, setPicking] = useState<SlotId | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const b = build ?? newBuild("");
  const [filters, setFilters] = useState(() => noFilters(b.level));
  const beast: SlotId = b.slots.mount != null ? "mount" : "pet";
  const nameOf = (s: SlotId) => (s === "pet" || s === "mount" ? t("petOrMount") : t(`slots.${s}` as "slots.amulet"));
  const draft = { build: b, kept: [] as SlotId[], banned: [] as number[] };
  const open = (s: SlotId | null) => {
    if (s) from.current = document.activeElement as HTMLElement | null;
    setPicking(s);
    onPicking(s !== null);
    if (!s) from.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <ul className="space-y-1">
        {SLOT_IDS.filter((s) => (s !== "pet" && s !== "mount") || s === beast).map((s) => {
          const it = b.slots[s] == null ? undefined : cat.itemById.get(b.slots[s] as number);
          return (
            <li key={s} className="flex items-center gap-1">
              <button type="button" onClick={() => open(s)} className="flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-lg border border-transparent px-1.5 py-1 text-left hover:border-white/30">
                {it ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={itemIcon(it.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 rounded-lg bg-white/10 object-contain" />
                ) : <span className="grid size-11 shrink-0 place-items-center rounded-lg border border-dashed border-white/30"><Plus className="size-4" aria-hidden /></span>}
                <span className="min-w-0 flex-1 leading-tight">
                  <span className={cn("block text-sm", it ? "font-semibold" : "text-muted-foreground")}>{it ? itemName(it, lang) : nameOf(s)}</span>
                  <span className="block text-xs text-muted-foreground">{it ? <>{nameOf(s)}, {t("lvl", { n: it.l })}</> : t("gearEmpty")}</span>
                </span>
              </button>
              {it && <button type="button" onClick={() => onChange(remove(draft, s).build)} aria-label={`${t("delete")} : ${itemName(it, lang)}`} title={t("delete")} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-white/10 hover:text-foreground"><Trash2 className="size-4" aria-hidden /></button>}
            </li>
          );
        })}
      </ul>
      {SLOT_IDS.some((s) => String(b.slots[s]) in passives) && (
        <details className="group border-t border-white/15 pt-1">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">{t("wornInFight")}<ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden /></summary>
          <PassiveList build={b} cat={cat} narrow />
        </details>
      )}
      {picking && createPortal(
        <div className="dark text-foreground lg:fixed lg:inset-0 lg:z-[100] lg:grid lg:place-items-center lg:bg-black/60 lg:p-6" onClick={(e) => e.target === e.currentTarget && open(null)}>
          <div className="lg:w-full lg:max-w-3xl">
            <ItemPicker night cat={cat} slot={picking} title={nameOf(picking)} level={b.level} lang={lang} filters={filters} onFilters={setFilters} onClose={() => open(null)}
              onPick={(id) => { const it = cat.itemById.get(id); const next = it && place(draft, it, picking); open(null); if (next) onChange(next.build); }}>
              {(picking === "pet" || picking === "mount") && <SegmentedButtons label={t("petOrMount")} value={picking} onChange={(v) => setPicking(v)} items={[{ id: "pet" as const, label: t("slotPet") }, { id: "mount" as const, label: t("slotMount") }]} />}
            </ItemPicker>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** The cross of a fight: back to the build it was opened from, else to the home of the game. */
export function LeaveFight() {
  const t = useTranslations("Dofus");
  // Only drawn in the browser: a fight takes the page once it is open.
  const [to] = useState(() => (typeof window === "undefined" ? "/dofus" : backTo(window.location.search)));
  const text = t(to === "/dofus" ? "poutchLeave" : "poutchLeaveBuild");
  return <Link href={to} aria-label={text} title={text} className={cn(ICON_BUTTON, "lg:flex lg:w-auto lg:items-center lg:gap-2 lg:px-4")}><X className="size-5" aria-hidden /><span className="text-sm font-bold max-lg:hidden">{text}</span></Link>;
}
