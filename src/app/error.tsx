"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="max-w-xl space-y-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Quelque chose a planté.</h1>
      <p className="text-muted-foreground">
        Souvent, aoe4world ou aoe4guides a mis trop de temps à répondre. Réessaie dans un instant.
      </p>
      <button type="button" onClick={reset} className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-medium text-on-brand btn-press">
        Réessayer
      </button>
    </section>
  );
}
