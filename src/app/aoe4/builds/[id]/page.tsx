import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { buildUrl, getBuild, type Aoe4GuidesError } from "@/games/aoe4/aoe4guides/client";
import { AGES, civCodeLabel, mapLabel, strategyLabel } from "@/games/aoe4/aoe4guides/civs";
import { formatSeconds } from "@/games/aoe4/aoe4guides/rich-text";
import type { BuildSection, BuildStepDetail } from "@/games/aoe4/aoe4guides/types";
import { RichText, SourceCredit } from "@/games/aoe4/components/rich-text";
import { Card, CardContent } from "@/components/ui/card";

function sectionTitle(s: BuildSection) {
  const age = s.age ?? 0;
  if (s.type === "ageUp") return AGES[age + 1] ? `Passage à l'${AGES[age + 1].replace(/^Âge /, "âge ")}` : "Passage d'âge";
  return AGES[age] || "Étapes";
}

const RES = [
  ["villagers", "Villageois"],
  ["builders", "Construction"],
  ["food", "Nourriture"],
  ["wood", "Bois"],
  ["gold", "Or"],
  ["stone", "Pierre"],
] as const;

const COLORS: Record<string, string> = {
  food: "text-res-food",
  wood: "text-res-wood",
  gold: "text-res-gold",
  stone: "text-res-stone",
  builders: "text-success",
  villagers: "text-foreground",
};

function Step({ step }: { step: BuildStepDetail }) {
  const counts = RES.filter(([k]) => step[k]?.trim());
  if (!step.description && !counts.length && step.gameplan) {
    return (
      <li className="rounded-md bg-brand/10 px-3 py-2 text-sm">
        <RichText html={step.gameplan} />
      </li>
    );
  }
  return (
    <li className="grid gap-1 py-2.5 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:gap-4">
      <span className="font-mono text-sm text-brand-text tabular-nums">{step.time || ""}</span>
      <span lang="en" className="text-sm leading-7">
        <RichText html={step.description} />
      </span>
      {counts.length > 0 && (
        <span className="flex flex-wrap gap-x-3 text-xs tabular-nums sm:justify-end">
          {counts.map(([k, label]) => (
            <span key={k} className={COLORS[k]}>
              <span className="text-muted-foreground">{label} </span>
              {step[k]}
            </span>
          ))}
        </span>
      )}
    </li>
  );
}

async function Build({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let b;
  try {
    b = await getBuild(id);
  } catch (e) {
    // The error crosses the cache boundary, so check its status rather than its class.
    const status = (e as Partial<Aoe4GuidesError>).status;
    if (status === 404 || status === 400) notFound();
    throw e;
  }
  const t = b.ageTimings ?? {};
  const timings = [
    ["Féodal", t.feudal],
    ["Château", t.castle],
    ["Impérial", t.imperial],
  ].filter((x): x is [string, { t: number; e?: boolean }] => Boolean(x[1]));

  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <Link href={`/aoe4/builds?civ=${b.civ ?? ""}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Builds {civCodeLabel(b.civ)}
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{b.title}</h1>
        <p className="text-sm text-muted-foreground">
          {[civCodeLabel(b.civ), strategyLabel(b.strategy), mapLabel(b.map), b.season?.replace(/^Season/i, "Saison"), b.author && `par ${b.author}`]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <SourceCredit href={buildUrl(b.id)} label="ce build sur aoe4guides.com" />
          {b.video && (
            <a
              href={b.video.replace("/embed/", "/watch?v=")}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              Vidéo{b.creatorName ? ` de ${b.creatorName}` : ""} <ExternalLink className="size-3" />
            </a>
          )}
        </div>
      </header>

      {timings.length > 0 && (
        <dl className="flex flex-wrap divide-x divide-border overflow-hidden rounded-lg border border-border">
          {timings.map(([label, v]) => (
            <div key={label} className="flex-1 px-5 py-4">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">
                {formatSeconds(v.t)}
                {v.e && <span className="ml-1 text-xs font-normal text-muted-foreground">estimé</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <p className="max-w-2xl text-sm text-muted-foreground">
        Les étapes sont écrites par l&apos;auteur du build, souvent en anglais. Les icônes, les âges et les ressources
        sont en français.
      </p>

      {b.description && (
        <p lang="en" className="max-w-2xl whitespace-pre-line text-muted-foreground">
          {b.description}
        </p>
      )}

      {b.steps.map((s, i) => (
        <section key={i} className="space-y-2">
          <h2 className="text-lg font-semibold">{sectionTitle(s)}</h2>
          {s.gameplan && (
            <p className="text-sm text-muted-foreground">
              <RichText html={s.gameplan} />
            </p>
          )}
          <Card>
            <CardContent>
              <ol className="divide-y divide-border">
                {s.steps.map((st, j) => (
                  <Step key={j} step={st} />
                ))}
              </ol>
            </CardContent>
          </Card>
        </section>
      ))}
    </article>
  );
}

export default function BuildPage({ params }: PageProps<"/aoe4/builds/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Chargement du build…</p>}>
      <Build params={params} />
    </Suspense>
  );
}
