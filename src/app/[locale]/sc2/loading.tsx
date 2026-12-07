/** Shown at once when moving between StarCraft II pages, so the menus answer right away while the data loads. */
export default function Sc2Loading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-10 w-2/3 max-w-sm animate-pulse rounded-lg bg-muted/60" />
      <div className="h-40 animate-pulse rounded-xl bg-muted/60" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-xl bg-muted/60" />
        <div className="h-28 animate-pulse rounded-xl bg-muted/60" />
      </div>
    </div>
  );
}
