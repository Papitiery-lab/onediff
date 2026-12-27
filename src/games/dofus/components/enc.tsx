import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { itemName, typeLabel } from "../catalog-lite";
import { CATALOG } from "../catalog";
import { itemIcon, type Item } from "../model";
import { EffectList } from "./stat-icon";

type Lang = "fr" | "en";

/** The three sections of the encyclopedia, as a row of links. */
export async function EncTabs({ active }: { active: "objets" | "panoplies" | "classes" }) {
  const t = await getTranslations("Dofus");
  const tabs = [
    ["objets", "/dofus/encyclopedie", t("encItems")],
    ["panoplies", "/dofus/encyclopedie/panoplies", t("encSets")],
    ["classes", "/dofus/encyclopedie/classes", t("encClasses")],
  ] as const;
  return (
    <nav aria-label={t("encTitle")} className="flex flex-wrap gap-2">
      {tabs.map(([id, href, label]) => (
        <Link key={id} href={href} aria-current={active === id ? "page" : undefined} className={cn("inline-flex h-10 items-center rounded-full border px-4 text-sm", active === id ? "border-brand bg-brand/15 font-bold" : "border-border hover:bg-muted")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** A line of the item list: icon, name, type and level, then its first effects. */
export async function ItemRow({ item }: { item: Item }) {
  const [t, lang] = await Promise.all([getTranslations("Dofus"), getLocale() as Promise<Lang>]);
  const set = item.s ? CATALOG.setById.get(item.s) : undefined;
  return (
    <li>
      <Link href={`/dofus/encyclopedie/objets/${item.i}`} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-brand/60">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={itemIcon(item.ic)} alt="" width={44} height={44} loading="lazy" className="size-11 shrink-0 rounded-md bg-muted object-contain" />
        <span className="min-w-0">
          <span className="block truncate font-medium">{itemName(item, lang)}</span>
          <span className="block text-xs text-muted-foreground">
            {typeLabel(CATALOG.meta, item.t, lang)} · {t("lvl", { n: item.l })}
            {set ? ` · ${itemName(set, lang)}` : ""}
          </span>
          <span className="mt-1 block text-xs text-muted-foreground">
            <EffectList inline meta={CATALOG.meta} effects={item.f.filter((e) => e[1] !== 0 || e[2] !== 0).slice(0, 3)} lang={lang} />
          </span>
        </span>
      </Link>
    </li>
  );
}
