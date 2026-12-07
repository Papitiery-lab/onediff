import { localRedirect } from "@/i18n/local-redirect";

/** E-sport now lives in each game. */
export default async function EsportPage() {
  await localRedirect("/aoe4/esport");
}
