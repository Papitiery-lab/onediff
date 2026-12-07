import type { Lang } from "@/i18n/format";
import { ABILITIES, ITEMS, MOVES, speciesByName, speciesName, toId } from "../dex";

/**
 * Pokémon Showdown's battle protocol ("|move|p1a: Garchomp|Earthquake|p2a: …") as short sentences in the visitor's
 * language. Lines that teach nothing (timers, team sheet buttons) are left out.
 */
export type LogEntry = { kind: "turn" | "move" | "ko" | "good" | "bad" | "info" | "end"; text: string; side: "p1" | "p2" | "" };
export type Translate = (key: string, values?: Record<string, string | number>) => string;

const STATUS = ["brn", "par", "slp", "psn", "tox", "frz"];
const STATS = ["atk", "def", "spa", "spd", "spe", "accuracy", "evasion"];
const MECHANICS = ["recoil", "confusion", "sandstorm", "hail", "snow", "drain", "flinch", "substitute", "taunt", "encore", "leechseed"];
const WEATHER: Record<string, string> = { raindance: "rain", primordialsea: "rain", sunnyday: "sun", desolateland: "sun", sandstorm: "sand", snowscape: "snow", hail: "snow" };

/** Keeps the HP share of each Pokémon between lines, to say how much a hit took. */
export class LogReader {
  private hp = new Map<string, number>();
  /** `meName`: the player's own name in the battle, when it can be told apart from the opponent's by it. */
  constructor(private t: Translate, private lang: Lang, private foeName = "1DIFF", private meName = "") {}

  private side(ident: string): "p1" | "p2" | "" {
    return ident.startsWith("p1") ? "p1" : ident.startsWith("p2") ? "p2" : "";
  }
  private key(ident: string) {
    return ident.replace(/^(p\d)[a-z]?:/, "$1:").trim();
  }
  private plain(ident: string) {
    const nick = ident.replace(/^p\d[a-z]?:\s*/, "");
    const sp = speciesByName(nick);
    return sp ? speciesName(sp, this.lang) : nick;
  }
  private mon(ident: string) {
    const name = this.plain(ident);
    return this.side(ident) === "p2" ? this.t("foeMon", { mon: name }) : name;
  }
  private move(name: string) {
    const m = MOVES[toId(name)];
    return m ? (this.lang === "fr" ? m.fr : m.name) : name;
  }
  private item(name: string) {
    const i = ITEMS[toId(name)];
    return i ? (this.lang === "fr" ? i.fr : i.name) : name;
  }
  private ability(name: string) {
    return this.lang === "fr" ? (ABILITIES[name]?.fr ?? name) : name;
  }
  /** "move: Tailwind", "item: Life Orb", "ability: Intimidate" or a bare name, in the visitor's language. */
  private effect(raw: string) {
    const [kind, name] = raw.includes(":") ? raw.split(":").map((s) => s.trim()) : ["", raw.trim()];
    if (kind === "item") return this.item(name);
    if (kind === "ability") return this.ability(name);
    return MOVES[toId(name)] ? this.move(name) : name;
  }
  private pct(cond: string) {
    if (!cond || cond.endsWith("fnt") || cond.startsWith("0")) return 0;
    const [a, b] = cond.split(" ")[0].split("/").map((x) => parseFloat(x));
    return b ? Math.max(1, Math.round((100 * a) / b)) : 0;
  }
  private from(args: string[]) {
    const f = args.find((a) => a.startsWith("[from]"));
    return f ? this.named(f.slice(6).trim()) : "";
  }
  /** An effect that may also be a status or a common mechanic ("psn", "Recoil", "confusion"). */
  private named(raw: string) {
    const id = toId(raw);
    if (STATUS.includes(id)) return this.t(`st.${id}`);
    if (MECHANICS.includes(id)) return this.t(`mech.${id}`);
    return this.effect(raw);
  }

  read(line: string): LogEntry | null {
    if (!line.startsWith("|")) return null;
    const [, cmd, ...a] = line.split("|");
    const t = this.t;
    const E = (kind: LogEntry["kind"], text: string, ident = ""): LogEntry => ({ kind, text, side: this.side(ident) });
    switch (cmd) {
      case "turn":
        return E("turn", t("turn", { n: a[0] }));
      case "switch":
      case "drag": {
        this.hp.set(this.key(a[0]), this.pct(a[2]));
        if (this.side(a[0]) === "p1") return E("info", t("switchInYou", { mon: this.plain(a[0]) }), a[0]);
        return E("info", t("switchIn", { player: this.foeName, mon: this.plain(a[0]) }), a[0]);
      }
      case "move":
        return E("move", t("move", { mon: this.mon(a[0]), move: this.move(a[1]) }), a[0]);
      case "-damage":
      case "-heal": {
        const k = this.key(a[0]);
        const now = this.pct(a[1]);
        const before = this.hp.get(k) ?? 100;
        this.hp.set(k, now);
        const diff = Math.abs(before - now);
        if (!diff) return null;
        const from = this.from(a);
        const key = cmd === "-damage" ? (from ? "damageFrom" : now ? "damage" : "damageAll") : from ? "healFrom" : "heal";
        return E(cmd === "-damage" ? "bad" : "good", t(key, { mon: this.mon(a[0]), pct: diff, from, left: now }), a[0]);
      }
      case "faint":
        this.hp.set(this.key(a[0]), 0);
        return E("ko", t("faint", { mon: this.mon(a[0]) }), a[0]);
      case "-supereffective":
        return E("good", t("superEffective"), a[0]);
      case "-resisted":
        return E("info", t("resisted"), a[0]);
      case "-immune":
        return E("info", t("immune", { mon: this.mon(a[0]) }), a[0]);
      case "-crit":
        return E("good", t("crit"), a[0]);
      case "-miss":
        return E("info", t("miss", { mon: this.mon(a[1] ?? a[0]) }), a[1] ?? a[0]);
      case "-fail":
        return E("info", t("fail"), a[0]);
      case "-status":
        return STATUS.includes(a[1]) ? E("bad", t("status", { mon: this.mon(a[0]), status: t(`st.${a[1]}`) }), a[0]) : null;
      case "-curestatus":
        return STATUS.includes(a[1]) ? E("good", t("cureStatus", { mon: this.mon(a[0]), status: t(`st.${a[1]}`) }), a[0]) : null;
      case "-boost":
      case "-unboost":
        return STATS.includes(a[1]) && a[2] !== "0" ? E("info", t(cmd === "-boost" ? "boost" : "unboost", { mon: this.mon(a[0]), stat: t(`stat.${a[1]}`), n: a[2] }), a[0]) : null;
      case "-weather": {
        if (a[1] === "[upkeep]") return null;
        const w = WEATHER[toId(a[0])];
        return w ? E("info", t("weather", { weather: t(`weatherName.${w}`) })) : a[0] === "none" ? E("info", t("weatherEnd")) : null;
      }
      case "-fieldstart":
        return E("info", t("fieldStart", { effect: this.effect(a[0]) }));
      case "-fieldend":
        return E("info", t("fieldEnd", { effect: this.effect(a[0]) }));
      case "-sidestart":
        return E("info", t("sideStart", { effect: this.effect(a[1]), player: a[0].startsWith("p1") ? t("you") : this.foeName }), a[0]);
      case "-sideend":
        return E("info", t("sideEnd", { effect: this.effect(a[1]), player: a[0].startsWith("p1") ? t("you") : this.foeName }), a[0]);
      case "-ability":
        return E("info", t("ability", { mon: this.mon(a[0]), ability: this.ability(a[1]) }), a[0]);
      case "-enditem":
        return E("info", t("endItem", { mon: this.mon(a[0]), item: this.item(a[1]) }), a[0]);
      case "-item":
        return E("info", t("item", { mon: this.mon(a[0]), item: this.item(a[1]) }), a[0]);
      case "-mega":
        return E("good", t("mega", { mon: this.mon(a[0]) }), a[0]);
      case "-singleturn":
      case "-activate": {
        const eff = toId(a[1] ?? "");
        if (["moveprotect", "protect", "movedetect", "detect", "movespikyshield", "movekingsshield", "movesilktrap", "moveburningbulwark", "movebanefulbunker"].includes(eff))
          return E("info", t("protect", { mon: this.mon(a[0]) }), a[0]);
        if (["movefollowme", "moveragepowder", "followme", "ragepowder"].includes(eff)) return E("info", t("redirect", { mon: this.mon(a[0]) }), a[0]);
        return null;
      }
      case "-hitcount":
        return E("info", t("hitCount", { n: a[1] }), a[0]);
      case "cant":
        return E("info", t("cant", { mon: this.mon(a[0]), reason: this.named(a[1]) }), a[0]);
      case "-start":
        return a[1] && /substitute|confusion|taunt|encore|leechseed/i.test(a[1]) ? E("info", t("start", { mon: this.mon(a[0]), effect: this.named(a[1].replace(/^move:\s*/, "")) }), a[0]) : null;
      case "win": {
        const mine = this.meName ? a[0] === this.meName : a[0] !== this.foeName;
        return E("end", mine ? t("winYou") : t("winFoe", { name: a[0] }));
      }
      case "forfeit":
        return E("end", a[0] === "p1" ? t("forfeitYou") : t("forfeitFoe", { name: this.foeName }), a[0]);
      case "tie":
        return E("end", t("tie"));
      default:
        return null;
    }
  }
}
