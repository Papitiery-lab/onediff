/* eslint-disable @next/next/no-img-element -- Blizzard CDN images */
import { getTranslations } from "next-intl/server";
import { Activity, Crosshair, Gauge, Heart, Layers, Shirt, Sparkles, Sword, type LucideIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TalentGrid, type Tone, type Usage } from "@/games/wow/components/talent-grid";
import { QUALITY_COLOR, type Armory, type ArmoryItem, type TalentNode, type TalentTree } from "@/games/wow/blizzard";

const LEFT = ["HEAD", "NECK", "SHOULDER", "BACK", "CHEST", "WRIST"];
// Six slots on each side of the render (rings on the right), weapons then trinkets below: the same count left and right whatever is worn.
const RIGHT = ["HANDS", "WAIST", "LEGS", "FEET", "FINGER_1", "FINGER_2"];
const BOTTOM = ["MAIN_HAND", "OFF_HAND", "RANGED", "TRINKET_1", "TRINKET_2"];
const STAT_ICON: Record<string, LucideIcon> = { main: Sword, stamina: Heart, crit: Crosshair, haste: Gauge, mastery: Sparkles, versatility: Layers };

type Tr = Awaited<ReturnType<typeof getTranslations<"Wow">>>;

/** Item name and icon, linked to the loot guide on Retail; on Forever the item pages do not exist, so it is a plain tile. */
function Tile({ item, forever, className, children }: { item: ArmoryItem; forever?: boolean; className: string; children: React.ReactNode }) {
  return forever ? <div className={className}>{children}</div> : <Link href={`/wow/guides/butin/objet/${item.id}`} className={className}>{children}</Link>;
}

/** An item without a known icon keeps a visible glyph (never a blank square). */
const NoIcon = ({ size, color }: { size: string; color: string }) => (
  <span className={`${size} flex shrink-0 items-center justify-center rounded-md border-2 bg-muted`} style={{ borderColor: color }}>
    <Shirt className="size-1/2 text-muted-foreground" aria-hidden />
  </span>
);

function CompactSlot({ item, forever }: { item: ArmoryItem; forever?: boolean }) {
  const color = QUALITY_COLOR[item.quality];
  return (
    <Tile item={item} forever={forever} className="flex h-full items-center gap-2 rounded-lg border border-border bg-background/50 p-1.5 transition hover:border-brand">
      {item.icon ? <img src={item.icon} alt="" width={36} height={36} className="size-9 shrink-0 rounded-md border-2" style={{ borderColor: color }} loading="lazy" /> : <NoIcon size="size-9" color={color} />}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-xs leading-tight font-medium break-words" style={{ color }}>
          {item.name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{[item.level && `ilvl ${item.level}`, item.enchant && "✦", item.gems > 0 && "◆"].filter(Boolean).join(" ")}</span>
      </span>
    </Tile>
  );
}

function Slot({ item, align, t, forever }: { item: ArmoryItem; align: "left" | "right"; t: Tr; forever?: boolean }) {
  const color = QUALITY_COLOR[item.quality];
  return (
    <Tile item={item} forever={forever} className={`flex items-center gap-2.5 rounded-lg border border-border bg-background/50 p-1.5 transition hover:border-brand ${align === "right" ? "md:flex-row-reverse md:text-right" : ""}`}>
      {item.icon ? <img src={item.icon} alt="" width={44} height={44} className="size-11 shrink-0 rounded-md border-2" style={{ borderColor: color }} loading="lazy" /> : <NoIcon size="size-11" color={color} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium" style={{ color }}>
          {item.name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{[item.level && t("ilvl", { n: item.level }), item.enchant && t("enchanted"), item.gems > 0 && `${item.gems} ◆`].filter(Boolean).join(" · ")}</span>
      </span>
    </Tile>
  );
}

/** The armory block of a character sheet, laid out like the Blizzard armory: equipment on both sides of the render, weapons and jewellery below. */
export async function ArmorySection({ armory, name, subtitle, ilvl, forever }: { armory: Armory; name: string; subtitle?: string; ilvl?: number | null; forever?: boolean }) {
  const t = await getTranslations("Wow");
  const bySlot = (slots: string[]) => slots.flatMap((s) => armory.items.filter((i) => i.slotType === s));
  const missing = armory.items.length === 0;
  // A side column keeps its six places: an empty slot (nothing worn, or an item Blizzard does not list) shows as a dashed tile.
  const side = (slots: string[], align: "left" | "right") =>
    slots.map((s) => {
      const i = armory.items.find((x) => x.slotType === s);
      return <li key={s}>{i ? <Slot item={i} align={align} t={t} forever={forever} /> : <div className="flex min-h-[58px] items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">{t("slotEmpty")}</div>}</li>;
    });
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col items-center gap-2 md:hidden">
        {armory.render ? <img src={armory.render} alt={name} className="h-72 w-auto max-w-full object-contain drop-shadow-[0_10px_30px_rgb(0_0_0/0.45)]" loading="lazy" /> : armory.avatar ? <img src={armory.avatar} alt={name} width={96} height={96} className="rounded-xl" loading="lazy" /> : null}
        {ilvl ? (
          <p className="score text-3xl font-extrabold">
            {Math.round(ilvl)} <span className="text-sm font-medium text-muted-foreground">{t("itemLevel")}</span>
          </p>
        ) : null}
      </div>
      <ul className="grid grid-cols-2 gap-1.5 md:hidden">
        {bySlot([...LEFT, ...RIGHT, ...BOTTOM]).map((i) => (
          <li key={i.slotType}>
            <CompactSlot item={i} forever={forever} />
          </li>
        ))}
      </ul>
      <div className="hidden gap-3 md:grid md:grid-cols-[1fr_minmax(0,280px)_1fr] md:items-start">
        <ul className="grid gap-2">{side(LEFT, "left")}</ul>
        <div className="flex flex-col items-center gap-2">
          {armory.render ? <img src={armory.render} alt={name} className="h-[24rem] w-auto max-w-full object-contain drop-shadow-[0_10px_30px_rgb(0_0_0/0.45)]" loading="lazy" /> : armory.avatar ? <img src={armory.avatar} alt={name} width={128} height={128} className="rounded-xl" loading="lazy" /> : null}
          {ilvl ? (
            <p className="score text-3xl font-extrabold">
              {Math.round(ilvl)} <span className="text-sm font-medium text-muted-foreground">{t("itemLevel")}</span>
            </p>
          ) : null}
          {subtitle && <p className="text-center text-sm text-muted-foreground">{subtitle}</p>}
          {armory.stats.length > 0 && (
            <ul className="mt-1 grid w-full grid-cols-2 gap-1.5">
              {armory.stats.map((x) => (
                <li key={x.label} className="rounded-lg border border-border bg-background/50 px-2.5 py-1.5 text-center">
                  <span className="block truncate text-[11px] text-muted-foreground">{t(`stat_${x.label}` as "stat_main")}</span>
                  <span className="score text-sm font-semibold">{x.value.toLocaleString("fr-FR")}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ul className="grid gap-2">{side(RIGHT, "right")}</ul>
      </div>
      {bySlot(BOTTOM).length > 0 && (
        // Weapons (one, two, shield, off-hand, ranged) then the two trinkets, centred in rows of three.
        <ul className="hidden flex-wrap justify-center gap-2 md:flex">
          {bySlot(BOTTOM).map((i) => (
            <li key={i.slotType} className="md:w-[calc(50%-0.25rem)] lg:w-[calc(33.333%-0.34rem)]">
              <Slot item={i} align="left" t={t} forever={forever} />
            </li>
          ))}
        </ul>
      )}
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
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:hidden">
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

export type { Tone };

/** One tree of a spec: node tones computed here (chosen talents lit), drawn by the client grid (icons, links, tap for details). */
export function Tree({ title, nodes, selected, tone, hint, usage, descUrl }: { title: string; nodes: TalentNode[]; selected: Set<number>; tone?: (n: TalentNode) => Tone; hint?: string; usage?: Usage; descUrl?: string }) {
  if (nodes.length === 0) return null;
  const tones = Object.fromEntries(nodes.map((n) => [n.id, tone ? tone(n) : n.talentIds.some((id) => selected.has(id)) ? "on" : "off"])) as Record<number, Tone>;
  return <TalentGrid title={title} nodes={nodes} tones={tones} hint={hint} usage={usage} descUrl={descUrl} />;
}

/** The same nodes without the talent texts (read on the first tap instead, see /api/wow/talents). */
const light = (ns: TalentNode[]): TalentNode[] => ns.map((n) => ({ ...n, talents: n.talents.map((x) => ({ ...x, desc: "" })) }));

/** A real talent tree: every node of the class and spec trees at its place, the chosen ones lit. */
export async function TalentTreeSection({ tree, selected, spec, descUrl }: { tree: TalentTree; selected: number[]; spec: string; descUrl?: string }) {
  const t = await getTranslations("Wow");
  const set = new Set(selected);
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h2 className="text-lg font-semibold">{t("talentsTitle", { spec })}</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <Tree title={t("classTree")} nodes={descUrl ? light(tree.classNodes) : tree.classNodes} selected={set} descUrl={descUrl} />
        <Tree title={t("specTree")} nodes={descUrl ? light(tree.specNodes) : tree.specNodes} selected={set} descUrl={descUrl} />
      </div>
    </section>
  );
}
