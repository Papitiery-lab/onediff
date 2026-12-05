import { Link } from "@/i18n/navigation";
import type { BuildOrder } from "@/games/aoe4/aoe4guides/types";
import { buildUrl } from "@/games/aoe4/aoe4guides/client";
import { strategyLabel } from "@/games/aoe4/aoe4guides/civs";
import type { BuildComparison } from "@/games/aoe4/analysis/build-compare";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const tone = (diff: number, tolerance: number) =>
  diff <= -tolerance ? "text-danger" : diff >= tolerance ? "text-success" : "text-muted-foreground";

/** The player's game next to a reference build order from aoe4guides. */
export function BuildComparisonSection({
  comparison,
  build,
  choices,
  hrefFor,
}: {
  comparison: BuildComparison;
  build: BuildOrder;
  choices: BuildOrder[];
  hrefFor: (buildId: string) => string;
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Comparaison avec un build</h2>
      <p className="font-medium">{comparison.verdict}</p>

      {choices.length > 1 && (
        <nav aria-label="Build de référence" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1">
          {choices.map((b) => {
            const active = b.id === build.id;
            return (
              <Link
                key={b.id}
                href={hrefFor(b.id)}
                scroll={false}
                aria-current={active ? "page" : undefined}
                title={b.title}
                className={cn(
                  "max-w-56 shrink-0 truncate border px-3 py-2 text-sm",
                  active ? "border-brand bg-brand/10 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {b.title}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        {comparison.ages.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">Passages d&apos;âge</h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Âge</TableHead>
                  <TableHead className="text-right">Build</TableHead>
                  <TableHead className="text-right">Toi</TableHead>
                  <TableHead className="text-right">Écart</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {comparison.ages.map((a) => (
                  <TableRow key={a.age}>
                    <TableCell>{a.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.reference === null ? "—" : mmss(a.reference)}</TableCell>
                    <TableCell className="text-right tabular-nums">{a.mine === null ? "pas atteint" : mmss(a.mine)}</TableCell>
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
            <h3 className="text-sm font-medium text-muted-foreground">Villageois, minute par minute</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Minute</TableHead>
                    {comparison.minutes.map((m) => (
                      <TableHead key={m.minute} className="text-right">
                        {m.minute}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell className="text-muted-foreground">Build</TableCell>
                    {comparison.minutes.map((m) => (
                      <TableCell key={m.minute} className="text-right tabular-nums">
                        {m.reference}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-muted-foreground">Toi</TableCell>
                    {comparison.minutes.map((m) => (
                      <TableCell key={m.minute} className="text-right font-medium tabular-nums">
                        {m.mine}
                      </TableCell>
                    ))}
                  </TableRow>
                  <TableRow>
                    <TableCell className="text-muted-foreground">Écart</TableCell>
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

      <p className="text-xs text-muted-foreground">
        Build de référence :{" "}
        <a href={buildUrl(build.id)} className="text-brand-text hover:underline">
          {build.title}
        </a>
        {build.author ? ` par ${build.author}` : ""}
        {build.strategy ? ` (${strategyLabel(build.strategy)})` : ""}, sur aoe4guides.com. Quand une étape du build n&apos;a
        pas d&apos;heure, elle est estimée d&apos;après le nombre de villageois. Les villageois morts ne sont pas déduits :
        aoe4world ne les donne pas.
      </p>
    </section>
  );
}
