import { Link } from "@/i18n/navigation";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import { buildUrl } from "@/games/aoe4/aoe4guides/client";
import { strategyLabel } from "@/games/aoe4/aoe4guides/civs";
import type { BuildComparison } from "@/games/aoe4/analysis/build-compare";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { BuildSideBySide, type SideBySideData } from "@/games/aoe4/components/build-side-by-side";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "@/i18n/format";

/** Section title, same look as the page's other h2. */
function H2Like({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-lg font-semibold">
      {children}
    </h2>
  );
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const tone = (diff: number, tolerance: number) =>
  diff <= -tolerance ? "text-danger" : diff >= tolerance ? "text-success" : "text-muted-foreground";

export type ComparePlayer = { profileId: number; name: string; civ: string; viewer: boolean };

/**
 * One player's game next to a reference build order from aoe4guides. First pick the
 * player (the viewer by default), then the build: the closest to the game comes first.
 */
export function BuildComparisonSection({
  comparison,
  build,
  choices,
  closestId,
  sideBySide,
  players,
  subject,
  hrefFor,
}: {
  comparison: BuildComparison | null;
  build: BuildOrder | null;
  choices: BuildOrder[];
  /** The build whose Feudal time is the closest to the game's. */
  closestId?: string | null;
  sideBySide?: SideBySideData | null;
  players: ComparePlayer[];
  subject: ComparePlayer;
  hrefFor: (profileId: number, buildId?: string) => string;
}) {
  const tx = useTranslations("Aoe4BuildCompare");
  const lang = useLocale();
  const chip = (active: boolean) =>
    cn(
      "min-w-0 shrink-0 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
      active ? "border-info bg-info/10 text-foreground" : "border-border text-muted-foreground hover:border-info hover:text-foreground",
    );
  return (
    <section className="space-y-4">
      <H2Like>{tx("compareToABuild")}</H2Like>

      <div className="space-y-2">
        <p className="text-sm font-medium">{tx("1ThePlayer")}</p>
        <nav aria-label={tx("comparedPlayer")} className="flex flex-wrap gap-2">
          {players.map((p) => (
            <Link key={p.profileId} href={hrefFor(p.profileId)} scroll={false} aria-current={p.profileId === subject.profileId ? "true" : undefined} className={chip(p.profileId === subject.profileId)}>
              <span className="block font-medium">{p.viewer ? `${p.name} (${pick(lang, "toi", "you")})` : p.name}</span>
              <span className="block text-xs">{p.civ}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">
          {tx("2TheReferenceBuild")}{" "}{subject.civ}{tx("on")}{" "}
          <a href="https://aoe4guides.com" className="text-brand-text hover:underline">
            aoe4guides.com
          </a>
        </p>
        {choices.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {tx("noComparableBuildForThis")}{" "}
            <Link href="/aoe4/builds" className="underline hover:text-foreground">
              {tx("seeTheBuilds")}</Link>
          </p>
        ) : (
          <nav aria-label={tx("referenceBuild")} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {choices.map((b) => {
              const active = b.id === build?.id;
              const feudal = b.ageTimings?.feudal?.t;
              return (
                <Link key={b.id} href={hrefFor(subject.profileId, b.id)} scroll={false} aria-current={active ? "true" : undefined} className={chip(active)}>
                  <span className="block truncate font-medium" title={b.title}>
                    {b.title}
                  </span>
                  <span className="block text-xs">
                    {[(b.creatorName || b.author) && `${pick(lang, "par", "by")} ${b.creatorName || b.author}`, b.strategy && strategyLabel(b.strategy), feudal && `${pick(lang, "Féodal", "Feudal")} ${mmss(feudal)}`].filter(Boolean).join(" · ")}
                    {b.id === closestId ? pick(lang, " · le plus proche de la partie", " · closest to the game") : ""}
                  </span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      {build && comparison && (
        <div className="space-y-4 rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            {subject.name} {tx("comparedTo")}{" "}
            <a href={buildUrl(build.id)} className="text-brand-text hover:underline">
              {build.title}
            </a>
          </p>
          <p className="font-medium">{comparison.verdict}</p>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        {comparison.ages.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">{tx("ageUps")}</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tx("age")}</TableHead>
                  <TableHead className="text-right">{tx("build")}</TableHead>
                  <TableHead className="text-right">{subject.viewer ? pick(lang, "Toi", "You") : subject.name}</TableHead>
                  <TableHead className="text-right">{tx("gap")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {comparison.ages.map((a) => (
                  <TableRow key={a.age}>
                    <TableCell>{a.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.reference === null ? "—" : mmss(a.reference)}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.mine === null ? pick(lang, "pas atteint", "not reached") : mmss(a.mine)}</TableCell>
                    <TableCell className={cn("text-right tabular-nums", a.diff !== null && tone(-a.diff, 10))}>
                      {a.diff === null ? "—" : `${a.diff > 0 ? "+" : "−"}${mmss(Math.abs(a.diff))}`}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {comparison.minutes.length > 0 && (
          <div className="min-w-0 space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">{tx("villagersMinuteByMinute")}</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{tx("minute")}</TableHead>
                    {comparison.minutes.map((m) => (
                      <TableHead key={m.minute} className="text-right">
                        {m.minute}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="text-muted-foreground">{tx("build")}</TableCell>
                    {comparison.minutes.map((m) => (
                      <TableCell key={m.minute} className="text-right tabular-nums">
                        {m.reference}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-muted-foreground">{subject.viewer ? pick(lang, "Toi", "You") : subject.name}</TableCell>
                    {comparison.minutes.map((m) => (
                      <TableCell key={m.minute} className="text-right font-medium tabular-nums">
                        {m.mine}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-muted-foreground">{tx("gap")}</TableCell>
                    {comparison.minutes.map((m) => (
                      <TableCell key={m.minute} className={cn("text-right tabular-nums", tone(m.diff, 2))}>
                        {signed(m.diff)}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>

        {sideBySide && (
          <BuildSideBySide data={sideBySide} playerLabel={subject.viewer ? pick(lang, "Ton build", "Your build") : subject.name} buildLabel={build.title} />
        )}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        {build && (
          <>
            {tx("referenceBuild2")}{" "}
        <a href={buildUrl(build.id)} className="text-brand-text hover:underline">
          {build.title}
        </a>
        {build.author ? ` ${pick(lang, "par", "by")} ${build.author}` : ""}
        {build.strategy ? ` (${strategyLabel(build.strategy)})` : ""}{tx("onAoe4guidesComWhenA")}</>
        )}
      </p>
    </section>
  );
}
