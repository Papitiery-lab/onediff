import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** The picture shown when a 1DIFF link is shared (Discord, X, WhatsApp…). One for the whole site. */
export const alt = "1DIFF : profils, analyse de parties, tier lists et e-sport, sans pub";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEXT = {
  fr: { tagline: "Analyse tes parties, progresse. Sans pub.", games: "AoE IV · LoL · et d'autres jeux bientôt" },
  en: { tagline: "Analyze your games, get better. No ads.", games: "AoE IV · LoL · and more games soon" },
};

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const text = TEXT[(await params).locale === "en" ? "en" : "fr"];
  const logo = await readFile(join(process.cwd(), "public/brand/1diff-carre-jour.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 72,
          padding: "0 96px",
          background: "radial-gradient(60% 60% at 20% 0%, #4a2208 0%, #100b0c 70%)",
          color: "#f6ead2",
        }}
      >
        { }
        <img src={src} width={258} height={380} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 120, fontWeight: 800, letterSpacing: -4 }}>1DIFF</div>
          <div style={{ display: "flex", width: 240, height: 12 }}>
            <div style={{ flex: 1, background: "#ff8f1f" }} />
            <div style={{ flex: 1, background: "#f6b52a" }} />
            <div style={{ flex: 1, background: "#c8401c" }} />
            <div style={{ flex: 1, background: "#ff2f7d" }} />
          </div>
          <div style={{ fontSize: 44, color: "#d9c7a8", maxWidth: 620 }}>{text.tagline}</div>
          <div style={{ fontSize: 30, color: "#a8977c", maxWidth: 620 }}>{text.games}</div>
        </div>
      </div>
    ),
    size,
  );
}
