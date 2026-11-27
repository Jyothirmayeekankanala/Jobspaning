import { describe, expect, it } from "vitest";
import { cleanHtml, enrichAd } from "./enrich";

describe("cleanHtml", () => {
  it("removes scripts, styles and event handlers", () => {
    const out = cleanHtml(`<p onclick="steal()">Hej</p><script>alert(1)</script><style>p{}</style><img src=x onerror=alert(1)>`);
    expect(out).toBe("<p>Hej</p>");
  });

  it("keeps formatting and makes links safe", () => {
    const out = cleanHtml(`<p><strong>Om dig</strong></p><ul><li>React</li></ul><a href="https://x.se" onclick="x()">Läs</a><a href="javascript:alert(1)">bad</a>`);
    expect(out).toBe(
      `<p><strong>Om dig</strong></p><ul><li>React</li></ul><a href="https://x.se" rel="noreferrer" target="_blank">Läs</a><a rel="noreferrer" target="_blank">bad</a>`,
    );
  });
});

describe("enrichAd", () => {
  it("adds skills and clean HTML, and drops the raw description", () => {
    const ad = enrichAd({
      id: "1",
      headline: "Frontendutvecklare",
      description: { text: "Vi använder React och TypeScript.", text_formatted: "<p>Vi använder <b>React</b></p>" },
    });
    expect(ad.skills).toEqual(["TypeScript", "React"]);
    expect(ad.descriptionHtml).toBe("<p>Vi använder <b>React</b></p>");
    expect(JSON.stringify(ad)).not.toContain("text_formatted");
  });
});
