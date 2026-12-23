"use server";

import { getLocale } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { throttled } from "@/core/account/rate-limit";
import type { Db } from "@/core/db";
import { redirect } from "@/i18n/navigation";
import { FORMATS, TEAM_SIZES, type Action, type Format, type TeamSize } from "@/games/aoe4/draft/engine";
import { draftCivs, isDraftMap } from "@/games/aoe4/draft/pools";
import { ownDraftProfiles } from "@/games/aoe4/draft/profiles";
import { createRoom, move, type JoinAction, type MoveResult } from "@/games/aoe4/draft/store";
import { mayJoinRoom, syncRoom } from "@/games/aoe4/tourney/store";

const TIMERS = [0, 30, 60, 90, 120];

/** The profile chosen in the form, only if it is one of the player's own verified profiles; null for none. */
async function chosenProfile(db: Db, userId: string, raw: unknown): Promise<number | null> {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return (await ownDraftProfiles(db, userId)).some((p) => p.id === n) ? n : null;
}

/** Creates a room for the signed-in host and opens it. */
export async function createDraftRoom(form: FormData): Promise<void> {
  const locale = await getLocale();
  const c = await currentUser();
  if (!c) return redirect({ href: "/compte", locale });
  const format = Number(form.get("format"));
  const timer = Number(form.get("timer"));
  const team = Number(form.get("team") ?? 1);
  const teamSize = ((TEAM_SIZES as readonly number[]).includes(team) ? team : 1) as TeamSize;
  const maps = form.getAll("map").map(String).filter(isDraftMap);
  if (!(FORMATS as readonly number[]).includes(format) || !TIMERS.includes(timer)) return redirect({ href: "/aoe4/outils/draft", locale });
  if (new Set(maps).size < format) return redirect({ href: "/aoe4/outils/draft?erreur=cartes", locale });
  // 20 rooms an hour per account is plenty for a tournament night, and keeps a script from filling the table.
  if (await throttled(c.db, `draft:${c.user.id}`, 20, 60)) return redirect({ href: "/aoe4/outils/draft?erreur=trop", locale });
  const profile = await chosenProfile(c.db, c.user.id, form.get("profile"));
  // "auto" (or anything else) keeps the usual rule; a number from the list is the host's choice.
  const bans = form.get("civBans");
  const civBans = bans !== null && /^[0-4]$/.test(String(bans)) ? Number(bans) : null;
  const tournament = String(form.get("tournament") ?? "");
  const teamName = teamSize > 1 ? String(form.get("teamName") ?? "") : null;
  const id = await createRoom(c.db, c.user.id, { format: format as Format, timer, mapPool: maps, civPool: draftCivs("en").map((x) => x.slug), tournament, profile, teamSize, teamName, civBans });
  redirect({ href: `/aoe4/outils/draft/${id}`, locale });
}

/** Joins a room or plays a move; the server checks the turn, the choice and the time. */
export async function draftMove(room: string, action: Action | JoinAction): Promise<MoveResult> {
  const c = await currentUser();
  if (!c) return { ok: false, error: "signin", view: null };
  const types = ["join", "joinTeam", "map", "civBan", "pick2", "snipe", "report"];
  if (!action || !types.includes(action.type)) return { ok: false, error: "action", view: null };
  // Only the fields each move uses go on: nothing else from the browser reaches the state.
  const clean: Action | JoinAction =
    action.type === "pick2" ? { type: "pick2", values: (Array.isArray(action.values) ? action.values : []).slice(0, 4).map(String) }
    : action.type === "report" ? { type: "report", winner: action.winner === 1 ? 1 : 0 }
    : action.type === "join" ? { type: "join", profile: await chosenProfile(c.db, c.user.id, action.profile), teamName: String(action.teamName ?? "").slice(0, 60) }
    : action.type === "joinTeam" ? { type: "joinTeam", side: action.side === 1 ? 1 : 0, profile: await chosenProfile(c.db, c.user.id, action.profile) }
    : { type: action.type, value: String(action.value ?? "").slice(0, 40) };
  // The room of a tournament match seats that match's two entrants only.
  if (clean.type === "join" && !(await mayJoinRoom(c.db, String(room), c.user.id).catch(() => true))) return { ok: false, error: "notEntrant", view: null };
  const result = await move(c.db, String(room), c.user.id, clean);
  // A confirmed result may end the series: the tournament's tree follows at once.
  if (result.ok && clean.type === "report") await syncRoom(c.db, String(room)).catch(() => undefined);
  return result;
}
