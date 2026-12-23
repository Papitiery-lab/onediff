import { getLocale, getTranslations } from "next-intl/server";
import { CreatorEntry } from "@/core/knowledge/creator-entry";
import { isUncertain, knowledgeFor, type Knowledge } from "../knowledge";

const GROUPS: { key: "build" | "counter" | "reflex" | "plan"; kinds: Knowledge["kind"][] }[] = [
  { key: "build", kinds: ["build"] },
  { key: "counter", kinds: ["counter"] },
  { key: "reflex", kinds: ["reflex", "tip"] },
  { key: "plan", kinds: ["plan"] },
];

/** "What creators say" on a Pokémon page: sets, counters, reflexes and team plans read in videos of the current regulation. Hidden when none names it. */
export async function CreatorAdvice({ names }: { names: string[] }) {
  const [t, locale] = await Promise.all([getTranslations("PokemonAdvice"), getLocale()]);
  const en = locale === "en";
  const found = knowledgeFor(names);
  if (found.length === 0) return null;
  return (
    <section className="space-y-4" aria-labelledby="creator-advice">
      <div className="space-y-1">
        <h2 id="creator-advice" className="text-xl font-bold">{t("title")}</h2>
        <p className="text-xs text-muted-foreground">{t("note")}</p>
      </div>
      {GROUPS.map((g) => {
        const rows = found.filter((k) => g.kinds.includes(k.kind)).slice(0, 4);
        if (rows.length === 0) return null;
        return (
          <div key={g.key} className="space-y-2">
            <h3 className="text-sm font-semibold tracking-wide text-info-text uppercase">{t(g.key)}</h3>
            <ul className="grid items-start gap-2 md:grid-cols-2">
              {rows.map((k) => (
                <CreatorEntry key={k.id} e={{ kind: k.kind, title: en ? "" : k.title, steps: en ? [] : k.steps, text: en ? k.en : k.fr, video: k.video, date: k.date, uncertain: isUncertain(k) }} />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
