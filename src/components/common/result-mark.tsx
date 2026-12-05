import { useTranslations } from "next-intl";

/** Win/loss mark in the pixel face: V (victoire), D (défaite), – when the result is unknown. */
export function ResultMark({ result }: { result: string | undefined | null }) {
  const win = result === "win";
  const loss = result === "loss";
  const t = useTranslations("Aoe4Game");
  const label = win ? t("win") : loss ? t("loss") : t("unknown");
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-sm font-pixel text-xs ${
        win ? "bg-success text-background" : loss ? "bg-danger text-background" : "border border-border text-muted-foreground"
      }`}
    >
      {win ? t("winShort") : loss ? t("lossShort") : "–"}
    </span>
  );
}
