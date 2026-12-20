/** Forever characters have a first name and a surname; Blizzard's slug is "name-surname". Display name with its surname. */
export function foreverFullName(name: string, slug: string): string {
  const first = name.toLowerCase();
  const rest = slug.toLowerCase().startsWith(`${first}-`) ? slug.slice(first.length + 1) : "";
  if (!rest) return name;
  const surname = rest.split("-").map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
  return `${name} ${surname}`;
}
