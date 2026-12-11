"use client";

import { useEffect, useRef, useState } from "react";

type PipWindow = Window & typeof globalThis;
type PipApi = { requestWindow: (o?: { width?: number; height?: number }) => Promise<PipWindow> };

const pipApi = (): PipApi | undefined => (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture;

/** Copies the page's styles (and its theme classes) into a small window, which starts empty. */
function copyStyles(from: Document, to: Document) {
  to.documentElement.className = from.documentElement.className;
  for (const a of Array.from(from.documentElement.attributes)) if (a.name.startsWith("data-") || a.name === "style") to.documentElement.setAttribute(a.name, a.value);
  for (const sheet of Array.from(from.styleSheets)) {
    try {
      const style = to.createElement("style");
      style.textContent = Array.from(sheet.cssRules).map((r) => r.cssText).join("\n");
      to.head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = to.createElement("link");
        link.rel = "stylesheet";
        link.href = sheet.href;
        to.head.appendChild(link);
      }
    }
  }
}

/**
 * A small always-on-top window (Document Picture-in-Picture: Chrome and Edge). `open` must run from a click.
 * Render into `win.document.body` with createPortal. It reads nothing from the game.
 */
export function usePip(size = { width: 360, height: 560 }) {
  const [win, setWin] = useState<PipWindow | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const closing = useRef(false);

  const open = async () => {
    const api = pipApi();
    if (!api) {
      setUnsupported(true);
      return;
    }
    try {
      const w = await api.requestWindow(size);
      copyStyles(document, w.document);
      w.document.body.style.margin = "0";
      w.addEventListener("pagehide", () => {
        if (!closing.current) setWin(null);
      });
      setWin(w);
    } catch {
      setUnsupported(true);
    }
  };
  const close = () => {
    closing.current = true;
    win?.close();
    setWin(null);
    closing.current = false;
  };
  useEffect(() => () => win?.close(), [win]);

  return { win, open, close, unsupported };
}
