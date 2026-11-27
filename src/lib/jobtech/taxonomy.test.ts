import { describe, expect, it, vi } from "vitest";
import { EMPTY_TAXONOMY, getTaxonomy, locationParams, type Taxonomy } from "./taxonomy";

describe("getTaxonomy", () => {
  it("maps the GraphQL response and sorts by Swedish label", async () => {
    const body = {
      data: {
        sweden: [
          {
            regions: [
              { id: "zdoY_6u5_Krt", preferred_label: "Västra Götalands län", municipalities: [] },
              {
                id: "CifL_Rzy_Mku",
                preferred_label: "Stockholms län",
                municipalities: [
                  { id: "onpA_B5a_zfv", preferred_label: "Täby" },
                  { id: "AvNB_uwa_6n6", preferred_label: "Stockholm" },
                ],
              },
              { id: "xTCk_nT5_Zjm", preferred_label: "Örebro län", municipalities: [] },
            ],
          },
        ],
        fields: [
          {
            id: "apaJ_2ja_LuF",
            preferred_label: "Data/IT",
            groups: [
              {
                id: "DJh5_yyF_hEM",
                preferred_label: "Mjukvaru- och systemutvecklare m.fl.",
                names: [
                  { id: "b", preferred_label: "Systemutvecklare" },
                  { id: "a", preferred_label: "Backendutvecklare" },
                ],
              },
            ],
          },
        ],
      },
    };
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify(body)));
    const t = await getTaxonomy({ fetchImpl });
    expect(t.regions.map((r) => r.label)).toEqual(["Stockholms län", "Västra Götalands län", "Örebro län"]);
    expect(t.regions[0]?.municipalities.map((m) => m.label)).toEqual(["Stockholm", "Täby"]);
    expect(t.fields[0]?.groups[0]?.names.map((n) => n.label)).toEqual(["Backendutvecklare", "Systemutvecklare"]);
  });

  it("throws on non-2xx", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("nope", { status: 503 }));
    await expect(getTaxonomy({ fetchImpl })).rejects.toThrow("503");
  });
});

describe("locationParams", () => {
  const tax: Taxonomy = {
    regions: [
      { id: "STHLM", label: "Stockholms län", municipalities: [{ id: "SOLNA", label: "Solna" }, { id: "TABY", label: "Täby" }] },
      { id: "UPPS", label: "Uppsala län", municipalities: [{ id: "UPPSALA", label: "Uppsala" }] },
    ],
    fields: [],
  };

  it("sends regions as they are when no city is picked", () => {
    expect(locationParams(["STHLM", "UPPS"], [], tax)).toEqual({ region: ["STHLM", "UPPS"], municipality: [] });
  });

  it("replaces only the region that has picked cities", () => {
    expect(locationParams(["STHLM", "UPPS"], ["SOLNA"], tax)).toEqual({ region: ["UPPS"], municipality: ["SOLNA"] });
  });

  it("sends only cities when the Taxonomy is not available", () => {
    expect(locationParams(["STHLM", "UPPS"], ["SOLNA"], EMPTY_TAXONOMY)).toEqual({ region: [], municipality: ["SOLNA"] });
  });
});
