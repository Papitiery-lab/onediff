/** Small flag of a country from its two-letter code (emoji flags show as two letters on Windows). */
export function CountryFlag({ code, className }: { code: string | null | undefined; className?: string }) {
  if (!code || !/^[a-z]{2}$/i.test(code)) return null;
  const cc = code.toLowerCase();
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static flag from a public CDN
    <img
      src={`https://flagcdn.com/w40/${cc}.png`}
      srcSet={`https://flagcdn.com/w80/${cc}.png 2x`}
      width={20}
      height={15}
      alt={cc.toUpperCase()}
      loading="lazy"
      className={className ?? "inline-block h-[15px] w-5 shrink-0 rounded-[2px] object-cover"}
    />
  );
}
