// Addresses only, with no server code: client components (the build editor) read them too.

/** aoe4guides.com: the builds and their own step icons. */
export const SITE = "https://aoe4guides.com";
/** Where the game pictures placed by the 1DIFF build editor live. */
export const DATA_IMAGES = "https://data.aoe4world.com/images";

/** A picture path a build of the editor may hold: a game picture of data.aoe4world, or a resource or age picture of aoe4guides ("guides/…"). */
export const ICON_PATH = /^(?:guides\/(?:resource|age)\/[a-z0-9_]+\.webp|[a-z]+\/[a-z0-9-]+\.(?:png|webp))$/;
export const iconUrl = (path: string) => (path.startsWith("guides/") ? `${SITE}/assets/pictures/${path.slice(7)}` : `${DATA_IMAGES}/${path}`);
