"use server";

import { getLocale } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { throttled } from "@/core/account/rate-limit";
import { redirect } from "@/i18n/navigation";
import { draftCivs, isDraftMap } from "@/games/aoe4/draft/pools";
import { ownDraftProfiles } from "@/games/aoe4/draft/profiles";
import type { Kind } from "@/games/aoe4/tourney/engine";
import { createTourney, deleteTourney, isTourneyId, openRoom, ownerAction, register, report, unregister, type Outcome } from "@/games/aoe4/tourney/store";

const HOME = "/aoe4/outils/tournoi";
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : Number(v));

/** Creates a tournament for the signed-in organizer and opens its page. */
export async function createTournament(form: FormData): Promise<void> {
  const locale = await getLocale();
  const c = await currentUser();
  if (!c) return redirect({ href: "/compte", locale });
  // A handful of tournaments a day is plenty, and keeps a script from filling the table.
  if (await throttled(c.db, `tourney:${c.user.id}`, 10, 24 * 60)) return redirect({ href: `${HOME}?erreur=trop`, locale });
  const bans = String(form.get("civBans") ?? "");
  const id = await createTourney(c.db, c.user.id, {
    name: String(form.get("name") ?? ""),
    kind: String(form.get("kind") ?? "") as Kind,
    teamSize: Number(form.get("team") ?? 1),
    bestOf: Number(form.get("format")),
    finalBestOf: num(form.get("finalFormat")),
    timer: Number(form.get("timer") ?? 60),
    civBans: /^[0-4]$/.test(bans) ? Number(bans) : null,
    mapPool: form.getAll("map").map(String).filter(isDraftMap),
    thirdPlace: form.get("thirdPlace") === "1",
    groups: num(form.get("groups")),
    qualify: num(form.get("qualify")),
    rounds: num(form.get("rounds")),
  });
  redirect({ href: id ? `${HOME}/${id}` : `${HOME}?erreur=options`, locale });
}

/** Everything done on a tournament's page: one form, one `do`. The store checks who may do what. */
export async function tournamentAction(form: FormData): Promise<void> {
  const locale = await getLocale();
  const id = String(form.get("id") ?? "");
  if (!isTourneyId(id)) return redirect({ href: HOME, locale });
  const page = `${HOME}/${id}`;
  const c = await currentUser();
  if (!c) return redirect({ href: "/compte", locale });
  if (await throttled(c.db, `tourney-act:${c.user.id}`, 300, 60)) return redirect({ href: `${page}?erreur=busy`, locale });
  const what = String(form.get("do") ?? "");
  const index = Number(form.get("index"));
  const match = String(form.get("match") ?? "").slice(0, 20);
  if (what === "delete") {
    // The store checks that the caller is the organizer.
    const gone = await deleteTourney(c.db, id, c.user.id);
    return redirect({ href: gone.ok ? HOME : `${page}?erreur=${gone.error}`, locale });
  }
  let out: Outcome<unknown>;
  if (what === "register") {
    const profile = Number(form.get("profile"));
    const own = Number.isInteger(profile) && profile > 0 && (await ownDraftProfiles(c.db, c.user.id)).some((p) => p.id === profile);
    out = await register(c.db, id, { id: c.user.id, name: c.user.name }, { teamName: String(form.get("teamName") ?? ""), profile: own ? profile : null });
  } else if (what === "unregister") out = await unregister(c.db, id, c.user.id);
  else if (what === "add") out = await ownerAction(c.db, id, c.user.id, { type: "add", name: String(form.get("name") ?? "") });
  else if (what === "remove") out = await ownerAction(c.db, id, c.user.id, { type: "remove", index });
  else if (what === "up" || what === "down") out = await ownerAction(c.db, id, c.user.id, { type: "move", index, by: what === "up" ? -1 : 1 });
  else if (what === "shuffle" || what === "start") out = await ownerAction(c.db, id, c.user.id, { type: what });
  else if (what === "report") out = await report(c.db, id, c.user.id, match, [Number(form.get("a")), Number(form.get("b"))]);
  else if (what === "clear") out = await report(c.db, id, c.user.id, match, null);
  else if (what === "room") {
    const opened = await openRoom(c.db, id, c.user.id, match, draftCivs("en").map((x) => x.slug));
    if (opened.ok) return redirect({ href: `/aoe4/outils/draft/${opened.value}`, locale });
    out = opened;
  } else return redirect({ href: page, locale });
  redirect({ href: out.ok ? page : `${page}?erreur=${out.error}`, locale });
}
