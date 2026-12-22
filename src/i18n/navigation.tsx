import type { ComponentProps } from "react";
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

const nav = createNavigation(routing);

/**
 * Locale-aware Link, redirect, usePathname and useRouter: links stay in the visitor's language.
 *
 * Link no longer prefetches by itself: a page like /aoe4 has ~60 links, and each one made the browser ask the server for its
 * page as soon as it was on screen (45 requests in 8 s on /aoe4/progression, measured 22/12). Together with the scripts and images
 * that tripped the Cloudflare rate limit (error 1015) for real visitors and made the server render pages nobody opens.
 * The menus still load their pages when the pointer comes near (router.prefetch in game-tabs and game-switcher); pass prefetch to
 * a Link that must be instant.
 */
export function Link({ prefetch = false, ...props }: ComponentProps<typeof nav.Link>) {
  return <nav.Link prefetch={prefetch} {...props} />;
}

export const { redirect, usePathname, useRouter, getPathname } = nav;
