"use client";

import { BookmarkPlus, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/common/toaster";
import { cn } from "@/lib/utils";
import { newId, setsFromSpecies, useTeams } from "./my-data";

/** Saves a reference team in "Mes équipes" (species and rental code), to use it in the builder and log results with it. */
export function SaveReferenceTeam({ name, species, code }: { name: string; species: string[]; code: string }) {
  const t = useTranslations("PokemonPlayer");
  const [teams, update, ready] = useTeams();
  const saved = ready && teams.some((x) => x.code === code && x.source === "reference");
  return (
    <button
      type="button"
      disabled={saved}
      onClick={() => {
        update((cur) => [{ id: newId(), name, sets: setsFromSpecies(species), code, source: "reference", at: new Date().toISOString() }, ...cur]);
        toast(t("teamSaved"));
      }}
      className={cn("inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors", saved ? "border-success/50 text-success" : "border-border hover:border-info/60 hover:bg-muted")}
    >
      {saved ? <Check className="size-3.5" aria-hidden /> : <BookmarkPlus className="size-3.5" aria-hidden />}
      {saved ? t("inMyTeams") : t("saveTeam")}
    </button>
  );
}
