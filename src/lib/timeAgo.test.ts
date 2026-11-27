import { describe, expect, it } from "vitest";
import { timeAgo } from "./timeAgo";

const now = new Date("2026-11-13T12:00:00");

describe("timeAgo", () => {
  it("shows minutes under an hour", () => expect(timeAgo("2026-11-13T11:15:00", now)).toBe("45 minutes ago"));
  it("shows hours under a day", () => expect(timeAgo("2026-11-13T09:00:00", now)).toBe("3 hours ago"));
  it("shows days under a week", () => expect(timeAgo("2026-11-11T12:00:00", now)).toBe("2 days ago"));
  it("shows the date after a week", () => expect(timeAgo("2026-11-01T08:30:00", now)).toBe("2026-11-01"));
});
