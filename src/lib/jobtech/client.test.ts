import { describe, expect, it, vi } from "vitest";
import { buildSearchUrl, getAd, searchAds, MAX_LIMIT, MAX_OFFSET, JobTechError } from "./client";

describe("getAd", () => {
  it("returns null when the ad is gone", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    expect(await getAd("31726713", { fetchImpl })).toBeNull();
  });

  it("parses an ad", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "31726713", headline: "Sjuksköterska" })));
    expect((await getAd("31726713", { fetchImpl }))?.headline).toBe("Sjuksköterska");
    expect(String(fetchImpl.mock.calls[0]?.[0])).toBe("https://jobsearch.api.jobtechdev.se/ad/31726713");
  });
});

describe("buildSearchUrl", () => {
  it("maps params to JobSearch query names", () => {
    const url = buildSearchUrl({ q: " frontend ", occupationField: "apaJ_2ja_LuF", remote: true, region: ["CifL_Rzy_Mku", "zBon_eET_fFU"], publishedAfter: 1440 });
    expect(url.pathname).toBe("/search");
    expect(url.searchParams.getAll("region")).toEqual(["CifL_Rzy_Mku", "zBon_eET_fFU"]);
    expect(url.searchParams.get("published-after")).toBe("1440");
    expect(url.searchParams.get("q")).toBe("frontend");
    expect(url.searchParams.get("occupation-field")).toBe("apaJ_2ja_LuF");
    expect(url.searchParams.get("remote")).toBe("true");
  });

  it("maps cities and occupation levels", () => {
    const url = buildSearchUrl({ municipality: ["AvNB_uwa_6n6", "otaF_bQY_4ZD"], occupationGroup: "DJh5_yyF_hEM", occupationName: "9jYT_DS5_6JE" });
    expect(url.searchParams.getAll("municipality")).toEqual(["AvNB_uwa_6n6", "otaF_bQY_4ZD"]);
    expect(url.searchParams.get("occupation-group")).toBe("DJh5_yyF_hEM");
    expect(url.searchParams.get("occupation-name")).toBe("9jYT_DS5_6JE");
  });

  it("clamps limit and offset", () => {
    const url = buildSearchUrl({ limit: 500, offset: 99999 });
    expect(url.searchParams.get("limit")).toBe(String(MAX_LIMIT));
    expect(url.searchParams.get("offset")).toBe(String(MAX_OFFSET));
  });
});

describe("searchAds", () => {
  it("validates the response", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ total: { value: 1 }, hits: [{ id: "1", headline: "Frontendutvecklare" }] })),
    );
    const result = await searchAds({ q: "react" }, { fetchImpl });
    expect(result.hits[0]?.headline).toBe("Frontendutvecklare");
  });

  it("throws on non-2xx", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("nope", { status: 503 }));
    await expect(searchAds({}, { fetchImpl })).rejects.toBeInstanceOf(JobTechError);
  });
});
