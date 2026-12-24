"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { addQuizCivsToPlan } from "@/app/[locale]/aoe4/progression/actions";
import { flagSrc } from "@/games/aoe4/components/civ-flag";

const KEEP = 3;

/**
 * The end of the civ quiz (Martin, 24/12): its best civilizations go to « Mon plan » in one press, the first two to work
 * on and the third as a backup. The player can untick some first. Saved on the account, so it asks to sign in when nobody is.
 */
export function QuizToPlan({ civs, names }: { civs: string[]; names: Record<string, string> }) {
  const t = useTranslations("Aoe4PlanQuiz");
  const [picked, setPicked] = useState<string[]>(civs.slice(0, KEEP));
  const [done, setDone] = useState<"signin" | number | null>(null);
  const [pending, start] = useTransition();
  const toggle = (civ: string) => setPicked((p) => (p.includes(civ) ? p.filter((x) => x !== civ) : p.length < KEEP ? [...p, civ] : p));
  // The quiz order decides the roles, whatever the order of the ticks.
  const ordered = civs.filter((c) => picked.includes(c));

  if (typeof done === "number") {
    return (
      <section className="space-y-3 rounded-xl border border-success/50 bg-success/10 p-4" aria-live="polite">
        <p className="font-medium">{t("added", { n: done })}</p>
        <Link href="/aoe4/progression#mon-plan" className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-bold text-on-brand btn-press">
          {t("seePlan")}
        </Link>
      </section>
    );
  }
  return (
    <section className="space-y-3 rounded-xl border border-brand/50 bg-card p-4">
      <div>
        <h3 className="font-semibold">{t("add")}</h3>
        <p className="text-sm text-muted-foreground">{t("addLead")}</p>
      </div>
      <details className="text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-info-text">{t("choose")}</summary>
        <ul className="grid gap-1 sm:grid-cols-2">
          {civs.map((civ) => (
            <li key={civ}>
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 hover:bg-muted/50">
                <input type="checkbox" checked={picked.includes(civ)} disabled={!picked.includes(civ) && picked.length >= KEEP} onChange={() => toggle(civ)} className="size-4 accent-[var(--brand)]" />
                {/* eslint-disable-next-line @next/next/no-img-element -- static flag */}
                <img src={flagSrc(civ)} alt="" width={104} height={56} loading="lazy" className="h-5 w-auto rounded-[2px]" />
                <span className="min-w-0 flex-1 truncate">{names[civ] ?? civ}</span>
              </label>
            </li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || ordered.length === 0}
          onClick={() => start(async () => setDone(await addQuizCivsToPlan(ordered)))}
          className="inline-flex min-h-11 items-center rounded-lg bg-brand px-5 text-sm font-bold text-on-brand btn-press disabled:opacity-60"
        >
          {t("add")}
        </button>
        {done === "signin" && (
          <p className="text-sm" aria-live="polite">
            {t("signin")}{" "}
            <Link href="/compte" className="font-semibold text-info-text hover:underline">
              {t("signinLink")}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
