import sanitizeHtml from "sanitize-html";
import { findSkills } from "./skills";
import type { JobAd, ListedAd } from "./types";

// Employer-written HTML: keep sanitize-html's safe default tags, open links in a new tab.
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedAttributes: { a: ["href", "rel", "target"] },
    transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noreferrer", target: "_blank" }) },
  });
}

export function enrichAd(ad: JobAd): ListedAd {
  return {
    ...ad,
    description: undefined, // dropped from the JSON, keeps the response smaller
    skills: findSkills(`${ad.headline}\n${ad.description?.text ?? ""}`),
    descriptionHtml: cleanHtml(ad.description?.text_formatted ?? ""),
  };
}
