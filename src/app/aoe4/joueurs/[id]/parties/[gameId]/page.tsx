import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CircleAlert, CircleCheck, Info } from "lucide-react";
import { Aoe4WorldError, getGameSummary } from "@/lib/aoe4world/client";
import { civLabel, formatTime, modeLabel, winReasonLabel } from "@/lib/aoe4world/labels";
import { analyzeGame, type Finding } from "@/lib/analysis/aoe4";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";

const KIND = {
  strength: { icon: CircleCheck, color: "text-emerald-400", ring: "ring-emerald-500/30" },
  weakness: { icon: CircleAlert, color: "text-rose-400", ring: "ring-rose-500/30" },
  info: { icon: Info, color: "text-muted-foreground", ring: "" },
} as const;

function FindingList({ title, items }: { title: string; items: Finding[] }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 data-reveal className="text-lg font-semibold">
        {title}
      </h2>
      {items.map((f) => {
        const { icon: Icon, color, ring } = KIND[f.kind];
        return (
          <Card key={f.title} data-reveal size="sm" className={ring}>
            <CardContent className="flex gap-3">
              <Icon className={`mt-0.5 size-5 shrink-0 ${color}`} />
              <div>
                <p className="font-medium">{f.title}</p>
                <p className="text-muted-foreground">{f.detail}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}

async function Analysis({ params }: { params: Promise<{ id: string; gameId: string }> }) {
  const { id: rawId, gameId: rawGame } = await params;
  const id = Number(rawId);
  const gameId = Number(rawGame);
  if (!Number.isInteger(id) || !Number.isInteger(gameId)) notFound();

  let summary;
  try {
    summary = await getGameSummary(id, gameId);
  } catch (e) {
    if (e instanceof Aoe4WorldError && e.status === 404) notFound();
    throw e;
  }
  const result = analyzeGame(summary, id);
  if (!result) notFound();
  const { player, facts, findings } = result;

  const stats: { label: string; value: number | null; as: "time" | "int" }[] = [
    { label: "Féodal", value: facts.feudalAt, as: "time" },
    { label: "Château", value: facts.castleAt, as: "time" },
    { label: "Impérial", value: facts.imperialAt, as: "time" },
    { label: "Villageois produits", value: facts.villagersBuilt, as: "int" },
  ];

  return (
    <Reveal className="space-y-8">
      <header data-reveal>
        <Link
          href={`/aoe4/joueurs/${id}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> {player.name}
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          <span className={player.result === "win" ? "text-emerald-400" : "text-rose-400"}>
            {player.result === "win" ? "Victoire" : "Défaite"}
          </span>{" "}
          en {civLabel(player.civilization)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {modeLabel(summary.leaderboard)} · {summary.mapName} · {formatTime(summary.duration)} · fin :{" "}
          {winReasonLabel(summary.winReason)}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} data-reveal size="sm">
            <CardHeader>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <CardTitle className="text-2xl font-semibold tabular-nums">
                {s.value === null ? "—" : <CountUp value={s.value} as={s.as} />}
              </CardTitle>
            </CardHeader>
          </Card>
        ))}
      </section>

      <FindingList title="Points forts" items={findings.filter((f) => f.kind === "strength")} />
      <FindingList title="À travailler" items={findings.filter((f) => f.kind === "weakness")} />
      <FindingList title="Repères" items={findings.filter((f) => f.kind === "info")} />

      <p data-reveal className="text-xs text-muted-foreground">
        Seuils provisoires : ils seront remplacés par les moyennes des joueurs de même Elo et de même civilisation.
      </p>
    </Reveal>
  );
}

export default function GamePage({ params }: PageProps<"/aoe4/joueurs/[id]/parties/[gameId]">) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Analyse de la partie…</p>}>
      <Analysis params={params} />
    </Suspense>
  );
}
