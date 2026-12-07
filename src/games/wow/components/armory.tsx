/* eslint-disable @next/next/no-img-element -- Blizzard CDN images */
import { getTranslations } from "next-intl/server";
import { Activity, Crosshair, Gauge, Heart, Layers, Sparkles, Sword, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { QUALITY_COLOR, type Armory, type ArmoryItem, type TalentNode, type TalentTree } from "@/games/wow/blizzard";

const LEFT = ["HEAD", "NECK", "SHOULDER", "BACK", "CHEST", "WRIST"];
const RIGHT = ["HANDS", "WAIST", "LEGS", "FEET"];
const BOTTOM = ["MAIN_HAND", "OFF_HAND", "FINGER_1", "FINGER_2", "TRINKET_1", "TRINKET_2"];
const STAT_ICON: Record<string, LucideIcon> = { main: Sword, stamina: Heart, crit: Crosshair, haste: Gauge, mastery: Sparkles, versatility: Layers };

type Tr = Awaited<ReturnType<typeof getTranslations<"Wow">>>;

function CompactSlot({ item }: { item: ArmoryItem }) {
  const color = QUALITY_COLOR[item.quality];
  return (
    <Link href={`/wow/guides/butin/objet/${item.id}`} className="flex h-full items-center gap-2 rounded-lg border border-border bg-background/50 p-1.5 transition hover:border-brand">
      {item.icon ? <img src={item.icon} alt="" width={36} height={36} className="size-9 shrink-0 rounded-md border-2" style={{ borderColor: color }} loading="lazy" /> : <span className="size-9 shrink-0 rounded-md bg-muted" />}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-xs leading-tight font-medium break-words" style={{ color }}>
          {item.name}
        </span>
        <span className="block truncate text-[11px] text-muted-foreground">{[item.level, item.enchant && "✦", item.gems > 0 && "◆"].filter(Boolean).join(" ")}</span>
      </span>
    </Link>
  );
}

function Slot({ item, align, t }: { item: ArmoryItem; align: "left" | "right"; t: Tr }) {
  const color = QUALITY_COLOR[item.quality];
  return (
    <Link href={`/wow/guides/butin/objet/${item.id}`} className={`flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-1.5 transition hover:border-brand ${align === "right" ? "md:flex-row-reverse md:text-right" : ""}`}>
      {item.icon ? <img src={item.icon} alt="" width={44} height={44} className="size-11 shrink-0 rounded-md border-2" style={{ borderColor: color }} loading="lazy" /> : <span className="size-11 shrink-0 rounded-md bg-muted" />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium" style={{ color }}>
          {item.name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{[item.level && t("ilvl", { n: item.level }), item.enchant && t("enchanted"), item.gems > 0 && `${item.gems} ◆`].filter(Boolean).join(" · ")}</span>
      </span>
    </Link>
  );
}

/** The armory block of a character sheet, laid out like the Blizzard armory: equipment on both sides of the render, weapons and jewellery below. */
export async function ArmorySection({ armory, name, subtitle, ilvl }: { armory: Armory; name: string; subtitle?: string; ilvl?: number | null }) {
  const t = await getTranslations("Wow");
  const bySlot = (slots: string[]) => slots.flatMap((s) => armory.items.filter((i) => i.slotType === s));
  const missing = armory.items.length === 0;
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col items-center gap-2 md:hidden">
        {armory.render ? <img src={armory.render} alt={name} className="max-h-72 w-auto object-contain" loading="lazy" /> : armory.avatar ? <img src={armory.avatar} alt={name} width={96} height={96} className="rounded-xl" loading="lazy" /> : null}
        {ilvl ? (
          <p className="score text-3xl font-extrabold">
            {Math.round(ilvl)} <span className="text-sm font-medium text-muted-foreground">{t("itemLevel")}</span>
          </p>
        ) : null}
      </div>
      <ul className="grid grid-cols-2 gap-1.5 md:hidden">
        {bySlot([...LEFT, ...RIGHT, ...BOTTOM]).map((i) => (
          <li key={i.slotType}>
            <CompactSlot item={i} />
          </li>
        ))}
      </ul>
      <div className="hidden gap-3 md:grid md:grid-cols-[1fr_minmax(0,280px)_1fr] md:items-start">
        <ul className="grid gap-2">{bySlot(LEFT).map((i) => <li key={i.slotType}><Slot item={i} align="left" t={t} /></li>)}</ul>
        <div className="flex flex-col items-center gap-2">
          {armory.render ? <img src={armory.render} alt={name} className="max-h-[26rem] w-auto object-contain" loading="lazy" /> : armory.avatar ? <img src={armory.avatar} alt={name} width={128} height={128} className="rounded-xl" loading="lazy" /> : null}
          {ilvl ? (
            <p className="score text-3xl font-extrabold">
              {Math.round(ilvl)} <span className="text-sm font-medium text-muted-foreground">{t("itemLevel")}</span>
            </p>
          ) : null}
          {subtitle && <p className="text-center text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <ul className="grid gap-2">{bySlot(RIGHT).map((i) => <li key={i.slotType}><Slot item={i} align="right" t={t} /></li>)}</ul>
      </div>
      {bySlot(BOTTOM).length > 0 && <ul className="hidden gap-2 md:grid md:grid-cols-2 lg:grid-cols-3">{bySlot(BOTTOM).map((i) => <li key={i.slotType}><Slot item={i} align="left" t={t} /></li>)}</ul>}
      {missing && <p className="text-sm text-muted-foreground">{t("noEquipment")}</p>}
      {armory.sets.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {armory.sets.map((st) => (
            <li key={st.name} className="rounded-lg border border-border bg-background/50 p-3 text-sm">
              <p className="font-semibold" style={{ color: QUALITY_COLOR.EPIC }}>
                {st.name} <span className="font-normal text-muted-foreground">{t("setWorn", { worn: st.worn, total: st.total })}</span>
              </p>
              <ul className="mt-1 space-y-0.5 text-xs">
                {st.effects.map((e) => (
                  <li key={e.text} className={e.active ? "text-success" : "text-muted-foreground"}>
                    ({e.required}) {e.text}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {armory.stats.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {armory.stats.map((s) => {
            const Icon = STAT_ICON[s.label] ?? Activity;
            return (
              <li key={s.label} className="flex items-center gap-2 rounded-lg border border-border bg-background/50 px-3 py-2">
                <Icon className="size-4 shrink-0 text-brand-text" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-xs text-muted-foreground">{t(`stat_${s.label}` as "stat_main")}</span>
                  <span className="score text-sm font-semibold">
                    {s.value.toLocaleString("fr-FR")}
                    {s.pct !== undefined && <span className="ml-1 text-xs text-muted-foreground">{s.pct} %</span>}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function indexOf(values: number[]) {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  return new Map(sorted.map((v, i) => [v, i]));
}

export type Tone = "off" | "on" | "a" | "b";
const TONE: Record<Tone, string> = {
  off: "border-border bg-muted/40 text-transparent",
  on: "border-brand bg-brand/80 text-black shadow-[0_0_8px] shadow-brand/60",
  a: "border-info bg-info/80 text-black shadow-[0_0_8px] shadow-info/60",
  b: "border-danger bg-danger/80 text-black shadow-[0_0_8px] shadow-danger/60",
};

export function Tree({ title, nodes, selected, tone }: { title: string; nodes: TalentNode[]; selected: Set<number>; tone?: (n: TalentNode) => Tone }) {
  if (nodes.length === 0) return null;
  const rows = indexOf(nodes.map((n) => n.row));
  const cols = indexOf(nodes.map((n) => n.col));
  const w = 100 / cols.size;
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h3>
      {/* Square cells: the tree scales to the width, from a phone to a desktop. */}
      <div className="relative mx-auto w-full max-w-[560px]" style={{ aspectRatio: `${cols.size} / ${rows.size}` }}>
        {nodes.map((n) => {
          const on = n.talentIds.some((id) => selected.has(id));
          const tn: Tone = tone ? tone(n) : on ? "on" : "off";
          return (
            <span
              key={n.id}
              title={n.names.join(" / ")}
              className={`absolute flex items-center justify-center border text-[10px] font-bold ${n.choice ? "rotate-45 rounded-md" : "rounded-full"} ${TONE[tn]}`}
              style={{ left: `${cols.get(n.col)! * w + w * 0.1}%`, top: `${(rows.get(n.row)! / rows.size) * 100 + (w * cols.size) / rows.size * 0.1}%`, width: `${w * 0.8}%`, aspectRatio: "1 / 1" }}
            >
              <span className={n.choice ? "-rotate-45" : ""}>{tn !== "off" && n.max > 1 ? n.max : ""}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** A real talent tree: every node of the class and spec trees at its place, the chosen ones lit. */
export async function TalentTreeSection({ tree, selected, spec }: { tree: TalentTree; selected: number[]; spec: string }) {
  const t = await getTranslations("Wow");
  const set = new Set(selected);
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg font-semibold">{t("talentsTitle", { spec })}</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <Tree title={t("classTree")} nodes={tree.classNodes} selected={set} />
        <Tree title={t("specTree")} nodes={tree.specNodes} selected={set} />
      </div>
    </section>
  );
}
