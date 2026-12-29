/**
 * The error screen tells the server what broke in the browser (a script that no longer exists after a release, a
 * component that threw on a phone): without this, nothing of it reaches the server's journal. One short line, no storage.
 */
export async function POST(req: Request) {
  const text = (await req.text().catch(() => "")).slice(0, 600);
  let line = "";
  try {
    const b = JSON.parse(text) as { m?: unknown; d?: unknown; p?: unknown; stale?: unknown };
    // Long runs of digits are left out of the path: an account id has no place in a journal.
    const path = String(b.p ?? "").slice(0, 120).replace(/\d{5,}/g, ":id");
    line = `${path} ${b.stale ? "stale-build " : ""}${String(b.d ?? "-").slice(0, 40)} ${String(b.m ?? "").slice(0, 300).replace(/\d{5,}/g, ":id")}`;
  } catch {
    return new Response(null, { status: 400 });
  }
  console.error(`[client-error] ${line.replace(/[\r\n]+/g, " ")}`);
  return new Response(null, { status: 204 });
}
