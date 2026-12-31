import { encodeBuild, type Build } from "../model";

const known = new Map<string, string>();

/** The address to share a build: a short one, or the long one when the short one cannot be made (offline, session over, too many at once). */
export async function shareLink(build: Build, lang: string): Promise<string> {
  const base = `${window.location.origin}${lang === "en" ? "/en" : ""}`;
  const data = encodeBuild(build);
  let code = known.get(data);
  if (!code) {
    const r = await fetch("/api/dofus/liens", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ build: data }), signal: AbortSignal.timeout(5000) }).catch(() => null);
    code = r?.ok ? ((await r.json().catch(() => null)) as { code?: string } | null)?.code : undefined;
    if (code) known.set(data, code);
  }
  return code ? `${base}/d/${code}` : `${base}/dofus/la-forge?partage=${data}`;
}
