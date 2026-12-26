import type { GameNav } from "@/components/common/game-tabs";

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
      links: [{ href: "/dofus/suivi", label: "dofusTracker", desc: "dofusTrackerDesc" }],
    },
    {
      label: "learn",
      href: "/dofus/encyclopedie",
      icon: "learn",
      links: [
        { href: "/dofus/encyclopedie", label: "encyclopedia", desc: "dofusEncDesc", match: ["/dofus/encyclopedie/objets", "/dofus/encyclopedie/panoplies", "/dofus/encyclopedie/classes"] },
        { href: "/dofus/videos", label: "videos", desc: "videosDesc" },
      ],
    },
    {
      label: "builds",
      href: "/dofus/constructeur",
      icon: "builds",
      links: [
        { href: "/dofus/constructeur", label: "dofusBuilder", desc: "dofusBuilderDesc" },
        { href: "/dofus/builds", label: "dofusMyBuilds", desc: "dofusMyBuildsDesc" },
      ],
    },
  ],
};
