import { requestOrigin } from "@/core/site/origin";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/core/db";
import { finishSignIn } from "@/core/account/sign-in";
import { consumeEmailToken } from "@/core/account/store";

/** The link from the sign-in e-mail: valid once, for 15 minutes. */
export async function GET(request: NextRequest) {
  const origin = requestOrigin(request);
  const token = request.nextUrl.searchParams.get("jeton");
  const db = await getDb();
  if (!db) return NextResponse.redirect(`${origin}/compte?erreur=config`);
  const used = token ? await consumeEmailToken(db, token) : null;
  if (!used) return NextResponse.redirect(`${origin}/compte?erreur=lien`);
  return finishSignIn(request, { provider: "email", subject: used.email, label: used.email, name: used.email.split("@")[0] });
}
