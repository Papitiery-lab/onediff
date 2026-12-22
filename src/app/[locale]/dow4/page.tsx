import { GameAbout } from "@/components/common/game-about";
import { GameHero } from "@/components/common/game-hero";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { seoPage } from "@/core/site/seo";
import type { Lang } from "@/i18n/format";
import { FACTIONS, tx } from "@/games/dow4/data";
import { entryById, entryHref, type Entry, type FactionId } from "@/games/dow4/codex";
import { Emblem } from "@/games/dow4/components/emblem";
import { DOW4_LAUNCH_PEAK, dow4PlayersNow } from "@/games/dow4/steam-players";

/** The unit each faction opens its "top of the tier lists" line with. */
const FEATURED: Record<FactionId, string> = { sm: "chaplain", ork: "squig-hog-riders", nec: "canoptek-spyder", adm: "kastelan-robots" };

export const generateMetadata = () => seoPage("dow4", "/dow4");

export default async function Dow4Home() {
  const [t, n, lang, players] = await Promise.all([getTranslations("Dow4"), getTranslations("Nav"), getLocale() as Promise<Lang>, dow4PlayersNow()]);
  const nf = new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB");
  const shortcuts = [
    { href: "/dow4/encyclopedie", title: n("encyclopedia"), desc: n("dow4EncyclopediaDesc") },
    { href: "/dow4/tier-lists", title: n("tierList"), desc: n("dow4TierListDesc") },
    { href: "/dow4/guides", title: n("guides"), desc: n("dow4GuidesDesc") },
    { href: "/dow4/conseils", title: n("dow4TipsLabel"), desc: n("dow4TipsDesc") },
    { href: "/dow4/videos", title: n("videos"), desc: n("videosDesc") },
  ];
  const state = [
    ...(players != null ? [[t("playersK"), t("playersV", { now: nf.format(players), peak: nf.format(DOW4_LAUNCH_PEAK) })]] : []),
    [t("s1k"), t("s1v")],
    [t("s2k"), t("s2v")],
    [t("s3k"), t("s3v")],
    [t("s4k"), t("s4v")],
  ];
  return (
    <div className="space-y-14">
      <GameHero
        game="/dow4"
        title={<>{t("h1a")} <span className="text-brand">{t("h1b")}</span></>}
        lead={t("sub")}
      >
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/dow4/encyclopedie" className="btn-press inline-flex h-12 items-center bg-brand px-6 font-bold text-on-brand">{t("explore")}</Link>
          <Link href="/dow4/tier-lists" className="inline-flex h-12 items-center border border-border px-6 font-semibold hover:border-info/60">{t("seeTiers")}</Link>
        </div>
      </GameHero>

      <section>
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 className="border-l-[6px] border-brand pl-3 text-[30px] font-extrabold tracking-tight uppercase">{t("factionsTitle")}</h2>
          <small className="text-sm text-muted-foreground">{t("factionsSmall")}</small>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {FACTIONS.map((f) => (
            <Link
              key={f.id}
              href={`/dow4/encyclopedie?faction=${f.id}`}
              style={{ "--c": f.color, "--g": f.glow } as React.CSSProperties}
              className="dow-panel dow-glow group flex min-h-[260px] flex-col gap-2.5 p-5 transition-transform hover:-translate-y-1 sm:min-h-[330px]"
            >
              <Emblem faction={f.id} className="size-20 text-(--c) drop-shadow-[0_0_14px_var(--g)]" />
              <h3 className="mt-1.5 text-[28px] leading-none font-extrabold tracking-tight uppercase">{f.name}</h3>
              <p className="text-sm text-muted-foreground">{tx(f.summary, lang)}</p>
              <div className="flex flex-wrap gap-1.5">
                {f.tags.map((g) => (
                  <span key={g.fr} className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">{tx(g, lang)}</span>
                ))}
              </div>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-(--c)">
                {t("seeFaction")} <ArrowRight className="size-3.5" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="dow-panel p-5">
          <h2 className="mb-2 text-lg font-bold">{t("stateTitle")}</h2>
          <ul className="divide-y divide-border">
            {state.map(([k, v]) => (
              <li key={k} className="flex gap-3 py-2.5 text-sm text-muted-foreground">
                <b className="w-28 shrink-0 font-semibold text-foreground">{k}</b>
                <span>{v}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="dow-panel p-5">
          <h2 className="mb-3 text-lg font-bold">{t("topTitle")}</h2>
          <ul className="space-y-2">
            {FACTIONS.map((f) => {
              const u = entryById(FEATURED[f.id])!;
              return (
                <li key={f.id}>
                  <Link
                    href={entryHref(u)}
                    style={{ "--c": f.color } as React.CSSProperties}
                    className="flex items-center gap-3 border border-border bg-muted/40 px-3 py-2.5 hover:border-(--c) [clip-path:polygon(8px_0,100%_0,100%_calc(100%-8px),calc(100%-8px)_100%,0_100%,0_8px)]"
                  >
                    <span className="h-8 w-1 bg-(--c)" aria-hidden />
                    <b className="flex-1 font-semibold">{u.name}</b>
                    <span className="text-xs text-muted-foreground">{f.name}</span>
                    <span className="inline-flex h-6 min-w-7 items-center justify-center bg-brand px-2 font-mono text-sm font-extrabold text-on-brand">{(u as Entry).tier}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section>
        <h2 className="mb-4 border-l-[6px] border-brand pl-3 text-[30px] font-extrabold tracking-tight uppercase">{t("startTitle")}</h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((s) => (
            <Link key={s.href} href={s.href} className="dow-panel p-5 transition-transform hover:-translate-y-1">
              <h3 className="text-2xl font-extrabold tracking-tight uppercase">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
            </Link>
          ))}
        </div>
      </section>
      <p className="text-xs text-muted-foreground">{t("footer")}</p>
      <GameAbout game="dow4" path="/dow4" />
    </div>
  );
}
