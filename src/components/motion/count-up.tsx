const FORMATS = {
  int: (n: number) => Math.round(n).toString(),
  time: (n: number) => `${Math.floor(n / 60)} min ${String(Math.round(n % 60)).padStart(2, "0")}`,
};

/** Formatted number, shown at once (the counting animation was dropped with the 1DIFF direction). */
export function CountUp({ value, as = "int" }: { value: number; as?: keyof typeof FORMATS }) {
  return <span>{FORMATS[as](value)}</span>;
}
