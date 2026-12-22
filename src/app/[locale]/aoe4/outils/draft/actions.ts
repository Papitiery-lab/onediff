"use server";

import { getLocale } from "next-intl/server";
import { currentUser } from "@/core/account/current";
import { throttled } from "@/core/account/rate-limit";
import { redirect } from "@/i18n/navigation";
import { FORMATS, type Action, type Format } from "@/games/aoe4/draft/engine";
import { draftCivs, isDraftMap } from "@/games/aoe4/draft/pools";
import { createRoom, move, type MoveResult } from "@/games/aoe4/draft/store";

const TIMERS = [0, 30, 60, 90, 120];

/** Creates a room for the signed-in host and opens it. */
export async function createDraftRoom(form: FormData): Promise<void> {
  const locale = await getLocale();
  const c = await currentUser();
  if (!c) return redirect({ href: "/compte", locale });
  const format = Number(form.get("format"));
  const timer = Number(form.get("timer"));
  const maps = form.getAll("map").map(String).filter(isDraftMap);
  if (!(FORMATS as readonly number[]).includes(format) || !TIMERS.includes(timer)) return redirect({ href: "/aoe4/outils/draft", locale });
  if (new Set(maps).size < format) return redirect({ href: "/aoe4/outils/draft?erreur=cartes", locale });
  // 20 rooms an hour per account is plenty for a tournament night, and keeps a script from filling the table.
  if (await throttled(c.db, `draft:${c.user.id}`, 20, 60)) return redirect({ href: "/aoe4/outils/draft?erreur=trop", locale });
  const id = await createRoom(c.db, c.user.id, { format: format as Format, timer, mapPool: maps, civPool: draftCivs("en").map((x) => x.slug) });
  redirect({ href: `/aoe4/outils/draft/${id}`, locale });
}

/** Joins a room or plays a move; the server checks the turn, the choice and the time. */
export async function draftMove(room: string, action: Action | { type: "join" }): Promise<MoveResult> {
  const c = await currentUser();
  if (!c) return { ok: false, error: "signin", view: null };
  const types = ["join", "map", "civBan", "pick2", "snipe", "report"];
  if (!action || !types.includes(action.type)) return { ok: false, error: "action", view: null };
  // Only the fields each move uses go on: nothing else from the browser reaches the state.
  const clean: Action | { type: "join" } =
    action.type === "pick2" ? { type: "pick2", values: (Array.isArray(action.values) ? action.values : []).slice(0, 2).map(String) }
    : action.type === "report" ? { type: "report", winner: action.winner === 1 ? 1 : 0 }
    : action.type === "join" ? { type: "join" }
    : { type: action.type, value: String(action.value ?? "").slice(0, 40) };
  return move(c.db, String(room), c.user.id, clean);
}
