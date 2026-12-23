"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { foldText, fuzzyRank } from "@/lib/fuzzy";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** `href`: picking the option opens this page (a list of builds, for instance). */
export type ComboOption = { value: string; label: string; detail?: string; icon?: string; aliases?: string[]; href?: string };

/**
 * A field that lists its options under it and filters them as you type, forgiving typos.
 * Same look as `Autocomplete`, but the options are already on the page (civilizations, units, tree items).
 *
 * - With `name`: replaces a `<select>` inside a form. The picked option's value goes in a hidden field;
 *   `submitOnPick` sends the form right away (filters).
 * - With `onPick` / `onQuery`: a search box driven by its parent (the tech tree).
 */
export function LocalCombobox({
  options,
  label,
  placeholder,
  name,
  defaultValue,
  submitOnPick = false,
  query: controlled,
  onQuery,
  onPick,
  className,
  inputClassName,
  flags = false,
}: {
  options: ComboOption[];
  label: string;
  placeholder?: string;
  name?: string;
  defaultValue?: string;
  submitOnPick?: boolean;
  query?: string;
  onQuery?: (q: string) => void;
  onPick?: (o: ComboOption) => void;
  className?: string;
  inputClassName?: string;
  /** Icons are civilization flags (3:2), shown in the list and in front of the picked value. */
  flags?: boolean;
}) {
  const t = useTranslations("Autocomplete");
  const router = useRouter();
  const id = useId();
  const initial = options.find((o) => o.value === defaultValue);
  const [value, setValue] = useState(initial?.value ?? "");
  const [own, setOwn] = useState(initial?.label ?? "");
  const text = controlled ?? own;
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLInputElement>(null);

  // Just focused on a picked value: show every option, like a select. Typing filters them.
  const hits = useMemo(() => {
    const q = text.trim();
    if (!typed || !q) return options;
    return fuzzyRank(q, options, (o) => [o.label, ...(o.aliases ?? [])], (o) => o.label, 40);
  }, [options, text, typed]);

  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (box.current?.contains(e.target as Node)) return;
      setOpen(false);
      // Leaving a select-like field without a pick puts the picked label back.
      if (name) setOwn(options.find((o) => o.value === value)?.label ?? "");
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [name, options, value]);

  const setText = (q: string) => (onQuery ? onQuery(q) : setOwn(q));

  const choose = (o: ComboOption) => {
    setOpen(false);
    setTyped(false);
    setActive(-1);
    if (name) {
      setValue(o.value);
      setOwn(o.label);
      if (hidden.current) hidden.current.value = o.value;
      if (submitOnPick) hidden.current?.form?.requestSubmit();
    }
    onPick?.(o);
    if (o.href) router.push(o.href);
  };

  const shown = open && hits.length > 0;
  const pickedIcon = name && !typed ? options.find((o) => o.value === value)?.icon : undefined;
  return (
    <div ref={box} className={cn("relative", className)}>
      {name && <input ref={hidden} type="hidden" name={name} value={value} />}
      {pickedIcon && (
        // eslint-disable-next-line @next/next/no-img-element -- tiny static icon
        <img src={pickedIcon} alt="" width={24} height={16} className={cn("pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 rounded-sm object-cover", flags ? "h-4 w-6" : "size-5")} />
      )}
      <input
        type="text"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setTyped(true);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={(e) => {
          setOpen(true);
          if (name) e.currentTarget.select();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, hits.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") setOpen(false);
          else if (e.key === "Enter") {
            const h = hits[active] ?? (typed && text.trim() ? hits[0] : undefined);
            if (h) {
              e.preventDefault();
              choose(h);
            } else if (name) e.preventDefault();
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={id}
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        className={cn("w-full focus:border-info", name && "pr-8", inputClassName, pickedIcon && "pl-11")}
      />
      {name && <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />}
      {open && (
        <ul
          id={id}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-[var(--z-popover)] mt-1.5 max-h-80 min-w-56 animate-in overflow-auto rounded-xl border border-info/25 bg-info-surface p-1 text-left text-sm shadow-[0_18px_48px_rgb(0_0_0/0.3)] fade-in slide-in-from-top-1 duration-150"
        >
          {hits.length === 0 ? (
            <li className="px-3 py-2.5 text-muted-foreground">{t("empty", { query: text.trim() })}</li>
          ) : (
            hits.map((o, i) => (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active || foldText(o.value) === foldText(value)}
                onMouseEnter={() => setActive(i)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  choose(o);
                }}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors",
                  i === active && "bg-info/15 shadow-[inset_3px_0_0_var(--info)]",
                  o.value === value && i !== active && "text-info-text",
                )}
              >
                {o.icon && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.icon} alt="" width={24} height={flags ? 16 : 24} className={cn("shrink-0 rounded", flags ? "h-4 w-6 object-cover" : "size-6")} />
                )}
                <span className="min-w-0 flex-1 truncate font-medium">{o.label}</span>
                {o.detail && <span className="shrink-0 text-xs text-muted-foreground">{o.detail}</span>}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
