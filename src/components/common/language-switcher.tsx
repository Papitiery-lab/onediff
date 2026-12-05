"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

/** Tiny flags drawn in SVG: emoji flags don't show on Windows. */
function Flag({ locale }: { locale: Locale }) {
  if (locale === "fr")
    return (
      <svg viewBox="0 0 3 2" className="h-3.5 w-5 border border-foreground/20" aria-hidden>
        <rect width="1" height="2" fill="#002654" />
        <rect x="1" width="1" height="2" fill="#fff" />
        <rect x="2" width="1" height="2" fill="#ce1126" />
      </svg>
    );
  return (
    <svg viewBox="0 0 60 30" className="h-3.5 w-5 border border-foreground/20" aria-hidden>
      <clipPath id="uk-flag-clip">
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#uk-flag-clip)" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

/**
 * Header flag: shows the current language (Martin, 05/12) and switches to the other one, on the same page.
 * next-intl remembers the choice in the NEXT_LOCALE cookie, so the next visit opens in it.
 */
export function LanguageSwitcher() {
  const t = useTranslations("LanguageSwitcher");
  const locale = useLocale() as Locale;
  const target: Locale = locale === "fr" ? "en" : "fr";
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-label={t("label")}
      title={t("label")}
      disabled={pending}
      onClick={() => {
        // Same page in the other language, filters and tabs (?mode=…) included. Read at click
        // time so the header stays prerendered.
        const { pathname, search, hash } = window.location;
        const prefix = routing.locales.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
        const path = (prefix ? pathname.slice(prefix.length + 1) : pathname) || "/";
        const href = `${path}${search}${hash}`;
        startTransition(() => router.replace(href, { locale: target, scroll: false }));
      }}
      className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-1.5 sm:px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60"
    >
      <Flag locale={locale} />
      <span className="hidden sm:inline">{t("short")}</span>
    </button>
  );
}
