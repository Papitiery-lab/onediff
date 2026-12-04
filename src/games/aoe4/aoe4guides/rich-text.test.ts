import { describe, expect, it } from "vitest";
import { formatSeconds, parseRichText } from "./rich-text";
import build from "./__fixtures__/build-knight-rush.json";

describe("parseRichText", () => {
  it("keeps text, line breaks and aoe4guides icons", () => {
    const tokens = parseRichText('<img src="/assets/pictures/resource/rally.webp" class="icon-none" title="Rally" /> to 11<br>ok');
    expect(tokens).toEqual([
      { kind: "icon", src: "https://aoe4guides.com/assets/pictures/resource/rally.webp", alt: "Rally" },
      { kind: "text", text: " to 11" },
      { kind: "br" },
      { kind: "text", text: "ok" },
    ]);
  });

  it("decodes entities and falls back to the file name for alt text", () => {
    const tokens = parseRichText('on TC --&gt; 1 <img src="/assets/pictures/unit_jin/mounted-villager.webp">');
    expect(tokens[0]).toEqual({ kind: "text", text: "on TC --> 1 " });
    expect(tokens[1]).toMatchObject({ kind: "icon", alt: "mounted villager" });
  });

  it("drops scripts, links and images from other hosts", () => {
    const tokens = parseRichText(
      '<script>alert(1)</script><a href="javascript:x">lien</a><img src="https://evil.example/x.png" onerror="x">',
    );
    expect(tokens).toEqual([
      { kind: "text", text: "alert(1)" },
      { kind: "text", text: "lien" },
    ]);
  });

  it("parses every step of a real build without losing icons", () => {
    const html = build.steps.flatMap((s) => s.steps.map((st) => `${st.description ?? ""}${"gameplan" in st ? st.gameplan : ""}`)).join("");
    const icons = parseRichText(html).filter((t) => t.kind === "icon");
    expect(icons.length).toBe((html.match(/<img/g) ?? []).length);
  });
});

describe("formatSeconds", () => {
  it("formats minutes and seconds", () => {
    expect(formatSeconds(190)).toBe("3:10");
    expect(formatSeconds(670)).toBe("11:10");
  });
});
