import { describe, expect, it, vi } from "vitest";
import { translateHtml, translateMissing } from "./translate";
import { cleanHtml } from "./jobtech/enrich";

describe("translateHtml", () => {
  it("translates text and keeps tags and spacing", async () => {
    const out = await translateHtml("<p><strong>Om dig</strong> </p><ul><li>Lön &amp; förmåner</li></ul>", async (t) => `[${t}]`);
    expect(out).toBe("<p><strong>[Om dig]</strong> </p><ul><li>[Lön & förmåner]</li></ul>".replace("&", "&amp;"));
  });

  it("escapes a translator result that looks like HTML", async () => {
    const out = await translateHtml("<p>Hej</p>", async () => `<img src=x onerror=alert(1)>`);
    expect(out).toBe("<p>&lt;img src=x onerror=alert(1)&gt;</p>");
  });

  it("does not translate link targets on real sanitized HTML", async () => {
    const html = cleanHtml(`<p>Läs <a href="https://x.se/?a>b">här</a></p>`);
    const out = await translateHtml(html, async (t) => t.toUpperCase());
    expect(out).toContain(`href="https://x.se/?a&gt;b"`);
    expect(out).toContain(">LÄS <a");
    expect(out).toContain(">HÄR</a>");
  });
});

describe("translateMissing", () => {
  it("translates each new text once and skips cached ones", async () => {
    const translate = vi.fn(async (t: string) => `EN:${t}`);
    const result = await translateMissing(["Sjuksköterska", "Utvecklare", "Sjuksköterska", "Lärare"], { Lärare: "Teacher" }, translate);
    expect(result).toEqual({ Sjuksköterska: "EN:Sjuksköterska", Utvecklare: "EN:Utvecklare" });
    expect(translate).toHaveBeenCalledTimes(2);
  });
});
