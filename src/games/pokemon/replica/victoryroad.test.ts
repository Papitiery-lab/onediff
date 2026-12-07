import { describe, expect, it } from "vitest";
import { parseReplicaPage } from "./victoryroad";

const HTML = `<h2>Regulation Set M-C</h2><p>x</p><h3>Teams reaching finals of large tournaments</h3>
<table><tr><th>Flag</th><th>Player</th><th>Best results</th><th>Team</th><th>Code</th><th>Paste</th><th>Rep.</th></tr>
<tr><td><img alt="ESP" src="f.png"></td><td><b>Javier Varela</b><br>(<a href="https://twitter.com/javivarela56">Javi</a>)</td>
<td><b><a href="https://victoryroad.pro/2027-gdansk/">Gdańsk Regional Championships</a><br>Champion</b><br>(November 1st)</td>
<td><div><img alt="Staraptor Mega" src="a"><img alt="Tyranitar Mega" src="b"></div></td><td>1V4XV<br>BR3Y6</td><td><a href="https://pokepast.es/abc">paste</a></td><td>&nbsp;</td></tr></table>
<h2>Past formats</h2><table><tr><td>a</td><td>b</td><td>c</td><td>d</td><td>ABCDE</td></tr></table>`;

describe("Victory Road replica teams", () => {
  it("reads the current regulation only", () => {
    const p = parseReplicaPage(HTML)!;
    expect(p.regulation).toBe("M-C");
    expect(p.sections).toHaveLength(1);
    expect(p.sections[0].title).toBe("Teams reaching finals of large tournaments");
    expect(p.sections[0].teams[0]).toEqual({
      player: "Javier Varela",
      handle: "Javi",
      country: "ESP",
      event: "Gdańsk Regional Championships",
      eventUrl: "https://victoryroad.pro/2027-gdansk/",
      result: "Champion",
      date: "November 1st",
      mons: ["Staraptor Mega", "Tyranitar Mega"],
      code: "1V4XVBR3Y6",
      paste: "https://pokepast.es/abc",
    });
  });
  it("returns null on an unknown page", () => {
    expect(parseReplicaPage("<p>nothing</p>")).toBeNull();
  });
});
