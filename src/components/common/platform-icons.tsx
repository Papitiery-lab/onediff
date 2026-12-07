/** Logos of the two replay platforms, in their brand colours. */
export function TwitchLogo({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="#9146FF">
      <path d="M4.3 3 3 6.5v13h4.6V22h2.6l2.5-2.5h3.8L21 14.7V3H4.3Zm14.9 10.7-3 3h-4.6l-2.5 2.5v-2.5H6.9V4.8h12.3v8.9ZM16 7.6h-1.8v5H16v-5Zm-4.7 0H9.5v5h1.8v-5Z" />
    </svg>
  );
}

export function YouTubeLogo({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path fill="#FF0033" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.900.5A3 3 0 0 0 1 7.200C.5 9.100.5 12 .5 12s0 2.900.5 4.800a3 3 0 0 0 2.100 2.100c1.900.5 8.900.5 8.900.5s7 0 8.900-.5a3 3 0 0 0 2.100-2.100c.5-1.900.5-4.800.5-4.800s0-2.900-.5-4.800Z" />
      <path fill="#fff" d="m9.800 15.200 5.800-3.200-5.800-3.200v6.400Z" />
    </svg>
  );
}
