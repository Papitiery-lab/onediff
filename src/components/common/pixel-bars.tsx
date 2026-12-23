/**
 * Pixel-art rectangles of one colour as a single path. A badge drawn rectangle by rectangle costs about a hundred bytes
 * per pixel row, twice (HTML and page data): My progress carried 2,800 of them. Same pixels, same paint order.
 */
export function PixelBars({ fill, bars }: { fill: string; /** [x, y, width, height = 1] */ bars: (readonly [number, number, number, number?])[] }) {
  if (bars.length === 0) return null;
  return <path fill={fill} d={bars.map(([x, y, w, h = 1]) => `M${x} ${y}h${w}v${h}h${-w}z`).join("")} />;
}
