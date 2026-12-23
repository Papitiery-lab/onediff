"use client";

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type KeyboardEvent, type Ref } from "react";
import { iconUrl } from "@/games/aoe4/aoe4guides/hosts";
import { cn } from "@/lib/utils";

const TOKEN = /(\{[^{}\n]{1,80}\})/;

/** A step's text cut into words and pictures: `{Name}` is a picture when the build knows that name, plain text otherwise. */
export function splitTokens(text: string, icons: Record<string, string>): ({ text: string } | { name: string; path: string })[] {
  const out: ({ text: string } | { name: string; path: string })[] = [];
  for (const part of text.split(TOKEN)) {
    if (!part) continue;
    const name = part.startsWith("{") && part.endsWith("}") ? part.slice(1, -1) : "";
    const path = name ? icons[name] : undefined;
    const last = out[out.length - 1];
    if (path) out.push({ name, path });
    else if (last && "text" in last) last.text += part;
    else out.push({ text: part });
  }
  return out;
}

const isPicture = (n: Node): n is HTMLImageElement => n.nodeName === "IMG" && !!(n as HTMLElement).dataset.token;
const isPad = (n: Node) => n.nodeName === "BR" && (n as HTMLElement).dataset.pad === "1";
const isBlock = (n: Node) => n.nodeName === "DIV" || n.nodeName === "P";

/** The saved text of what the field shows: a picture is `{Name}`, a line break is "\n". Stops at `until` (a node and an offset in it) when given. */
function read(root: Node, until?: { node: Node; offset: number }): string {
  let out = "";
  let done = false;
  const walk = (n: Node) => {
    if (done) return;
    if (until && n === until.node && n.nodeType === Node.TEXT_NODE) {
      out += (n.textContent ?? "").slice(0, until.offset);
      done = true;
      return;
    }
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? "";
    else if (isPicture(n)) out += `{${n.dataset.token}}`;
    else if (isPad(n)) return;
    else if (n.nodeName === "BR") out += "\n";
    else {
      // A block the browser made for a new line.
      if (n !== root && isBlock(n) && out && !out.endsWith("\n")) out += "\n";
      const kids = [...n.childNodes];
      for (let i = 0; i < kids.length; i++) {
        if (until && n === until.node && i === until.offset) {
          done = true;
          return;
        }
        walk(kids[i]);
        if (done) return;
      }
      if (until && n === until.node) done = true;
    }
  };
  walk(root);
  return out;
}

/** Whether the field holds only what we put there: text, pictures and the closing line break. */
const tidy = (root: HTMLElement, icons: Record<string, string>) =>
  [...root.childNodes].every((n) => (n.nodeType === Node.TEXT_NODE ? !splitTokens(n.textContent ?? "", icons).some((p) => "name" in p) : isPicture(n) || isPad(n)));

function build(root: HTMLElement, text: string, icons: Record<string, string>) {
  root.textContent = "";
  for (const part of splitTokens(text, icons)) {
    if ("text" in part) root.append(document.createTextNode(part.text));
    else {
      const img = document.createElement("img");
      img.src = iconUrl(part.path);
      img.alt = part.name;
      img.title = part.name;
      img.dataset.token = part.name;
      img.width = 24;
      img.height = 24;
      img.draggable = false;
      img.className = "mx-0.5 inline-block size-6 select-all align-middle";
      root.append(img);
    }
  }
  // A last empty line shows only when something closes it.
  if (text.endsWith("\n")) {
    const br = document.createElement("br");
    br.dataset.pad = "1";
    root.append(br);
  }
}

function place(root: HTMLElement, offset: number) {
  const range = document.createRange();
  let left = offset;
  let set = false;
  for (const n of [...root.childNodes]) {
    if (isPad(n)) break;
    const len = n.nodeType === Node.TEXT_NODE ? (n.textContent ?? "").length : `{${(n as HTMLElement).dataset.token}}`.length;
    if (n.nodeType === Node.TEXT_NODE && left <= len) {
      range.setStart(n, left);
      set = true;
      break;
    }
    if (n.nodeType !== Node.TEXT_NODE && left < len) {
      range.setStartAfter(n);
      set = true;
      break;
    }
    left -= len;
  }
  if (!set) {
    const last = [...root.childNodes].filter((n) => !isPad(n)).pop();
    if (last) range.setStartAfter(last);
    else range.setStart(root, 0);
  }
  range.collapse(true);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

/** The selection inside the field, as offsets in the saved text; null when the selection is elsewhere. */
function selectionIn(root: HTMLElement) {
  const sel = window.getSelection();
  if (!sel?.rangeCount || !root.contains(sel.anchorNode)) return null;
  const r = sel.getRangeAt(0);
  return { start: read(root, { node: r.startContainer, offset: r.startOffset }).length, end: read(root, { node: r.endContainer, offset: r.endOffset }).length };
}

export type StepTextHandle = { /** Where the caret was last seen, in the saved text. */ caret: () => { start: number; end: number }; focusAt: (offset: number) => void; /** Sets where the next picture goes, without taking the focus. */ remember: (offset: number) => void };

/**
 * A step's text with its pictures in the line (Martin, 23/12: the `{Name}` words and a second line of pictures under them
 * were unreadable). What is saved does not change: a picture is still `{Name}` in the text. A picture is removed like a
 * letter, shows its name on hover, and copies as `{Name}` so a paste here or in another step brings it back.
 */
export function StepText({ value, icons, onChange, onKeyDown, maxLength, label, placeholder, className, handle }: {
  value: string; icons: Record<string, string>; onChange: (text: string) => void; onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void; maxLength: number; label: string; placeholder: string; className?: string; handle?: Ref<StepTextHandle>;
}) {
  const el = useRef<HTMLDivElement>(null);
  const caret = useRef({ start: value.length, end: value.length });
  const live = useRef({ value, icons, onChange, maxLength });
  useEffect(() => {
    live.current = { value, icons, onChange, maxLength };
  });

  const offsets = () => (el.current ? selectionIn(el.current) : null);
  const remember = () => {
    const o = offsets();
    if (o) caret.current = o;
  };

  // The field follows the saved text: rebuilt when they differ (a picture picked, an import, a line moved).
  useLayoutEffect(() => {
    const root = el.current;
    if (!root) return;
    if (read(root) === value && tidy(root, icons)) return;
    const had = document.activeElement === root ? offsets() : null;
    build(root, value, icons);
    if (had) place(root, Math.min(had.start, value.length));
  }, [value, icons]);

  useEffect(() => {
    const root = el.current;
    if (!root) return;
    /** Replaces the selection by `text` in the saved text, then puts the caret after it. */
    const put = (text: string) => {
      const { value: v, onChange: change, maxLength: max } = live.current;
      const at = selectionIn(root) ?? caret.current;
      const room = Math.max(0, max - (v.length - (at.end - at.start)));
      const add = text.slice(0, room);
      const next = v.slice(0, at.start) + add + v.slice(at.end);
      build(root, next, live.current.icons);
      place(root, at.start + add.length);
      caret.current = { start: at.start + add.length, end: at.start + add.length };
      change(next);
    };
    const before = (e: InputEvent) => {
      // New lines, pastes and drops go through the saved text, so the browser never builds its own blocks or styles.
      if (e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") {
        e.preventDefault();
        put("\n");
      } else if (e.inputType.startsWith("format") || e.inputType === "insertFromDrop") e.preventDefault();
    };
    const input = (e: Event) => {
      const { onChange: change, maxLength: max, icons: known } = live.current;
      let text = read(root);
      if (text === "\n") text = "";
      const composing = (e as InputEvent).isComposing;
      if (!composing && (text.length > max || !tidy(root, known) || (text === "" && root.childNodes.length))) {
        const at = selectionIn(root);
        text = text.slice(0, max);
        build(root, text, known);
        if (at) place(root, Math.min(at.start, text.length));
      }
      const seen = selectionIn(root);
      if (seen) caret.current = seen;
      change(text);
    };
    const copy = (e: ClipboardEvent) => {
      const at = selectionIn(root);
      if (!at || !e.clipboardData) return;
      e.preventDefault();
      e.clipboardData.setData("text/plain", live.current.value.slice(at.start, at.end));
      if (e.type === "cut" && at.end > at.start) put("");
    };
    const paste = (e: ClipboardEvent) => {
      e.preventDefault();
      put((e.clipboardData?.getData("text/plain") ?? "").replace(/\r\n?/g, "\n"));
    };
    root.addEventListener("beforeinput", before);
    root.addEventListener("input", input);
    root.addEventListener("copy", copy);
    root.addEventListener("cut", copy);
    root.addEventListener("paste", paste);
    return () => {
      root.removeEventListener("beforeinput", before);
      root.removeEventListener("input", input);
      root.removeEventListener("copy", copy);
      root.removeEventListener("cut", copy);
      root.removeEventListener("paste", paste);
    };
  }, []);

  useImperativeHandle(handle, () => ({
    caret: () => caret.current,
    remember: (offset) => {
      caret.current = { start: offset, end: offset };
    },
    focusAt: (offset) => {
      const root = el.current;
      if (!root) return;
      root.focus();
      place(root, offset);
      caret.current = { start: offset, end: offset };
    },
  }));

  return (
    <div
      ref={el}
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      data-field="text"
      data-placeholder={placeholder}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onKeyDown={onKeyDown}
      onKeyUp={remember}
      onMouseUp={remember}
      onBlur={remember}
      className={cn("min-h-10 cursor-text whitespace-pre-wrap break-words empty:before:text-muted-foreground/70 empty:before:content-[attr(data-placeholder)]", className)}
    />
  );
}
