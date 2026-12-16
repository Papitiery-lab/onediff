import { PAGE_ROUTES } from "@/components/common/page-routes";

/** True when an address has a page of its own: /aoe4/joueurs or /dow4/encyclopedie/batiment have none, so they must not be links (404). */
const PATTERNS = PAGE_ROUTES.map((r) => r.split("/").filter(Boolean));
export const hasPage = (path: string) => {
  const segs = path.split("/").filter(Boolean);
  return PATTERNS.some((pat) => {
    for (let i = 0; i < pat.length; i++) {
      const p = pat[i];
      if (p.startsWith("[[...") || p.startsWith("[...")) return segs.length > i || p.startsWith("[[");
      if (i >= segs.length) return false;
      if (!p.startsWith("[") && p !== segs[i]) return false;
    }
    return pat.length === segs.length;
  });
};
