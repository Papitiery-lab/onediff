import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Aoe4WorldError, getGameSummary } from "@/lib/aoe4world/client";
import { civLabel, formatTime, modeLabel, winReasonLabel } from "@/lib/aoe4world/labels";
import { analyzeGame, type Finding } from "@/lib/analysis/aoe4";

const STYLE: Record<Finding["kind"], string> = {
  strength: "border-emerald-700 bg-emerald-950/40",
  weakness: "border-rose-700 bg-rose-950/40",
  info: "border-zinc-700 bg-zinc-900",
};

function FindingList({ title, items }: { title: string; items: Finding[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <ul className="space-y-2">
        {items.map((f) => (
          <li key={f.title} className={`rounded border px-3 py-2 ${STYLE[f.kind]}`}>
            <p className="font-medium">{f.title}</p>
            <p className="text-sm text-zinc-300">{f.detail}</p>
          </li>
        ))}
      </ul>
    </div>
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

  return (
    <section className="space-y-8">
      <header>
        <Link href={`/aoe4/joueurs/${id}`} className="text-sm text-zinc-400 hover:underline">
          ← {player.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">
          {player.result === "win" ? "Victoire" : "Défaite"} en {civLabel(player.civilization)}
        </h1>
        <p className="text-sm text-zinc-400">
          {modeLabel(summary.leaderboard)} · {summary.mapName} · {formatTime(summary.duration)} · fin :{" "}
          {winReasonLabel(summary.winReason)}
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        {[
          ["Féodal", facts.feudalAt],
          ["Château", facts.castleAt],
          ["Impérial", facts.imperialAt],
        ].map(([label, t]) => (
          <div key={label as string} className="rounded border border-zinc-800 p-3">
            <dt className="text-zinc-500">{label}</dt>
            <dd className="text-lg">{typeof t === "number" ? formatTime(t) : "—"}</dd>
          </div>
        ))}
        <div className="rounded border border-zinc-800 p-3">
          <dt className="text-zinc-500">Villageois produits</dt>
          <dd className="text-lg">{facts.villagersBuilt}</dd>
        </div>
      </dl>

      <FindingList title="Points forts" items={findings.filter((f) => f.kind === "strength")} />
      <FindingList title="À travailler" items={findings.filter((f) => f.kind === "weakness")} />
      <FindingList title="Repères" items={findings.filter((f) => f.kind === "info")} />

      <p className="text-xs text-zinc-500">
        Seuils provisoires : ils seront remplacés par les moyennes des joueurs de même Elo et de même civilisation.
      </p>
    </section>
  );
}

export default function GamePage({ params }: PageProps<"/aoe4/joueurs/[id]/parties/[gameId]">) {
  return (
    <Suspense fallback={<p className="text-zinc-400">Analyse de la partie…</p>}>
      <Analysis params={params} />
    </Suspense>
  );
}
