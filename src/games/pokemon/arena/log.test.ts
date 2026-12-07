import { describe, expect, it } from "vitest";
import fr from "../../../../messages/fr.json";
import { LogReader, type Translate } from "./log";

const dict = fr.PokemonArena.log as Record<string, unknown>;
const t: Translate = (key, values = {}) => {
  const raw = key.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], dict);
  return String(raw ?? key).replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
};

describe("battle log in words", () => {
  it("tells moves, damage in percent and K.O. in French", () => {
    const r = new LogReader(t, "fr");
    const read = (l: string) => r.read(l)?.text;
    expect(read("|switch|p2a: Garchomp|Garchomp, F|100/100")).toBe("1DIFF envoie Carchacrok !");
    expect(read("|move|p1a: Incineroar|Flare Blitz|p2a: Garchomp")).toBe("Félinferno utilise Boutefeu !");
    expect(read("|-damage|p2a: Garchomp|58/100")).toBe("Carchacrok adverse perd 42 % de ses PV (reste 58 %).");
    expect(read("|-supereffective|p2a: Garchomp")).toBe("C'est super efficace !");
    expect(read("|faint|p2a: Garchomp")).toBe("Carchacrok adverse est K.O. !");
    expect(read("|turn|3")).toBe("Tour 3");
    expect(read("|win|Toi")).toBe("Tu remportes le combat !");
    expect(read("|t:|1796641500")).toBeUndefined();
  });
  it("uses the player's exact HP for the share lost", () => {
    const r = new LogReader(t, "fr");
    r.read("|switch|p1a: Garchomp|Garchomp, M|185/185");
    expect(r.read("|-damage|p1a: Garchomp|92/185|[from] item: Life Orb")?.text).toBe("Carchacrok perd 50 % de ses PV (Orbe Vie).");
  });
});
