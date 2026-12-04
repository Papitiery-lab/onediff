/**
 * Wrapper kept for the pages that use it. Content shows at once: no fade-in on load or on scroll,
 * which made the site feel generated (1DIFF direction, Dec 2026).
 */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
