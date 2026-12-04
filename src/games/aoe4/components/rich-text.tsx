import { Fragment } from "react";
import { parseRichText } from "@/games/aoe4/aoe4guides/rich-text";

/** Renders an aoe4guides step description safely (text, line breaks, game icons). */
export function RichText({ html }: { html?: string }) {
  return (
    <>
      {parseRichText(html).map((t, i) =>
        t.kind === "text" ? (
          <Fragment key={i}>{t.text}</Fragment>
        ) : t.kind === "br" ? (
          <br key={i} />
        ) : (
          // Small game icons served by aoe4guides; next/image would add nothing at 24 px.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={t.src}
            alt={t.alt}
            title={t.alt}
            width={24}
            height={24}
            loading="lazy"
            className="mx-0.5 inline-block size-6 align-middle"
          />
        ),
      )}
    </>
  );
}

export function SourceCredit({ href = "https://aoe4guides.com", label = "aoe4guides.com" }: { href?: string; label?: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      Source :{" "}
      <a href={href} className="text-brand-text underline-offset-2 hover:underline">
        {label}
      </a>
      , build orders écrits par la communauté.
    </p>
  );
}
