import { cacheLife } from "next/cache";
import { splitTournaments } from "@/esport/liquipedia/tournaments";
import { parseLolTournaments } from "./tournaments";

// Liquipedia API terms: a User-Agent naming the site, gzip, at most one parse request every 30 s, cached results.
const USER_AGENT = "1DIFF/0.1 (https://replay-lab-phi.vercel.app; github.com/Papitiery-lab/replay-lab)";

export type LolTournaments = ReturnType<typeof splitTournaments> & { fetchedAt: string };

/** S-Tier LoL tournaments (Worlds, MSI, LEC, LCK, LPL…), one API call refreshed every few hours. Null on failure. */
export async function lolTournaments(): Promise<LolTournaments | null> {
  "use cache: remote";
  try {
    const q = new URLSearchParams({
      action: "parse",
      page: "S-Tier Tournaments",
      prop: "text",
      format: "json",
      formatversion: "2",
      disablelimitreport: "1",
    });
    const res = await fetch(`https://liquipedia.net/leagueoflegends/api.php?${q}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Encoding": "gzip" },
    });
    if (!res.ok) throw new Error(`Liquipedia ${res.status} on LoL S-Tier Tournaments`);
    const json = (await res.json()) as { parse?: { text: string } };
    const list = parseLolTournaments(json.parse?.text ?? "", "S-Tier");
    if (list.length === 0) throw new Error("Liquipedia: empty LoL tournament list");
    cacheLife("hours");
    const now = new Date();
    return { ...splitTournaments(list, now.toISOString().slice(0, 10)), fetchedAt: now.toISOString() };
  } catch (e) {
    console.error(e);
    cacheLife("minutes");
    return null;
  }
}
