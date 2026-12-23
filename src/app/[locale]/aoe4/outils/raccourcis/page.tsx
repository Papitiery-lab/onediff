import { Suspense } from "react";
import { PageBand } from "@/components/common/page-band";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { pageTitle } from "@/i18n/page-title";
import { civLabel } from "@/games/aoe4/aoe4world/labels";
import { DATA_CIVS } from "@/games/aoe4/data/civs";
import { getVillagerBuildings } from "@/games/aoe4/data/catalog";
import { CivPicker } from "@/games/aoe4/components/civ-picker";
import { HotkeyTrainerLazy } from "@/games/aoe4/components/hotkey-trainer-lazy";
import type { HotkeyLabels } from "@/games/aoe4/components/hotkey-trainer";

export const generateMetadata = pageTitle("hotkeys", { path: "/aoe4/outils/raccourcis" });

const PATH = "/aoe4/outils/raccourcis";
type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const CIVS = Object.keys(DATA_CIVS).sort((a, b) => civLabel(DATA_CIVS[a]).localeCompare(civLabel(DATA_CIVS[b]), "fr"));

/** The hotkey mini-game (Martin, 18/12): pick a civilization, set your keys once, then train. Reached from the Tools page only. */
async function Trainer({ searchParams }: { searchParams: Promise<Search> }) {
  const lang = (await getLocale()) === "en" ? "en" : "fr";
  const t = await getTranslations("Aoe4Hotkeys");
  const sp = await searchParams;
  const civ = one(sp.civ) && one(sp.civ)! in DATA_CIVS ? one(sp.civ)! : "fr";
  const items = await getVillagerBuildings(civ, lang).catch(() => []);
  const keys = ["setup", "train", "setupHelp", "press", "pressHelp", "ok", "clear", "notSet", "needMore", "start", "again", "find", "right", "wrong", "score", "avg", "best", "landmarks", "layout", "reset"] as const;
  const labels = Object.fromEntries(keys.map((k) => [k, t.raw(k) as string])) as HotkeyLabels;
  return (
    <div className="space-y-5">
      <CivPicker
        label={t("civilization")}
        choices={CIVS.map((c) => ({ key: c, slug: DATA_CIVS[c], label: civLabel(DATA_CIVS[c], lang), href: `${PATH}?civ=${c}`, active: c === civ }))}
      />
      {items.length ? (
        <HotkeyTrainerLazy key={civ} civ={civ} items={items} labels={labels} lang={lang} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("noData")}</p>
      )}
    </div>
  );
}

export default function HotkeysPage({ searchParams }: PageProps<"/[locale]/aoe4/outils/raccourcis">) {
  const t = useTranslations("Aoe4Hotkeys");
  return (
    <section className="space-y-5">
      <PageBand tone="aoe4" title={t("title")} />
      <p className="max-w-2xl text-muted-foreground">{t("lead")}</p>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted/30" aria-hidden />}>
        <Trainer searchParams={searchParams as Promise<Search>} />
      </Suspense>
    </section>
  );
}
