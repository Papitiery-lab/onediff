import { getLocale, getTranslations } from "next-intl/server";
import { cn } from "@/lib/utils";
import { getVersion, patchName } from "../data/ddragon";
import { isUncertain, knowledgeFor, metaOpinions, patchesBehind, patchOf, type Knowledge } from "../knowledge";

const GROUPS: { key: "build" | "counter" | "reflex" | "plan"; kinds: Knowledge["kind"][] }[] = [
  { key: "build", kinds: ["build"] },
  { key: "counter", kinds: ["counter"] },
  { key: "reflex", kinds: ["reflex", "tip"] },
  { key: "plan", kinds: ["plan"] },
];

async function Entry({ k, lang, current }: { k: Knowledge; lang: "fr" | "en"; current: string }) {
  const t = await getTranslations("LolKnowledge");
  const behind = patchesBehind(k, current);
  const patch = patchOf(k);
  return (
    <li className="space-y-1 rounded-xl border border-border bg-card p-3">
      <p className="flex flex-wrap items-center gap-2 font-medium">
        {lang === "en" ? k.titleEn : k.title}
        {patch && behind !== null && behind >= 2 && (
          <span className="rounded-full border border-border px-2 py-0.5 text-xs font-normal text-muted-foreground">{t("oldPatch", { patch: `${patch[0]}.${patch[1]}` })}</span>
        )}
        {isUncertain(k) && <span className="rounded-full border border-warning/50 px-2 py-0.5 text-xs font-normal text-warning-text">{t("uncertain")}</span>}
      </p>
      <p className="text-sm text-muted-foreground">{lang === "en" ? k.en : k.fr}</p>
      {lang === "fr" && k.steps.length > 0 && (
        <ol className="list-decimal space-y-0.5 pl-5 text-sm">
          {k.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <p className="text-xs text-muted-foreground">
        {k.context} ·{" "}
        <a href={`https://youtu.be/${k.video}`} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
          {t("source", { channel: k.channel })}
        </a>
      </p>
    </li>
  );
}

/** "What creators say" on a champion page: builds, counters, reflexes and game plans read in their videos. Hidden when no video names the champion. */
export async function CreatorAdvice({ names }: { names: string[] }) {
  const [t, locale, version] = await Promise.all([getTranslations("LolKnowledge"), getLocale(), getVersion()]);
  const current = patchName(version);
  const lang = locale === "en" ? "en" : "fr";
  const found = knowledgeFor(names);
  if (found.length === 0) return null;
  return (
    <section className="space-y-4" aria-labelledby="creator-advice">
      <div className="space-y-1">
        <h2 id="creator-advice">{t("title")}</h2>
        <p className="text-xs text-muted-foreground">{t("note")}</p>
      </div>
      {GROUPS.map((g) => {
        const rows = found.filter((k) => g.kinds.includes(k.kind)).slice(0, 4);
        if (rows.length === 0) return null;
        return (
          <div key={g.key} className="space-y-2">
            <h3 className={cn("text-sm font-semibold tracking-wide text-info-text uppercase")}>{t(g.key)}</h3>
            <ul className="grid gap-2 md:grid-cols-2">
              {rows.map((k) => (
                <Entry key={k.id} k={k} lang={lang} current={current} />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}

/** Under the tier list: what creators think of the meta, as opinions with their source. */
export async function MetaOpinions() {
  const [t, locale, version] = await Promise.all([getTranslations("LolKnowledge"), getLocale(), getVersion()]);
  const current = patchName(version);
  const lang = locale === "en" ? "en" : "fr";
  const rows = metaOpinions();
  if (rows.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby="meta-opinions">
      <div className="space-y-1">
        <h2 id="meta-opinions">{t("opinionsTitle")}</h2>
        <p className="text-xs text-muted-foreground">{t("opinionsNote")}</p>
      </div>
      <ul className="grid gap-2 md:grid-cols-2">
        {rows.map((k) => (
          <Entry key={k.id} k={k} lang={lang} current={current} />
        ))}
      </ul>
    </section>
  );
}
