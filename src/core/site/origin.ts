import type { NextRequest } from "next/server";

/**
 * The public origin of a request. Behind a reverse proxy (Caddy on the VPS) the standalone
 * server sees itself as 0.0.0.0:3000, so nextUrl.origin is wrong: prefer the forwarded headers,
 * then the configured site address, and only then nextUrl.
 */
export function requestOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (host) {
    const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${proto}://${host}`;
  }
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  const own = request.nextUrl;
  if (explicit && (own.hostname === "0.0.0.0" || own.hostname === "localhost")) return explicit.replace(/\/$/, "");
  return own.origin;
}
