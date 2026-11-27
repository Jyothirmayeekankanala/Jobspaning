import { describe, expect, it } from "vitest";
import { countByStatus, filterApplications, type Application } from "./applications";

const app = (adId: string, status: Application["status"], day: string, employer: string): Application => ({
  adId,
  headline: `Ad ${adId}`,
  employer,
  url: null,
  contacts: [],
  descriptionHtml: "",
  status,
  appliedAt: new Date(`${day}T12:00:00`).toISOString(), // midday, so no time zone moves it to another day
});

const rows = [
  app("1", "applied", "2026-11-01", "IKEA"),
  app("2", "next_steps", "2026-11-10", "Spotify"),
  app("3", "gone", "2026-11-15", "IKEA"),
  app("4", "applied", "2026-11-18", "Klarna"),
];
const none = { status: "", from: "", to: "", company: "" } as const;
const ids = (r: Application[]) => r.map((a) => a.adId);

describe("filterApplications", () => {
  it("returns everything with no filters", () => {
    expect(ids(filterApplications(rows, none))).toEqual(["1", "2", "3", "4"]);
  });

  it("filters by status", () => {
    expect(ids(filterApplications(rows, { ...none, status: "applied" }))).toEqual(["1", "4"]);
  });

  it("filters by date range and includes both end days", () => {
    expect(ids(filterApplications(rows, { ...none, from: "2026-11-10", to: "2026-11-15" }))).toEqual(["2", "3"]);
  });

  it("filters by company", () => {
    expect(ids(filterApplications(rows, { ...none, company: "IKEA" }))).toEqual(["1", "3"]);
  });

  it("combines all filters", () => {
    expect(ids(filterApplications(rows, { status: "gone", from: "2026-11-02", to: "", company: "IKEA" }))).toEqual(["3"]);
  });
});

describe("countByStatus", () => {
  it("counts each status", () => {
    expect(countByStatus(rows)).toEqual({ applied: 2, next_steps: 1, gone: 1 });
  });
});
