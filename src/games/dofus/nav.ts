import type { GameNav } from "@/components/common/game-tabs";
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
      href: "/dofus/constructeur",
      icon: "builds",
      links: [
        { href: "/dofus/constructeur", since: "2026-12-26", label: "dofusBuilder", desc: "dofusBuilderDesc" },
        { href: "/dofus/comparer", since: "2026-12-27", label: "dofusCompare", desc: "dofusCompareDesc" },
        { href: "/dofus/galerie", since: "2026-12-27", label: "dofusGallery", desc: "dofusGalleryDesc" },
        { href: "/dofus/la-forge", since: "2026-12-27", label: "dofusSolver", desc: "dofusSolverDesc" },
        { href: "/dofus/poutch", since: "2026-12-27", label: "dofusPoutch", desc: "dofusPoutchDesc" },
        { href: "/dofus/builds", since: "2026-12-26", label: "dofusMyBuilds", desc: "dofusMyBuildsDesc" },
      ],
    },
  ],
};
