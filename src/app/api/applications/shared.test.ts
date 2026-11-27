import { describe, expect, it } from "vitest";
import { PatchBody, PostBody } from "./shared";

describe("application request bodies", () => {
  it("accepts a numeric ad id", () => {
    expect(PostBody.safeParse({ adId: "31726713" }).success).toBe(true);
  });

  it("rejects ids that are not JobSearch ids", () => {
    for (const adId of ["abc", "", "1; DROP TABLE applications", "1".repeat(21), 123]) {
      expect(PostBody.safeParse({ adId }).success).toBe(false);
    }
  });

  it("accepts only the three statuses", () => {
    expect(PatchBody.safeParse({ status: "next_steps" }).success).toBe(true);
    expect(PatchBody.safeParse({ status: "offer" }).success).toBe(false);
    expect(PatchBody.safeParse({}).success).toBe(false);
  });
});
