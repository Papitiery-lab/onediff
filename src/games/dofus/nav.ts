import type { GameNav } from "@/components/common/game-tabs";
import { DOFUS_GALLERY } from "@/core/site/features";
import patchVersions from "./data/patch-versions.json";

/** Dofus PvP tabs. Labels and descriptions are keys of the "Nav" messages. */
export const DOFUS_NAV: GameNav = {
  game: "Dofus PvP",
  short: "Dofus",
  colorClass: "text-brand-text",
  tabs: [
    { label: "home", href: "/dofus", exact: true, icon: "home" },
    {
      label: "myProfile",
      href: "/dofus/suivi",
      icon: "me",
      links: [{ href: "/dofus/suivi", since: "2026-12-26", label: "dofusTracker", desc: "dofusTrackerDesc" }],
    },
    {
      label: "learn",
      href: "/dofus/encyclopedie",
      icon: "learn",
      links: [
        { href: "/dofus/encyclopedie", since: "2026-12-26", label: "encyclopedia", desc: "dofusEncDesc", match: ["/dofus/encyclopedie/objets", "/dofus/encyclopedie/panoplies", "/dofus/encyclopedie/classes"] },
        // The page has something to show from the first game update our snapshots have seen.
        ...((patchVersions as string[]).length ? [{ href: "/dofus/patchs", label: "patches", desc: "dofusPatchesDesc" }] : []),
        { href: "/dofus/videos", label: "videos", desc: "videosDesc" },
      ],
    },
    {
      label: "builds",
      href: "/dofus/la-forge",
      icon: "builds",
      links: [
        { href: "/dofus/la-forge", since: "2026-12-27", label: "dofusSolver", desc: "dofusSolverDesc" },
        { href: "/dofus/builds", since: "2026-12-26", label: "dofusMyBuilds", desc: "dofusMyBuildsDesc" },
        { href: "/dofus/builds-videos", since: "2026-12-30", label: "dofusVideoBuilds", desc: "dofusVideoBuildsDesc" },
        ...(DOFUS_GALLERY ? [{ href: "/dofus/galerie", since: "2026-12-27", label: "dofusGallery", desc: "dofusGalleryDesc" }] : []),
        { href: "/dofus/comparer", since: "2026-12-27", label: "dofusCompare", desc: "dofusCompareDesc" },
        { href: "/dofus/atelier", since: "2026-12-27", label: "dofusCraft", desc: "dofusCraftDesc" },
      ],
    },
    {
      // Where the other games have Tools (Martin, 28/12): Dofus has two things to try, not a list of tools.
      label: "train",
      as: "tools",
      href: "/dofus/poutch",
      icon: "train",
      links: [
        { href: "/dofus/poutch", since: "2026-12-27", label: "dofusPoutch", desc: "dofusPoutchDesc" },
        { href: "/dofus/quelle-classe", since: "2026-12-28", label: "dofusClassMatch", desc: "dofusClassMatchDesc" },
      ],
    },
    { label: "competition", href: "/dofus/esport", icon: "competition", links: [{ href: "/dofus/esport", since: "2026-12-28", label: "competition", desc: "dofusEsportDesc" }] },
  ],
};
