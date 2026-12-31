"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Ellipsis, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DOFUS_GALLERY } from "@/core/site/features";
import { toast } from "@/components/common/toaster";
import { CopyButton } from "@/components/common/copy-button";
import { className as classLabel } from "../catalog-lite";
import { computeBuild, decodeBuild, type Build } from "../model";
import { cleanText, type GalleryBuild } from "../gallery";
import { readShared } from "../link-code";
import { newId, useBuilds } from "./my-data";
import { shareLink } from "./share-link";
import { useCatalog } from "./use-catalog";
import { hasTags, modeOf, type ModeTag } from "../modes";
import { ModeBadges, ModeFilter } from "./mode-ui";
import { BuildStats } from "./stat-icon";

type Lang = "fr" | "en";

/** "Mes builds": the saved builds, an import by share link, and copy/delete. */
export function MyBuilds() {
  const t = useTranslations("Dofus");
  const lang = useLocale() as Lang;
  const cat = useCatalog();
  const [list, update, ready] = useBuilds();
  const [link, setLink] = useState("");
  /** The build whose other actions are open, on a phone. */
  const [more, setMore] = useState<string | null>(null);
  /** The player's own builds in the gallery. */
  const [online, setOnline] = useState<{ id: string; name: string; cls: string }[]>([]);
  useEffect(() => {
    let live = true;
    void fetch("/api/dofus/galerie", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d: { builds: GalleryBuild[] } | null) => { if (live && d) setOnline(d.builds.filter((x) => x.mine)); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const [tags, setTags] = useState<ModeTag[]>([]);
  // The figures of the gear alone, as in the gallery: what a passive adds in a fight shows in La Forge.
  const cards = useMemo(() => (cat ? list.map((b) => ({ b, c: computeBuild({ ...b, passives: undefined }, cat.itemById, cat.setById, cat.classBySlug.get(b.cls)) })) : []), [cat, list]);
  const shown = cards.filter(({ b, c }) => hasTags(modeOf(b.mode, c.stats), tags));

  const importLink = async () => {
    const shared = readShared(link);
    let data = "data" in shared ? shared.data : "";
    if ("code" in shared) {
      const r = await fetch(`/api/dofus/liens?code=${shared.code}`, { cache: "no-store" }).catch(() => null);
      if (r?.ok) data = ((await r.json().catch(() => null)) as { build?: string } | null)?.build ?? "";
      else return toast(t(r?.status === 404 ? "linkUnknown" : "linkError"));
    }
    const b = decodeBuild(data, newId());
    if (!b) {
      toast(t("linkInvalid"));
      return;
    }
    update((cur) => [{ ...b, name: b.name || t("untitled"), source: "link" as const }, ...cur].slice(0, 60));
    setLink("");
    toast(t("linkDone"));
  };
  const publish = async (b: Build) => {
    const r = await fetch("/api/dofus/galerie", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ build: { ...b, name: b.name || t("untitled") } }) }).catch(() => null);
    if (r?.ok) {
      const { id } = (await r.json().catch(() => ({}))) as { id?: string };
      if (id) setOnline((l) => [...l, { id, name: b.name || t("untitled"), cls: b.cls }]);
      toast(t("published"));
    }
    else toast(r?.status === 422 ? t("publishNotWearable") : r?.status === 409 ? t("publishLimit") : t("publishError"));
  };
  const withdraw = async (id: string) => {
    const r = await fetch(`/api/dofus/galerie?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return toast(t("withdrawError"));
    setOnline((l) => l.filter((x) => x.id !== id));
    toast(t("galleryWithdrawn"));
  };
  /** Its public copy: the gallery keeps no link to the build it came from, so the name and the class tell. */
  const publicOf = (b: Build) => online.find((x) => x.cls === b.cls && x.name === cleanText(b.name || t("untitled"), 40));
  const drop = (b: Build, at: number) => {
    update((cur) => cur.filter((x) => x.id !== b.id));
    toast(t("buildDeleted"), { label: t("undo"), run: () => update((cur) => { const l = cur.filter((x) => x.id !== b.id); return [...l.slice(0, at), b, ...l.slice(at)].slice(0, 60); }) });
  };
  const copy = (b: Build) => update((cur) => [{ ...b, craft: undefined, id: newId(), at: new Date().toISOString(), name: `${b.name} (${t("copySuffix")})`, source: "copy" as const }, ...cur].slice(0, 60));

  return (
    <div className="space-y-8">
      <section className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-bold">{t("importLinkTitle")}</h2>
        <p className="text-sm text-muted-foreground">{t("importLinkHelp")}</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder={t("importLinkPlaceholder")} aria-label={t("importLinkTitle")} className="h-10 min-w-0 shrink-0 sm:flex-1 rounded-lg border border-border bg-background px-3 text-sm" />
          <button type="button" onClick={() => void importLink()} disabled={!link.trim()} className="btn-press h-10 bg-brand px-4 font-bold text-on-brand disabled:opacity-50">
            {t("importDo")}
          </button>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("importListPrefix")} <Link href="/dofus/la-forge" className="underline">{t("importListLink")}</Link>.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{t("myBuilds")}</h2>
          <Link href="/dofus/la-forge?nouveau=1" className="btn-press inline-flex h-10 items-center bg-brand px-4 font-bold text-on-brand">
            {t("newBuild")}
          </Link>
        </div>
        {list.length > 1 && <ModeFilter value={tags} onChange={setTags} />}
        {!ready || !cat ? (
          <p className="animate-pulse text-muted-foreground">{t("loading")}</p>
        ) : list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("noBuilds")}</p>
        ) : shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">{t("playMode.noMatch")}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map(({ b, c }) => {
              const cls = cat.classBySlug.get(b.cls);
              const pub = publicOf(b);
              return (
                <li key={b.id} className="space-y-3 rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    {cls && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cls.img} alt="" width={40} height={40} loading="lazy" className="size-10 rounded-md bg-muted object-contain" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{b.name || t("untitled")}</p>
                      <p className="text-xs text-muted-foreground">
                        {cls ? classLabel(cls, lang) : t("anyClass")} · {t("lvl", { n: b.level })} · {t("itemsCount", { n: Object.keys(b.slots).length })}
                      </p>
                    </div>
                    {pub && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success"><Check className="size-3.5" aria-hidden />{t("publishedBadge")}</span>}
                  </div>
                  <ModeBadges mode={b.mode} stats={c.stats} />
                  <BuildStats stats={c.stats} names={(k) => t(`stat.${k}` as "stat.ap")} />
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/dofus/la-forge?b=${b.id}`} className="btn-press inline-flex h-9 max-sm:h-11 items-center bg-brand px-3 text-sm font-bold text-on-brand">
                      {t("open")}
                    </Link>
                    <Link href={`/dofus/poutch?b=${b.id}`} className="inline-flex h-9 max-sm:h-11 items-center rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("poutchTest")}</Link>
                    <button type="button" onClick={() => setMore(more === b.id ? null : b.id)} aria-expanded={more === b.id} aria-label={t("moreActions")} title={t("moreActions")} className="ml-auto grid size-11 place-items-center rounded-lg border border-border hover:bg-muted aria-expanded:border-info sm:hidden"><Ellipsis className="size-5" aria-hidden /></button>
                    {/* On a phone, what is not needed every day waits behind the three dots. */}
                    <div className={cn("contents", more !== b.id && "max-sm:hidden")}>
                    <Link href={`/dofus/comparer?a=${b.id}`} className="inline-flex h-9 max-sm:h-11 items-center rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("cmpDo")}</Link>
                    <Link href={`/dofus/atelier?b=${b.id}`} className="inline-flex h-9 max-sm:h-11 items-center rounded-lg border border-border px-3 text-sm hover:bg-muted">{t("craftDo")}</Link>
                    <CopyButton text={() => shareLink(b, lang)} label={t("share")} done={t("shareDone")} className="h-9 px-3 text-sm max-sm:h-11" />
                    <button type="button" onClick={() => copy(b)} className="h-9 max-sm:h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted">
                      {t("duplicate")}
                    </button>
                    {(pub || DOFUS_GALLERY) && <button type="button" onClick={() => void (pub ? withdraw(pub.id) : publish(b))} title={t(pub ? "galleryWithdraw" : "publishTitle")} className="h-9 max-sm:h-11 rounded-lg border border-border px-3 text-sm hover:bg-muted">
                      {t(pub ? "galleryWithdraw" : "publish")}
                    </button>}
                    <button type="button" aria-label={t("delete")} onClick={() => drop(b, list.findIndex((x) => x.id === b.id))} className="ml-auto grid size-9 max-sm:size-11 place-items-center rounded-lg text-muted-foreground hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
