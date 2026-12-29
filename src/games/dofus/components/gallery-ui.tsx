"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Flag, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ShowMore } from "@/components/common/show-more";
import { toast } from "@/components/common/toaster";
import { className as classLabel, itemName } from "../catalog-lite";
import { buildName, type GalleryBuild } from "../gallery";
import { computeBuild, encodeBuild, itemIcon, SLOT_IDS, type Build } from "../model";
import { SegmentedButtons } from "./ui";
import { newId, useBuilds } from "./my-data";
import { useCatalog } from "./use-catalog";
import { hasTags, modeOf, type ModeTag } from "../modes";
import { ModeBadges, ModeFilter } from "./mode-ui";
import { BuildStats } from "./stat-icon";

type Lang = "fr" | "en";
type Who = "all" | "official" | "players";
const FIELD = "h-11 rounded-lg border border-border bg-background px-3 text-sm";

const asBuild = (g: GalleryBuild, copySuffix: string): Build => ({ id: newId(), at: new Date().toISOString(), name: `${g.name} (${copySuffix})`, cls: g.cls, level: g.level, roll: g.roll, slots: g.slots, points: g.points, exo: g.exo, rune: g.rune, draco: g.draco, hand: g.hand, forged: g.forged, mode: g.mode, spells: g.spells, scrolls: g.scrolls, note: "", source: "copy" });

/** The public builds: 1DIFF's own first, then the players'. Anyone can reuse one (a copy they can edit). */
export function GalleryUi() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const [, updateBuilds] = useBuilds();
  const [list, setList] = useState<GalleryBuild[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [who, setWho] = useState<Who>("all");
  const [level, setLevel] = useState(0);
  const [cls, setCls] = useState("");
  const [q, setQ] = useState("");
  const [tags, setTags] = useState<ModeTag[]>([]);

  const load = () =>
    fetch("/api/dofus/galerie", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { builds: GalleryBuild[] }) => setList(d.builds))
      .catch(() => setFailed(true));
  useEffect(() => {
    void load();
  }, []);

  const levels = useMemo(() => [...new Set((list ?? []).map((b) => b.level))].sort((a, b) => b - a), [list]);
  const classes = useMemo(() => (cat ? [...new Set((list ?? []).map((b) => b.cls).filter(Boolean))].flatMap((s) => (cat.classBySlug.get(s) ? [cat.classBySlug.get(s)!] : [])) : []), [list, cat]);
  const stats = useMemo(() => new Map(cat ? (list ?? []).map((b) => [b.id, computeBuild({ note: "", ...b, source: undefined }, cat.itemById, cat.setById, cat.classBySlug.get(b.cls)).stats]) : []), [list, cat]);
  const shown = useMemo(() => (list ?? []).filter((b) => hasTags(modeOf(b.mode, stats.get(b.id) ?? {}), tags) && (who === "all" || (who === "official") === b.official) && (!level || b.level === level) && (!cls || b.cls === cls) && (!q.trim() || b.name.toLowerCase().includes(q.trim().toLowerCase()))), [list, who, level, cls, q, tags, stats]);

  const report = async (b: GalleryBuild) => {
    await fetch("/api/dofus/galerie/signaler", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: b.id }) });
    toast(t("galleryReported"));
  };
  const withdraw = async (b: GalleryBuild) => {
    await fetch(`/api/dofus/galerie?id=${encodeURIComponent(b.id)}`, { method: "DELETE" });
    setList((cur) => (cur ?? []).filter((x) => x.id !== b.id));
    toast(t("galleryWithdrawn"));
  };

  if (failed) return <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("galleryError")}</p>;
  if (!list || !cat) return <p className="animate-pulse text-muted-foreground">{t("loading")}</p>;

  return (
    <div className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("gallerySearch")} aria-label={t("gallerySearch")} className={FIELD} />
        <select value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label={t("level")} className={FIELD}>
          <option value={0}>{t("galleryAllLevels")}</option>
          {levels.map((l) => (
            <option key={l} value={l}>
              {t("lvl", { n: l })}
            </option>
          ))}
        </select>
        {classes.length > 0 && (
          <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label={t("class")} className={FIELD}>
            <option value="">{t("anyClass")}</option>
            {classes.map((c) => (
              <option key={c.s} value={c.s}>
                {classLabel(c, lang)}
              </option>
            ))}
          </select>
        )}
        <SegmentedButtons label={t("galleryWho")} value={who} onChange={setWho} items={(["all", "official", "players"] as const).map((k) => ({ id: k, label: t(`galleryWho_${k}` as "galleryWho_all") }))} />
      </div>
      <ModeFilter value={tags} onChange={setTags} />

      {shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("galleryEmpty")}</p>
      ) : (
        <ShowMore
          // Another filter starts again from the first builds.
          key={[who, level, cls, q, tags.join()].join("|")}
          initial={9}
          step={12}
          kind="items"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          items={shown.map((b) => {
            const cls = cat.classBySlug.get(b.cls);
            const placed = SLOT_IDS.map((s) => (b.slots[s] != null ? cat.itemById.get(b.slots[s] as number) : undefined)).filter((x) => !!x);
            return (
              <article key={b.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-3">
                  {cls && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cls.img} alt="" width={40} height={40} loading="lazy" className="size-10 rounded-md bg-muted object-contain" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{buildName(b, lang)}</p>
                    <p className="text-xs text-muted-foreground">
                      {cls ? `${classLabel(cls, lang)} · ` : ""}
                      {t("lvl", { n: b.level })} · {b.official ? <b className="text-brand">1DIFF</b> : t("galleryBy", { name: b.author })}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5" aria-label={t("itemsCount", { n: placed.length })}>
                  {placed.map((it) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={it!.i} src={itemIcon(it!.ic)} alt={itemName(it!, lang)} title={itemName(it!, lang)} width={32} height={32} loading="lazy" className="size-8 rounded bg-muted object-contain" />
                  ))}
                </div>
                <ModeBadges mode={b.mode} stats={stats.get(b.id) ?? {}} />
                <BuildStats stats={stats.get(b.id) ?? {}} names={(k) => t(`stat.${k}` as "stat.ap")} />
                {b.source && (
                  <p className="text-xs text-muted-foreground">
                    {t("gallerySeen")}{" "}
                    <a href={b.source.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">
                      {b.source.creator}
                    </a>
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/dofus/la-forge?partage=${encodeBuild({ ...asBuild(b, ""), name: b.name })}`} className="btn-press inline-flex h-9 items-center bg-brand px-3 text-sm font-bold text-on-brand">
                    {t("galleryOpen")}
                  </Link>
                  <button type="button" onClick={() => { updateBuilds((cur) => [asBuild(b, t("copySuffix")), ...cur].slice(0, 60)); toast(t("saved")); }} className="h-9 rounded-lg border border-border px-3 text-sm hover:bg-muted">
                    {t("save")}
                  </button>
                  {b.mine ? (
                    <button type="button" aria-label={t("galleryWithdraw")} title={t("galleryWithdraw")} onClick={() => void withdraw(b)} className="ml-auto grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  ) : !b.official ? (
                    <button type="button" aria-label={t("galleryReport")} title={t("galleryReport")} onClick={() => void report(b)} className="ml-auto grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted">
                      <Flag className="size-4" aria-hidden />
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        />
      )}
    </div>
  );
}
