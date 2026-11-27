import { describe, expect, it } from "vitest";
import { DEFAULTS, readFilters, toQuery } from "./searchQuery";

describe("searchQuery", () => {
  it("uses the defaults when the URL has no params", () => {
    expect(readFilters(new URLSearchParams())).toEqual(DEFAULTS);
  });

  it("keeps an explicit empty keyword instead of the default", () => {
    const f = readFilters(new URLSearchParams("q="));
    expect(f.q).toBe("");
    expect(f.region).toEqual([]);
  });

  it("reads several regions", () => {
    expect(readFilters(new URLSearchParams("q=&region=A&region=B")).region).toEqual(["A", "B"]);
  });

  it("round-trips filters through the query string", () => {
    const f = {
      ...DEFAULTS,
      q: "react native",
      municipality: ["AvNB_uwa_6n6", "otaF_bQY_4ZD"],
      field: "apaJ_2ja_LuF",
      group: "DJh5_yyF_hEM",
      occupation: "9jYT_DS5_6JE",
      remote: true,
    };
    expect(readFilters(new URLSearchParams(toQuery(f)))).toEqual(f);
  });

  it("always writes q, so an empty search is not read as 'use defaults'", () => {
    expect(toQuery({ ...DEFAULTS, q: "", region: [], posted: "" })).toBe("q=");
  });
});
