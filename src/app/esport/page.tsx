import { permanentRedirect } from "next/navigation";

/** E-sport now lives in each game. */
export default function EsportPage() {
  permanentRedirect("/aoe4/esport");
}
