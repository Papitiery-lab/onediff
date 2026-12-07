import type { Lang } from "./format";

/**
 * Language of the texts that the game analysis writes (insights, verdict, coach…).
 * The analysis functions are synchronous, so a consumer calls `setAnalysisLang(lang)` right before
 * computing (in the same synchronous stretch, with no await between), and every `tl(fr, en)` in the analysis answers in that language. Default: French,
 * which is also what the stored digests and the tests expect.
 */
let current: Lang = "fr";
export const setAnalysisLang = (lang: string | undefined) => {
  current = lang === "en" ? "en" : "fr";
  // Valid for the synchronous stretch that follows only: after the next await, back to French, so
  // that one request's language never leaks into another's (or into stored digests).
  if (current === "en") queueMicrotask(() => (current = "fr"));
};
export const analysisLang = (): Lang => current;
/** French text, with its English version: picks the one of the current analysis language. */
export const tl = (fr: string, en: string): string => (current === "en" ? en : fr);

/**
 * A module-level table of texts that must follow the analysis language: built again at each access
 * (a plain constant would freeze the language it was imported in).
 */
export const lz = <T extends object>(build: () => T): T =>
  new Proxy({} as T, {
    get: (_, k) => {
      const o = build();
      const v = Reflect.get(o, k);
      return typeof v === "function" ? v.bind(o) : v;
    },
    has: (_, k) => k in build(),
    ownKeys: () => Reflect.ownKeys(build()),
    getOwnPropertyDescriptor: (_, k) => {
      const d = Reflect.getOwnPropertyDescriptor(build(), k);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
