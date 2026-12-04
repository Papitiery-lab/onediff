/** Win/loss mark in the pixel face: V (victoire), D (défaite), – when the result is unknown. */
export function ResultMark({ result }: { result: string | undefined | null }) {
  const win = result === "win";
  const loss = result === "loss";
  const label = win ? "Victoire" : loss ? "Défaite" : "Résultat inconnu";
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-sm font-pixel text-xs ${
        win ? "bg-success text-background" : loss ? "bg-danger text-background" : "border border-border text-muted-foreground"
      }`}
    >
      {win ? "V" : loss ? "D" : "–"}
    </span>
  );
}
